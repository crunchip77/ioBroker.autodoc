'use strict';

/**
 * Lesende sendTo-Antworten (Context-Pack, Meta, Raumkurz).
 * generateNow-Rechte: lib/sendToSenderAcl.js
 */

/**
 * @param {unknown} raw Dateiinhalt von autodoc-context.json
 * @returns {{ ok: true, pack: object } | { ok: false, error: 'not_generated' | 'invalid' }} geparstes Pack oder Fehlergrund
 */
function parseContextPackJson(raw) {
	const s = String(raw || '').trim();
	if (!s) {
		return { ok: false, error: 'not_generated' };
	}
	try {
		const pack = JSON.parse(s);
		if (!pack || typeof pack !== 'object' || Array.isArray(pack)) {
			return { ok: false, error: 'invalid' };
		}
		return { ok: true, pack };
	} catch {
		return { ok: false, error: 'invalid' };
	}
}

/**
 * sendTo-Payload → Suchtext (Raumname oder enum-Id).
 *
 * @param {unknown} message Drittes Argument von sendTo (String oder { room | name | id })
 * @returns {string} getrimmt, darf leer sein (= alle Räume im Pack)
 */
function normalizeRoomQuery(message) {
	if (message == null || message === '') {
		return '';
	}
	if (typeof message === 'string' || typeof message === 'number') {
		return String(message).trim();
	}
	if (typeof message === 'object' && !Array.isArray(message)) {
		const q =
			Reflect.get(message, 'room') != null
				? Reflect.get(message, 'room')
				: Reflect.get(message, 'name') != null
					? Reflect.get(message, 'name')
					: Reflect.get(message, 'id');
		return q != null ? String(q).trim() : '';
	}
	return '';
}

/**
 * Räume aus dem Pack, optional gefiltert; Highlights aus dem Gäste-Teil dazu.
 *
 * @param {object|null|undefined} pack Ergebnis von parseContextPackJson
 * @param {unknown} message sendTo-Payload
 * @returns {{ query: string, truncated: boolean, items: object[] }} Treffer inkl. Gäste-Highlights
 */
function findRoomBrief(pack, message) {
	const roomsWrap = pack && pack.rooms && typeof pack.rooms === 'object' ? pack.rooms : {};
	const guestWrap = pack && pack.guest && typeof pack.guest === 'object' ? pack.guest : {};
	const rooms = Array.isArray(roomsWrap.list) ? roomsWrap.list : [];
	const guests = Array.isArray(guestWrap.rooms) ? guestWrap.rooms : [];
	const guestByName = new Map();
	for (const g of guests) {
		if (g && g.name) {
			guestByName.set(String(g.name).toLowerCase(), g);
		}
	}
	const query = normalizeRoomQuery(message);
	const q = query.toLowerCase();
	const selected = q
		? rooms.filter(r => {
				if (!r) {
					return false;
				}
				const name = String(r.name || '').toLowerCase();
				const id = String(r.id || '').toLowerCase();
				return name.includes(q) || id.includes(q);
			})
		: rooms;
	const items = selected.map(r => {
		const g = guestByName.get(String(r.name || '').toLowerCase());
		return {
			id: r.id || '',
			name: r.name || '',
			deviceCount: r.deviceCount != null ? r.deviceCount : 0,
			highlights: g && Array.isArray(g.highlights) ? g.highlights : [],
		};
	});
	return {
		query,
		truncated: !!roomsWrap.truncated,
		items,
	};
}

/**
 * Meta ohne das große JSON: Zeitpunkte, HTML-URLs, Datei-Hashes.
 *
 * @param {{ lastGeneration?: string, lastTrigger?: string, templateVersion?: string, htmlUrlAdmin?: string, htmlUrlUser?: string, htmlUrlOnboarding?: string, exportHashesJson?: string }} states gelesene State-Werte
 * @returns {{ result: string, lastGeneration: string, lastTrigger: string, templateVersion: string, htmlUrlAdmin: string, htmlUrlUser: string, htmlUrlOnboarding: string, hashes: object, hasContextPack: boolean }} sendTo-Payload
 */
function buildExportMeta(states) {
	const s = states && typeof states === 'object' ? states : {};
	let hashes = {};
	const raw = String(s.exportHashesJson || '').trim();
	if (raw) {
		try {
			const parsed = JSON.parse(raw);
			if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
				hashes = parsed;
			}
		} catch {
			hashes = {};
		}
	}
	return {
		result: 'ok',
		lastGeneration: s.lastGeneration || '',
		lastTrigger: s.lastTrigger || '',
		templateVersion: s.templateVersion || '',
		htmlUrlAdmin: s.htmlUrlAdmin || '',
		htmlUrlUser: s.htmlUrlUser || '',
		htmlUrlOnboarding: s.htmlUrlOnboarding || '',
		hashes,
		hasContextPack: Object.prototype.hasOwnProperty.call(hashes, 'autodoc-context.json'),
	};
}

module.exports = {
	parseContextPackJson,
	normalizeRoomQuery,
	findRoomBrief,
	buildExportMeta,
};
