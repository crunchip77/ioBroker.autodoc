'use strict';

/**
 * Lücken, die der Scan nicht füllen kann — damit Admin/Familie das nicht für „ausgeblendet“ halten.
 */

const NAME_CAP = 8;

/**
 * @param {unknown} value common.name / Tabellen-Key
 * @returns {string}
 */
function normName(value) {
	return String(value || '')
		.trim()
		.toLowerCase();
}

/**
 * @param {string[]} names
 * @returns {string}
 */
function joinNames(names) {
	const list = Array.isArray(names) ? names.filter(Boolean) : [];
	const cap = list.slice(0, NAME_CAP);
	const extra = list.length - cap.length;
	if (extra > 0) {
		return `${cap.join(', ')} (+${extra})`;
	}
	return cap.join(', ');
}

/**
 * @param {Set<string>} known kleingeschriebene Namen
 * @param {Record<string, unknown>|null|undefined} notes Map Name→Text
 * @returns {string[]} Keys ohne Treffer in known
 */
function unmatchedNoteKeys(known, notes) {
	if (!notes || typeof notes !== 'object') {
		return [];
	}
	const out = [];
	for (const key of Object.keys(notes)) {
		const text = notes[key];
		if (text == null || !String(text).trim()) {
			continue;
		}
		if (!known.has(normName(key))) {
			out.push(key);
		}
	}
	out.sort((a, b) => a.localeCompare(b, 'en'));
	return out;
}

/**
 * @param {{ rooms?: { rooms?: Array<{ name?: string, deviceCount?: number }>, functions?: Array<{ name?: string }> }, adapters?: { adapters?: Array<{ name?: string }> }, manualContext?: { rooms?: object, functions?: object, adapters?: object } }} input
 * @returns {{ emptyRooms: string[], unmatchedRoomNotes: string[], unmatchedFunctionNotes: string[], unmatchedAdapterNotes: string[] }}
 */
function buildDocGaps(input) {
	const src = input && typeof input === 'object' ? input : {};
	const roomsWrap = src.rooms && typeof src.rooms === 'object' ? src.rooms : {};
	const adaptersWrap = src.adapters && typeof src.adapters === 'object' ? src.adapters : {};
	const manual = src.manualContext && typeof src.manualContext === 'object' ? src.manualContext : {};
	const roomList = Array.isArray(roomsWrap.rooms) ? roomsWrap.rooms : [];
	const functionList = Array.isArray(roomsWrap.functions) ? roomsWrap.functions : [];
	const adapterList = Array.isArray(adaptersWrap.adapters) ? adaptersWrap.adapters : [];

	const emptyRooms = [];
	const knownRooms = new Set();
	for (const room of roomList) {
		const name = room && room.name ? String(room.name) : '';
		if (!name) {
			continue;
		}
		knownRooms.add(normName(name));
		const n = room.deviceCount != null ? Number(room.deviceCount) : 0;
		if (n === 0) {
			emptyRooms.push(name);
		}
	}

	const knownFunctions = new Set();
	for (const fn of functionList) {
		if (fn && fn.name) {
			knownFunctions.add(normName(fn.name));
		}
	}

	const knownAdapters = new Set();
	for (const ad of adapterList) {
		if (ad && ad.name) {
			knownAdapters.add(normName(ad.name));
		}
	}

	return {
		emptyRooms,
		unmatchedRoomNotes: unmatchedNoteKeys(knownRooms, manual.rooms),
		unmatchedFunctionNotes: unmatchedNoteKeys(knownFunctions, manual.functions),
		unmatchedAdapterNotes: unmatchedNoteKeys(knownAdapters, manual.adapters),
	};
}

/**
 * @param {{ emptyRooms?: string[], unmatchedRoomNotes?: string[], unmatchedFunctionNotes?: string[], unmatchedAdapterNotes?: string[] }|null|undefined} gaps
 * @returns {boolean}
 */
function hasDocGaps(gaps) {
	if (!gaps || typeof gaps !== 'object') {
		return false;
	}
	return (
		(gaps.emptyRooms && gaps.emptyRooms.length > 0) ||
		(gaps.unmatchedRoomNotes && gaps.unmatchedRoomNotes.length > 0) ||
		(gaps.unmatchedFunctionNotes && gaps.unmatchedFunctionNotes.length > 0) ||
		(gaps.unmatchedAdapterNotes && gaps.unmatchedAdapterNotes.length > 0)
	);
}

/**
 * @param {object} gaps
 * @param {(key: string, ...args: unknown[]) => string} t
 * @returns {string[]}
 */
function docGapsLines(gaps, t) {
	if (!hasDocGaps(gaps)) {
		return [];
	}
	const lines = [];
	if (gaps.emptyRooms.length > 0) {
		lines.push(t('docGapsEmptyRooms', joinNames(gaps.emptyRooms)));
	}
	if (gaps.unmatchedRoomNotes.length > 0) {
		lines.push(t('docGapsUnmatchedRooms', joinNames(gaps.unmatchedRoomNotes)));
	}
	if (gaps.unmatchedFunctionNotes.length > 0) {
		lines.push(t('docGapsUnmatchedFunctions', joinNames(gaps.unmatchedFunctionNotes)));
	}
	if (gaps.unmatchedAdapterNotes.length > 0) {
		lines.push(t('docGapsUnmatchedAdapters', joinNames(gaps.unmatchedAdapterNotes)));
	}
	return lines;
}

/**
 * @param {object} adapter buildAdapterInfo-Eintrag
 * @returns {'down'|'disconnected'|null} nur wenn alle/eine enabled Instanz ein klares Flag hat
 */
function adapterRuntimeKind(adapter) {
	const instances = adapter && Array.isArray(adapter.instances) ? adapter.instances : [];
	const enabled = instances.filter(i => i && i.enabled);
	if (enabled.length === 0) {
		return null;
	}
	const knownAlive = enabled.filter(i => i.alive === true || i.alive === false);
	if (knownAlive.length > 0 && knownAlive.every(i => i.alive === false)) {
		return 'down';
	}
	if (enabled.some(i => i.alive === true && i.connected === false)) {
		return 'disconnected';
	}
	return null;
}

module.exports = {
	buildDocGaps,
	hasDocGaps,
	docGapsLines,
	adapterRuntimeKind,
	joinNames,
	normName,
};
