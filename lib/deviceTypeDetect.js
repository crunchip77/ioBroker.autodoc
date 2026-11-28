'use strict';

const { looksLikeDetectorType, pickPrimaryDetectorType } = require('./deviceKind');

/** Zu große Unterbäume nicht scannen — Best Effort, Generate darf nicht hängen. */
const MAX_SUBTREE_STATES = 80;

let ChannelDetectorCtor = null;
try {
	({ ChannelDetector: ChannelDetectorCtor } = require('@iobroker/type-detector'));
} catch {
	ChannelDetectorCtor = null;
}

/**
 * @param {object} objects Objektbaum (id → ioBroker-Objekt)
 * @param {string} id Kanal/Gerät/State, von dem aus erkannt wird
 * @returns {string} primärer type-detector-Typ oder leer
 */
function detectPrimaryType(objects, id) {
	if (!ChannelDetectorCtor || !objects || !id) {
		return '';
	}
	try {
		const detector = new ChannelDetectorCtor();
		const usedIds = [];
		const controls = detector.detect({
			objects,
			id,
			_keysOptional: Object.keys(objects),
			_usedIdsOptional: usedIds,
			ignoreIndicators: ['UNREACH_STICKY'],
		});
		if (!Array.isArray(controls) || controls.length === 0) {
			return '';
		}
		return pickPrimaryDetectorType(controls.map(c => (c && c.type ? String(c.type) : '')));
	} catch {
		return '';
	}
}

/**
 * Kanal + Kinder laden (States und Channels). Fehlt der Adapter, leeres Objekt.
 *
 * @param {object} adapter ioBroker-Adapter mit getForeignObjectAsync / getObjectViewAsync
 * @param {string} rootId Canonical device/channel id
 * @returns {Promise<object>} Objekt-Map id → Objekt
 */
async function loadSubtreeObjects(adapter, rootId) {
	const objects = {};
	if (!adapter || !rootId) {
		return objects;
	}
	try {
		const root = await adapter.getForeignObjectAsync(rootId);
		if (root) {
			objects[rootId] = root;
		}
	} catch {
		return objects;
	}
	const views = ['channel', 'state'];
	for (const design of views) {
		try {
			const res = await adapter.getObjectViewAsync('system', design, {
				startkey: `${rootId}.`,
				endkey: `${rootId}.\u9999`,
			});
			for (const row of res.rows || []) {
				const obj = row.value;
				const oid = row.id || (obj && obj._id);
				if (oid && obj) {
					objects[oid] = obj;
				}
			}
		} catch {
			/* View fehlt oder Timeout — Typ bleibt unbekannt */
		}
	}
	return objects;
}

/**
 * Setzt `detectedType` auf den Einträgen der deviceMap (gleiche deviceId).
 * Schon gesetzte DM-Rollen (`common.role` = rgb/blind/…) werden nicht nochmal gescannt.
 *
 * @param {object} adapter ioBroker-Adapter inkl. optionalem log.debug
 * @param {object} deviceMap Map memberId → Discovery-Gerät
 * @returns {Promise<{ scanned: number, typed: number }>} wie viele Kanäle erkannt wurden
 */
async function enrichDeviceMapWithDetector(adapter, deviceMap) {
	const stats = { scanned: 0, typed: 0 };
	if (!deviceMap || typeof deviceMap !== 'object') {
		return stats;
	}
	const byDevice = new Map();
	for (const entry of Object.values(deviceMap)) {
		if (!entry || !entry.deviceId) {
			continue;
		}
		if (!byDevice.has(entry.deviceId)) {
			byDevice.set(entry.deviceId, []);
		}
		byDevice.get(entry.deviceId).push(entry);
	}

	for (const [deviceId, entries] of byDevice) {
		let kind = '';
		for (const e of entries) {
			if (looksLikeDetectorType(e.role)) {
				kind = String(e.role).trim();
				break;
			}
		}
		if (!kind && ChannelDetectorCtor) {
			const objects = await loadSubtreeObjects(adapter, deviceId);
			const stateCount = Object.values(objects).filter(o => o && o.type === 'state').length;
			if (stateCount > 0 && stateCount <= MAX_SUBTREE_STATES) {
				stats.scanned++;
				kind = detectPrimaryType(objects, deviceId);
			}
		}
		if (!kind) {
			continue;
		}
		stats.typed++;
		for (const e of entries) {
			e.detectedType = kind;
		}
	}
	if (adapter && adapter.log && typeof adapter.log.debug === 'function') {
		adapter.log.debug(`Device types: ${stats.typed} of ${byDevice.size} (scanned ${stats.scanned})`);
	}
	return stats;
}

module.exports = {
	MAX_SUBTREE_STATES,
	detectPrimaryType,
	loadSubtreeObjects,
	enrichDeviceMapWithDetector,
};
