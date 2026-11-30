const { execSync } = require('node:child_process');
const {
	parseAdapterInstance,
	ancestorIds,
	chooseBestObject,
	resolveCanonicalDeviceKey,
} = require('./roomDeviceResolver');
const { enrichDeviceMapWithDetector } = require('./deviceTypeDetect');
const { parseAutodocCustom } = require('./autodocCustom');

/**
 * State roles used for opt-in live values in onboarding (order = pick preference when several match).
 * Room enums often reference a channel/device id without role; actual `level.temperature` etc. sit on child states.
 */
const LIVE_STATE_ROLE_PRIORITY = [
	'level.temperature',
	'value.temperature',
	'level.blind',
	'level.dimmer',
	'switch.light',
	'switch',
	'value.brightness',
	'value.humidity',
	'value.power',
	'switch.lock',
	'sensor.door',
	'sensor.window',
	'sensor.contact',
	'sensor.motion',
	'alarm',
	'sensor.alarm',
];
const LIVE_STATE_ROLES = new Set(LIVE_STATE_ROLE_PRIORITY);

/**
 * Roles that match by prefix / pattern (ioBroker adapters vary). `pri` = tie-break bucket in LIVE_STATE_ROLE_PRIORITY.
 *
 */
const LIVE_STATE_ROLE_REGEX = [
	{ re: /^level\.blind|^blind\./, pri: 'level.blind' },
	{ re: /^level\.dimmer/, pri: 'level.dimmer' },
	{ re: /^switch\.light/, pri: 'switch.light' },
	{ re: /^switch$|^switch\.plug|^switch\.socket/, pri: 'switch' },
	{ re: /^value\.brightness/, pri: 'value.brightness' },
	{ re: /^value\.(power|current|voltage)/, pri: 'value.power' },
	{ re: /^switch\.lock|^lock\./, pri: 'switch.lock' },
];

/**
 * @param {string} role - ioBroker state role
 * @returns {boolean} whether live values may be read for this role
 */
function isReadableLiveRole(role) {
	if (!role) {
		return false;
	}
	if (LIVE_STATE_ROLES.has(role)) {
		return true;
	}
	return LIVE_STATE_ROLE_REGEX.some(x => x.re.test(role));
}

/**
 * @param {string} role - ioBroker state role
 * @returns {number} sort key for display ordering (lower first)
 */
function liveRoleSortIndex(role) {
	const idx = LIVE_STATE_ROLE_PRIORITY.indexOf(role);
	if (idx !== -1) {
		return idx;
	}
	for (const x of LIVE_STATE_ROLE_REGEX) {
		if (x.re.test(role)) {
			return LIVE_STATE_ROLE_PRIORITY.indexOf(x.pri);
		}
	}
	return 999;
}

/**
 * AutoDoc Discovery Module
 * Handles automatic discovery of adapter instances, hosts, and system metadata
 */
class Discovery {
	/**
	 * @param {object} adapter ioBroker adapter instance
	 */
	constructor(adapter) {
		this.adapter = adapter;
	}

	/**
	 * Resolve a multilingual ioBroker string to a plain string.
	 * common.desc and common.titleLang can be either a plain string
	 * or an object like { en: "...", de: "..." }.
	 *
	 * @param {string|object} value The raw value from common
	 * @param {string} lang Preferred language code
	 * @returns {string} Resolved string or empty string
	 */
	resolveI18nString(value, lang) {
		if (!value) {
			return '';
		}
		if (typeof value === 'string') {
			return value;
		}
		if (typeof value === 'object') {
			return value[lang] || value.en || Object.values(value)[0] || '';
		}
		return '';
	}

	/**
	 * Read all adapter instances from the system
	 *
	 * @returns {Promise<Array>} Array of adapter instance objects
	 */
	async readAdapterInstances() {
		try {
			const instances = await this.adapter.getObjectViewAsync('system', 'instance', {});
			const lang = this.adapter.config.language || 'en';
			const result = [];

			for (const obj of instances.rows) {
				const instance = obj.value;
				// Extract adapter name from common.name (e.g. "admin") or from _id (e.g. "system.adapter.admin.0" → "admin")
				const adapterName = instance.common.name || instance._id.split('.')[2] || instance._id;

				// Skip our own adapter instance
				if (adapterName === 'autodoc') {
					continue;
				}

				const scheduleCron = (instance.common && instance.common.schedule) || '';
				const restartSchedule = (instance.common && instance.common.restartSchedule) || '';

				result.push({
					id: instance._id,
					name: instance.common.name,
					adapter: adapterName,
					title:
						this.resolveI18nString(instance.common.titleLang || instance.common.title, lang) || adapterName,
					desc: this.resolveI18nString(instance.common.desc, lang),
					enabled: instance.common.enabled,
					host: instance.common.host,
					mode: instance.common.mode,
					/** ioBroker: CRON when common.mode === 'schedule' (elsewhere: state instanceId.schedule) */
					scheduleCron,
					/** ioBroker: optional CRON to restart daemon adapters */
					restartSchedule,
					version: instance.common.version,
					config: this.filterNative(instance.native),
					connectionType: instance.common.connectionType || '',
					dataSource: instance.common.dataSource || '',
					tier: instance.common.tier || 0,
					type: instance.common.type || '',
					autodocNote: parseAutodocCustom(instance.common.custom),
				});
			}

			// If mode is schedule but common.schedule is empty, try the companion state (some setups keep CRON only there).
			const needScheduleFromState = result.filter(
				i => i.mode === 'schedule' && (!i.scheduleCron || !String(i.scheduleCron).trim()),
			);
			if (needScheduleFromState.length > 0) {
				await Promise.all(
					needScheduleFromState.map(async inst => {
						try {
							const st = await this.adapter.getForeignStateAsync(`${inst.id}.schedule`);
							if (st && st.val != null && String(st.val).trim()) {
								inst.scheduleCron = String(st.val).trim();
							}
						} catch {
							// ignore
						}
					}),
				);
			}

			await this.attachInstanceRuntimeFlags(result);

			return result;
		} catch (error) {
			this.adapter.log.error(`Error reading adapter instances: ${error.message}`);
			return [];
		}
	}

	/**
	 * @param {unknown} st getState-Ergebnis
	 * @returns {boolean|null} true/false nur bei klarem Boolean; sonst unbekannt
	 */
	stateFlag(st) {
		if (!st || st.val == null) {
			return null;
		}
		if (st.val === true || st.val === 'true' || st.val === 1 || st.val === '1') {
			return true;
		}
		if (st.val === false || st.val === 'false' || st.val === 0 || st.val === '0') {
			return false;
		}
		return null;
	}

	/**
	 * alive/connected der Instanz — nur lesen, kein Raten. Fehlt der State, bleibt null.
	 *
	 * @param {Array<object>} instances
	 * @returns {Promise<void>}
	 */
	async attachInstanceRuntimeFlags(instances) {
		const list = Array.isArray(instances) ? instances : [];
		const ids = [];
		for (const inst of list) {
			if (!inst || !inst.id) {
				continue;
			}
			ids.push(`${inst.id}.alive`);
			ids.push(`${inst.id}.connected`);
		}
		const states = {};
		for (let i = 0; i < ids.length; i += 50) {
			const batch = ids.slice(i, i + 50);
			try {
				const batchStates = await this.adapter.getForeignStatesAsync(batch.join(','));
				Object.assign(states, batchStates || {});
			} catch {
				// Batch fehlgeschlagen — Flags bleiben null
			}
		}
		for (const inst of list) {
			if (!inst || !inst.id) {
				continue;
			}
			inst.alive = this.stateFlag(states[`${inst.id}.alive`]);
			inst.connected = this.stateFlag(states[`${inst.id}.connected`]);
		}
	}

	/**
	 * True when the object DB’s Couch-style design `system` defines a `schedule` search.
	 * Calling getObjectView without this triggers a controller/objects log on many installs (view added in newer js-controller).
	 *
	 * @returns {Promise<boolean>} whether the `schedule` object view is available
	 */
	async systemDesignHasScheduleView() {
		try {
			const d = await this.adapter.getForeignObjectAsync('_design/system');
			if (!d || typeof d !== 'object') {
				return false;
			}
			const views = d.views || (d.native && d.native.views);
			return !!(views && typeof views === 'object' && views.schedule);
		} catch {
			return false;
		}
	}

	/**
	 * Objects of ioBroker type "schedule" (design system / search "schedule"), if the object DB exposes this view.
	 * Separate from JavaScript scripts and from adapter instances in mode "schedule".
	 *
	 * @returns {Promise<Array<{id: string, name: string, desc: string, enabled: boolean}>>} schedule objects from the object DB
	 */
	async readScheduleDesignObjects() {
		try {
			if (!(await this.systemDesignHasScheduleView())) {
				return [];
			}
			const res = await this.adapter.getObjectViewAsync('system', 'schedule', {});
			if (!res || !Array.isArray(res.rows) || res.rows.length === 0) {
				return [];
			}
			const lang = this.adapter.config.language || 'en';
			const out = [];
			for (const row of res.rows) {
				const o = row.value;
				const id = (o && o._id) || row.id;
				if (!id) {
					continue;
				}
				const name =
					(o && o.common && (o.common.name || o.common.title)) || id.split('.').filter(Boolean).pop() || id;
				const descRaw = o && o.common && o.common.desc;
				const desc = this.resolveI18nString(descRaw, lang);
				const enabled = !o || !o.common || o.common.enabled !== false;
				out.push({ id, name: String(name), desc, enabled });
			}
			if (out.length > 0) {
				this.adapter.log.debug(
					`readScheduleDesignObjects: ${out.length} row(s) from getObjectView(system, schedule)`,
				);
			}
			return out;
		} catch (e) {
			this.adapter.log.debug(`getObjectView(system, schedule) not available or empty: ${e.message}`);
			return [];
		}
	}

	/**
	 * Filter native config object: remove sensitive keys, keep only scalar values.
	 *
	 * @param {object} native Raw native config from instance
	 * @returns {object} Filtered config object
	 */
	filterNative(native) {
		if (!native || typeof native !== 'object') {
			return {};
		}
		const SENSITIVE = /password|passwd|token|secret|apikey|api_key|pass|key|auth|credential/i;
		const result = {};
		for (const [k, v] of Object.entries(native)) {
			if (SENSITIVE.test(k)) {
				continue;
			}
			if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') {
				result[k] = v;
			}
		}
		return result;
	}

	/**
	 * Read state objects summary
	 *
	 * @returns {Promise<object>} State objects statistics
	 */
	async readStateObjectsSummary() {
		try {
			const states = await this.adapter.getObjectViewAsync('system', 'state', {});
			let total = 0;
			let writable = 0;
			let readonly = 0;

			for (const obj of states.rows) {
				const state = obj.value;
				total++;

				if (state.common.write) {
					writable++;
				} else {
					readonly++;
				}
			}

			return {
				total,
				writable,
				readonly,
			};
		} catch (error) {
			this.adapter.log.error(`Error reading state objects: ${error.message}`);
			return { total: 0, writable: 0, readonly: 0 };
		}
	}

	/**
	 * Read host information
	 *
	 * @returns {Promise<Array>} Array of host objects
	 */
	async readHosts() {
		try {
			const hosts = await this.adapter.getObjectViewAsync('system', 'host', {});
			const result = [];
			let localNpmProbed = false;
			let localNpmVersion = '';

			const probeLocalNpmOnce = () => {
				if (localNpmProbed) {
					return localNpmVersion;
				}
				localNpmProbed = true;
				try {
					localNpmVersion = execSync('npm -v', {
						encoding: 'utf8',
						windowsHide: true,
						timeout: 8000,
					}).trim();
				} catch {
					localNpmVersion = '';
				}
				return localNpmVersion;
			};

			const adapterHost = this.adapter.host || '';

			for (const obj of hosts.rows) {
				const host = obj.value;
				// getObjectViewAsync may return a stripped native — fetch the full object
				let fullNative = host.native || {};
				try {
					const full = await this.adapter.getForeignObjectAsync(host._id);
					if (full && full.native) {
						fullNative = full.native;
					}
				} catch {
					// fall back to whatever getObjectViewAsync returned
				}
				const osInfo = fullNative.os || {};
				const processInfo = fullNative.process || {};
				const nodeVersion =
					processInfo.version ||
					(processInfo.versions && processInfo.versions.node ? `v${processInfo.versions.node}` : '') ||
					host.common.nodeVersion ||
					'';
				const versions =
					processInfo.versions && typeof processInfo.versions === 'object' ? processInfo.versions : {};
				let npmVersion =
					(versions.npm && String(versions.npm)) ||
					(host.common.npmVersion && String(host.common.npmVersion)) ||
					'';
				const hostMatchesThisMachine =
					(host.common.hostname && host.common.hostname === adapterHost) ||
					(host.common.name && host.common.name === adapterHost);
				// Probe locally if: host matches, OR only one host exists (must be this machine)
				if (!npmVersion && (hostMatchesThisMachine || hosts.rows.length === 1)) {
					npmVersion = probeLocalNpmOnce();
				}
				result.push({
					id: host._id,
					name: host.common.name,
					hostname: host.common.hostname,
					platform: host.common.platform,
					type: host.common.type,
					version: host.common.installedVersion,
					nodeVersion,
					npmVersion,
					osRelease: osInfo.release || '',
					osArch: osInfo.arch || '',
					osType: osInfo.type || osInfo.platform || '',
				});
			}

			return result;
		} catch (error) {
			this.adapter.log.error(`Error reading hosts: ${error.message}`);
			return [];
		}
	}

	/**
	 * Read rooms (enum.rooms) with their assigned member IDs
	 *
	 * @returns {Promise<Array>} Array of room objects
	 */
	async readRooms() {
		try {
			const enums = await this.adapter.getObjectViewAsync('system', 'enum', {
				startkey: 'enum.rooms.',
				endkey: 'enum.rooms.\u9999',
			});
			const lang = this.adapter.config.language || 'en';
			const result = [];

			for (const obj of enums.rows) {
				const room = obj.value;
				result.push({
					id: room._id,
					name: this.resolveI18nString(room.common.name, lang),
					members: room.common.members || [],
					autodocNote: parseAutodocCustom(room.common && room.common.custom),
				});
			}

			return result;
		} catch (error) {
			this.adapter.log.error(`Error reading rooms: ${error.message}`);
			return [];
		}
	}

	/**
	 * Read functions (enum.functions) with their assigned member IDs
	 *
	 * @returns {Promise<Array>} Array of function objects
	 */
	async readFunctions() {
		try {
			const enums = await this.adapter.getObjectViewAsync('system', 'enum', {
				startkey: 'enum.functions.',
				endkey: 'enum.functions.\u9999',
			});
			const lang = this.adapter.config.language || 'en';
			const result = [];

			for (const obj of enums.rows) {
				const fn = obj.value;
				result.push({
					id: fn._id,
					name: this.resolveI18nString(fn.common.name, lang),
					members: fn.common.members || [],
					autodocNote: parseAutodocCustom(fn.common && fn.common.custom),
				});
			}

			return result;
		} catch (error) {
			this.adapter.log.error(`Error reading functions: ${error.message}`);
			return [];
		}
	}

	/**
	 * Read system.config for location and language settings
	 *
	 * @returns {Promise<object>} System config subset
	 */
	async readSystemConfig() {
		try {
			const obj = await this.adapter.getForeignObjectAsync('system.config');
			if (!obj || !obj.common) {
				return {};
			}
			// activeRepo can be a string ("stable") or array (["stable","beta"]) in newer js-controller
			const rawRepo = obj.common.activeRepo;
			const activeRepo = Array.isArray(rawRepo) ? rawRepo.join(', ') : typeof rawRepo === 'string' ? rawRepo : '';

			return {
				city: obj.common.city || '',
				country: obj.common.country || '',
				language: obj.common.language || 'en',
				latitude: obj.common.latitude || null,
				longitude: obj.common.longitude || null,
				timezone: obj.common.timezone || '',
				activeRepo,
			};
		} catch (e) {
			this.adapter.log.warn(`Could not read system.config: ${e.message}`);
			return {};
		}
	}

	/**
	 * Read live resource states for all hosts (RAM, CPU, uptime).
	 *
	 * @param {Array} hosts Host objects from readHosts()
	 * @returns {Promise<object>} Map of hostName → { totalMem, freeMem, cpu, uptime }
	 */
	async readHostResources(hosts) {
		const result = {};
		for (const host of hosts) {
			const hostId = host.id.replace('system.host.', '');
			try {
				const [freemem, totalmem, memRss, memHeapUsed, cpu, uptime] = await Promise.all([
					this.adapter.getForeignStateAsync(`system.host.${hostId}.freemem`).catch(() => null),
					this.adapter.getForeignStateAsync(`system.host.${hostId}.totalmem`).catch(() => null),
					this.adapter.getForeignStateAsync(`system.host.${hostId}.memRss`).catch(() => null),
					this.adapter.getForeignStateAsync(`system.host.${hostId}.memHeapUsed`).catch(() => null),
					this.adapter.getForeignStateAsync(`system.host.${hostId}.cpu`).catch(() => null),
					this.adapter.getForeignStateAsync(`system.host.${hostId}.uptime`).catch(() => null),
				]);

				// freemem/totalmem/memRss/memHeapUsed are all in MB in ioBroker JS-controller
				const sysFreeMb =
					freemem && freemem.val !== null && freemem.val !== undefined ? Number(freemem.val) : null;
				const sysTotalMb =
					totalmem && totalmem.val !== null && totalmem.val !== undefined && totalmem.val > 0
						? Number(totalmem.val)
						: null;
				// js-controller process RSS — MB, safety check for byte values
				const rawProcMb =
					memRss && memRss.val > 0 ? memRss.val : memHeapUsed && memHeapUsed.val > 0 ? memHeapUsed.val : null;
				const procMb =
					rawProcMb !== null
						? rawProcMb > 100000
							? Math.round(rawProcMb / 1048576)
							: Math.round(rawProcMb)
						: null;
				this.adapter.log.debug(
					`Host ${hostId} resources: freemem=${sysFreeMb} totalmem=${sysTotalMb} procMb=${procMb} cpu=${cpu && cpu.val}`,
				);

				// Sum memRss of all running adapter instances on this host
				let adapterTotalMb = null;
				try {
					const adapterObjs = await this.adapter
						.getForeignObjectsAsync(`system.adapter.*.*.memRss`, 'state')
						.catch(() => null);
					if (adapterObjs) {
						const ids = Object.keys(adapterObjs);
						let sum = 0;
						let count = 0;
						for (const id of ids) {
							try {
								const s = await this.adapter.getForeignStateAsync(id).catch(() => null);
								if (s && s.val !== null && s.val !== undefined && Number(s.val) > 0) {
									const mb =
										Number(s.val) > 100000
											? Math.round(Number(s.val) / 1048576)
											: Math.round(Number(s.val));
									sum += mb;
									count++;
								}
							} catch {
								/* ignore individual state errors */
							}
						}
						if (count > 0) {
							adapterTotalMb = sum;
						}
					}
				} catch {
					/* adapter memory sum optional */
				}

				result[host.name] = {
					sysFreeMb,
					sysTotalMb,
					procMb, // js-controller process RAM
					adapterTotalMb, // sum of all adapter instance RSS (incl. js-controller)
					cpu: cpu && cpu.val !== null && cpu.val !== undefined ? Number(cpu.val) : null,
					uptime: uptime && uptime.val ? uptime.val : null,
				};
			} catch {
				result[host.name] = {};
			}
		}
		return result;
	}

	/**
	 * Read user-defined variables from the 0_userdata.0 namespace.
	 * Groups them by folder. Skips objects without common.name.
	 *
	 * @returns {Promise<Array>} Array of { id, name, folder, type, unit, desc, ownerNote, value }
	 */
	async readUserData() {
		try {
			const objs = await this.adapter.getForeignObjectsAsync('0_userdata.0.*', 'state');
			if (!objs) {
				return [];
			}
			const result = [];
			const lang = this.adapter.config.language || 'en';

			// Also try to read current values for context
			const ids = Object.keys(objs);
			const states = {};
			// Read in batches of 50 to avoid overload
			for (let i = 0; i < ids.length; i += 50) {
				const batch = ids.slice(i, i + 50);
				try {
					const batchStates = await this.adapter.getForeignStatesAsync(batch.join(','));
					Object.assign(states, batchStates || {});
				} catch {
					// ignore batch errors
				}
			}

			for (const [id, obj] of Object.entries(objs)) {
				if (!obj || !obj.common) {
					continue;
				}
				const nameParts = id.replace('0_userdata.0.', '').split('.');
				const name = this.resolveI18nString(obj.common.name, lang) || nameParts[nameParts.length - 1];
				const folder = nameParts.length > 1 ? nameParts.slice(0, -1).join('/') : null;
				const stateVal = states[id];
				result.push({
					id,
					name,
					folder,
					type: obj.common.type || 'mixed',
					unit: obj.common.unit || '',
					desc: this.resolveI18nString(obj.common.desc, lang) || '',
					ownerNote: parseAutodocCustom(obj.common.custom),
					role: obj.common.role || '',
					value: stateVal && stateVal.val !== undefined ? stateVal.val : null,
					lastChange: stateVal && stateVal.ts ? new Date(stateVal.ts).toISOString() : null,
				});
			}
			// Sort by folder then name
			result.sort((a, b) => {
				const fa = a.folder || '';
				const fb = b.folder || '';
				if (fa !== fb) {
					return fa.localeCompare(fb);
				}
				return a.name.localeCompare(b.name);
			});
			return result;
		} catch (e) {
			this.adapter.log.debug(`Could not read 0_userdata.0: ${e.message}`);
			return [];
		}
	}

	/**
	 * Read alias datapoints from the alias.0 namespace.
	 * Extracts name, folder, type, and the read/write target IDs.
	 *
	 * @returns {Promise<Array>} Array of { id, name, folder, type, readTarget, writeTarget, desc, ownerNote }
	 */
	async readAliases() {
		try {
			const objs = await this.adapter.getForeignObjectsAsync('alias.0.*', 'state');
			if (!objs) {
				return [];
			}
			const result = [];
			const lang = this.adapter.config.language || 'en';

			for (const [id, obj] of Object.entries(objs)) {
				if (!obj || !obj.common) {
					continue;
				}
				const nameParts = id.replace('alias.0.', '').split('.');
				const name = this.resolveI18nString(obj.common.name, lang) || nameParts[nameParts.length - 1];
				const folder = nameParts.length > 1 ? nameParts.slice(0, -1).join('/') : null;

				// common.alias.id can be a string or { read, write }
				let readTarget = null;
				let writeTarget = null;
				if (obj.common.alias) {
					const aliasId = obj.common.alias.id;
					if (typeof aliasId === 'string') {
						readTarget = aliasId;
						writeTarget = aliasId;
					} else if (aliasId && typeof aliasId === 'object') {
						readTarget = aliasId.read || null;
						writeTarget = aliasId.write || null;
					}
				}

				result.push({
					id,
					name,
					folder,
					type: obj.common.type || '—',
					unit: obj.common.unit || '',
					desc: this.resolveI18nString(obj.common.desc, lang) || '',
					ownerNote: parseAutodocCustom(obj.common.custom),
					role: obj.common.role || '',
					readTarget,
					writeTarget,
				});
			}

			result.sort((a, b) => {
				const fa = a.folder || '';
				const fb = b.folder || '';
				if (fa !== fb) {
					return fa.localeCompare(fb);
				}
				return a.name.localeCompare(b.name);
			});
			return result;
		} catch (e) {
			this.adapter.log.debug(`Could not read alias.0: ${e.message}`);
			return [];
		}
	}

	/**
	 * Resolve member objects for all rooms and return a map of memberId → device info.
	 * Walks the ioBroker object hierarchy (state → channel → device) for clearer names.
	 *
	 * @param {Array} rooms Array of room objects from readRooms()
	 * @param {Array} [functions] enum.functions — gleiche Member-Auflösung wie Räume
	 * @returns {Promise<object>} Map of memberId → enriched device info
	 */
	async resolveRoomDevices(rooms, functions) {
		const allMembers = new Set();
		for (const room of rooms || []) {
			for (const memberId of room.members || []) {
				allMembers.add(memberId);
			}
		}
		for (const fn of functions || []) {
			for (const memberId of fn.members || []) {
				allMembers.add(memberId);
			}
		}

		const lang = this.adapter.config.language || 'en';
		const objectCache = new Map();
		const fetchObject = async id => {
			if (objectCache.has(id)) {
				return objectCache.get(id);
			}
			try {
				const obj = await this.adapter.getForeignObjectAsync(id);
				objectCache.set(id, obj);
				return obj;
			} catch {
				objectCache.set(id, null);
				return null;
			}
		};

		const result = {};
		for (const memberId of allMembers) {
			const chain = [];
			let autodocNote = '';
			for (const id of ancestorIds(memberId)) {
				const obj = await fetchObject(id);
				if (!obj || !obj.common) {
					continue;
				}
				if (!autodocNote) {
					autodocNote = parseAutodocCustom(obj.common.custom);
				}
				chain.push({
					id,
					type: obj.type || 'state',
					name: this.resolveI18nString(obj.common.name, lang) || id.split('.').pop(),
					role: obj.common.role || '',
					unit: obj.common.unit || '',
				});
			}
			if (chain.length === 0) {
				continue;
			}

			const best = chooseBestObject(chain);
			if (!best) {
				continue;
			}
			const canonicalId = resolveCanonicalDeviceKey(best, memberId);
			const sourceAdapter = parseAdapterInstance(memberId);
			const roleFromChain = chain.find(c => c.role && c.role.trim());
			result[memberId] = {
				deviceId: canonicalId,
				memberId,
				deviceName: best.name,
				role: best.role || (roleFromChain && roleFromChain.role) || '',
				type: best.type || '',
				unit: best.unit || '',
				sourceAdapter,
				adapterName: sourceAdapter ? sourceAdapter.split('.')[0] : '',
				autodocNote,
			};
		}
		// Device Manager setzt oft common.role=rgb/blind; sonst type-detector auf dem Kanal.
		await enrichDeviceMapWithDetector(this.adapter, result);
		return result;
	}

	/**
	 * Find a state id under a room member (channel/device/state) that carries a live-relevant role.
	 *
	 * @param {string} memberId Room enum member id
	 * @param {{ role?: string }} device Entry from resolveRoomDevices()
	 * @returns {Promise<string|null>} State id to pass to getForeignStateAsync, or null
	 */
	async resolveLiveDatapointForRoomMember(memberId, device) {
		const role = device && device.role ? device.role : '';
		if (isReadableLiveRole(role)) {
			return memberId;
		}
		try {
			const res = await this.adapter.getObjectViewAsync('system', 'state', {
				startkey: `${memberId}.`,
				endkey: `${memberId}.\u9999`,
			});
			const candidates = [];
			for (const row of res.rows || []) {
				const o = row.value;
				if (!o || o.type !== 'state') {
					continue;
				}
				const id = row.id || o._id;
				const r = o.common && o.common.role ? o.common.role : '';
				if (!id || !isReadableLiveRole(r)) {
					continue;
				}
				candidates.push({ id, role: r });
			}
			if (candidates.length === 0) {
				return null;
			}
			candidates.sort((a, b) => liveRoleSortIndex(a.role) - liveRoleSortIndex(b.role));
			return candidates[0].id;
		} catch (e) {
			this.adapter.log.debug(`resolveLiveDatapointForRoomMember(${memberId}): ${e.message}`);
			return null;
		}
	}

	/**
	 * Optionally read live state values for key roles (opt-in via config.readLiveStates)
	 *
	 * @param {object} deviceMap Map from resolveRoomDevices()
	 * @returns {Promise<object>} Map of memberId → { val, ts }
	 */
	async readLiveStates(deviceMap) {
		if (!this.adapter.config.readLiveStates) {
			return {};
		}
		const result = {};
		const resolvedCache = new Map();

		for (const [memberId, device] of Object.entries(deviceMap)) {
			try {
				if (!resolvedCache.has(memberId)) {
					const sid = await this.resolveLiveDatapointForRoomMember(memberId, device);
					resolvedCache.set(memberId, sid || null);
				}
				const stateId = resolvedCache.get(memberId);
				if (!stateId) {
					continue;
				}
				const state = await this.adapter.getForeignStateAsync(stateId);
				if (state !== null && state !== undefined) {
					result[memberId] = { val: state.val, ts: state.ts };
				}
			} catch {
				// skip
			}
		}

		const n = Object.keys(result).length;
		if (n > 0) {
			this.adapter.log.debug(`readLiveStates: ${n} room member(s) with live values (opt-in)`);
		}
		return result;
	}

	/**
	 * Read scripts from script.js.* namespace
	 *
	 * @returns {Promise<Array>} Array of script objects
	 */
	async readScripts() {
		try {
			const scripts = await this.adapter.getObjectViewAsync('script', 'javascript', {});
			const result = [];

			for (const obj of scripts.rows) {
				const script = obj.value;
				if (!script || !script._id) {
					continue;
				}

				// Derive a readable name from the object id: script.js.Folder.MyScript → Folder / MyScript
				const idParts = script._id.replace('script.js.', '').split('.');
				const name = script.common.name || idParts[idParts.length - 1] || script._id;
				const folder = idParts.length > 1 ? idParts.slice(0, -1).join('/') : null;

				result.push({
					id: script._id,
					name,
					folder,
					enabled: script.common.enabled !== false,
					engineType: script.common.engineType || 'Javascript/js',
					/** e.g. javascript.0 — which script engine runs this script */
					engine: script.common.engine || '',
					schedule: script.common.schedule || '',
					/** ioBroker object schema: optional "group purpose description", not a required per-script user manual */
					desc: script.common.desc || '',
					source: script.common.source || '',
				});
			}

			return result;
		} catch (error) {
			this.adapter.log.warn(`Error reading scripts (script adapter may not be installed): ${error.message}`);
			return [];
		}
	}

	/**
	 * Check how many adapters have updates available.
	 * Reads system.adapter.<name> objects and compares installedVersion to version from npm (if available).
	 * Fallback: counts adapters where common.installedVersion differs from common.version.
	 *
	 * @param {Array} instances Adapter instances already discovered
	 * @returns {Promise<number>} Count of adapters with pending updates
	 */
	async readPendingUpdates(instances) {
		try {
			const adapterNames = [...new Set(instances.map(i => i.adapter))];
			let updateCount = 0;
			for (const name of adapterNames) {
				try {
					const obj = await this.adapter.getForeignObjectAsync(`system.adapter.${name}`);
					if (obj && obj.common) {
						const installed = obj.common.installedVersion || obj.common.version || '';
						const available = obj.common.latestVersion || '';
						if (available && installed && available !== installed) {
							updateCount++;
						}
					}
				} catch {
					// ignore per-adapter errors
				}
			}
			return updateCount;
		} catch (e) {
			this.adapter.log.debug(`Could not read pending updates: ${e.message}`);
			return 0;
		}
	}

	/**
	 * Try to read BackItUp last backup timestamp.
	 *
	 * @returns {Promise<string|null>} ISO string of last backup or null
	 */
	async readLastBackup() {
		try {
			const state = await this.adapter.getForeignStateAsync('backitup.0.info.lastBackup');
			if (state && state.val) {
				return String(state.val);
			}
		} catch {
			// BackItUp may not be installed
		}
		return null;
	}

	/**
	 * Collect all raw system data
	 *
	 * @returns {Promise<object>} Raw system data
	 */
	async collectRawData() {
		const [instances, stateSummary, hosts, rooms, functions, scripts, systemConfig] = await Promise.all([
			this.readAdapterInstances(),
			this.readStateObjectsSummary(),
			this.readHosts(),
			this.readRooms(),
			this.readFunctions(),
			this.readScripts(),
			this.readSystemConfig(),
		]);

		// Device resolution and live states depend on rooms → sequential
		const deviceMap = await this.resolveRoomDevices(rooms, functions);
		const liveStates = await this.readLiveStates(deviceMap);

		// Optional extras — soft failures allowed, all in parallel
		const [pendingUpdates, lastBackup, hostResources, userData, aliases, scheduleObjects] = await Promise.all([
			this.readPendingUpdates(instances),
			this.readLastBackup(),
			this.readHostResources(hosts),
			this.readUserData(),
			this.readAliases(),
			this.readScheduleDesignObjects(),
		]);

		return {
			instances,
			stateSummary,
			hosts,
			rooms,
			functions,
			scripts,
			systemConfig,
			deviceMap,
			liveStates,
			pendingUpdates,
			lastBackup,
			hostResources,
			userData,
			aliases,
			scheduleObjects,
			collectedAt: new Date().toISOString(),
		};
	}
}

module.exports = Discovery;
