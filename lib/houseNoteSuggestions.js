'use strict';

/**
 * KI-Vorschläge für Hauswissen — kurze Zeilen, Nutzer übernimmt selbst.
 * Warum: die KI schreibt nicht die HTML-Seite, nur Entwürfe in die nativen Notiz-Felder.
 */

const MAX_NOTE = 240;
const MAX_ITEMS = 8;

/**
 * @param {unknown} text Modell-Antwort
 * @returns {object|null} JSON-Objekt oder null
 */
function extractJsonObject(text) {
	const s = String(text || '');
	const start = s.indexOf('{');
	const end = s.lastIndexOf('}');
	if (start < 0 || end <= start) {
		return null;
	}
	try {
		const parsed = JSON.parse(s.slice(start, end + 1));
		return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null;
	} catch {
		return null;
	}
}

/**
 * @param {unknown} rows native-Notizzeilen
 * @param {string} field adapter|room|function|title
 * @returns {Set<string>} schon vorhandene Namen (klein)
 */
function existingNames(rows, field) {
	const out = new Set();
	if (!Array.isArray(rows)) {
		return out;
	}
	for (const row of rows) {
		if (!row || typeof row !== 'object') {
			continue;
		}
		const name = String(Reflect.get(row, field) || '')
			.trim()
			.toLowerCase();
		if (name) {
			out.add(name);
		}
	}
	return out;
}

/**
 * @param {unknown} list Roh-Array
 * @param {string} nameKey name oder title
 * @param {Set<string>} skip schon vorhandene
 * @returns {Array<{ name: string, note: string }>} übernehmbare Zeilen
 */
function takeNotes(list, nameKey, skip) {
	const out = [];
	if (!Array.isArray(list)) {
		return out;
	}
	for (const row of list) {
		if (!row || typeof row !== 'object' || out.length >= MAX_ITEMS) {
			continue;
		}
		const name = String(Reflect.get(row, nameKey) || Reflect.get(row, 'name') || '')
			.trim()
			.slice(0, 80);
		let note = String(Reflect.get(row, 'note') || '')
			.trim()
			.replace(/\s+/g, ' ');
		if (note.length > MAX_NOTE) {
			note = note.slice(0, MAX_NOTE);
		}
		if (!name || !note) {
			continue;
		}
		if (skip.has(name.toLowerCase())) {
			continue;
		}
		out.push({ name, note });
	}
	return out;
}

/**
 * @param {object|null|undefined} parsed JSON vom Modell
 * @param {{ roomNotes?: unknown, adapterNotes?: unknown, functionNotes?: unknown, troubleshootLines?: unknown }} config native
 * @returns {{ rooms: Array<{name:string,note:string}>, adapters: Array<{name:string,note:string}>, functions: Array<{name:string,note:string}>, emergency: Array<{name:string,note:string}> }} ohne schon vorhandene Namen
 */
function filterSuggestions(parsed, config) {
	const c = config && typeof config === 'object' ? config : {};
	const rooms = takeNotes(parsed && parsed.rooms, 'name', existingNames(c.roomNotes, 'room'));
	const adapters = takeNotes(parsed && parsed.adapters, 'name', existingNames(c.adapterNotes, 'adapter'));
	const functions = takeNotes(parsed && parsed.functions, 'name', existingNames(c.functionNotes, 'function'));
	const emergency = takeNotes(
		parsed && (parsed.emergency || parsed.troubleshoot),
		'title',
		existingNames(c.troubleshootLines, 'title'),
	);
	return { rooms, adapters, functions, emergency };
}

/**
 * @param {{ rooms?: { list?: Array<{ name?: string, deviceCount?: number, highlights?: object[] }> }, inventory?: object }} pack Context-Pack
 * @param {{ rooms?: string[], adapters?: string[], functions?: string[] }} names Pick-Listen
 * @param {string} lang de|en|fr
 * @returns {string} User-Prompt
 */
function buildSuggestPrompt(pack, names, lang) {
	const rooms = pack && pack.rooms && Array.isArray(pack.rooms.list) ? pack.rooms.list : [];
	const roomLines = rooms.slice(0, 16).map(r => {
		const n = r && r.name ? r.name : '';
		const c = r && r.deviceCount != null ? r.deviceCount : 0;
		const highs = Array.isArray(r && r.highlights)
			? r.highlights
					.map(h => (h && h.name ? `${h.name}=${h.value}` : ''))
					.filter(Boolean)
					.join('; ')
			: '';
		return highs ? `${n} (${c}): ${highs}` : `${n} (${c})`;
	});
	const adapters = names && Array.isArray(names.adapters) ? names.adapters.slice(0, 20) : [];
	const functions = names && Array.isArray(names.functions) ? names.functions.slice(0, 12) : [];
	const langName = lang === 'de' ? 'German' : lang === 'fr' ? 'French' : 'English';
	return [
		`Write short household notes in ${langName} (max 2 sentences each).`,
		'Only facts implied by the lists. No invented wiring, passwords, or people.',
		'JSON only, shape:',
		'{"rooms":[{"name":"","note":""}],"adapters":[{"name":"","note":""}],"functions":[{"name":"","note":""}],"emergency":[{"title":"","note":""}]}',
		'Use exact names from the lists. Skip a name rather than guess.',
		'Rooms:',
		roomLines.join('\n') || '(none)',
		`Adapters: ${adapters.join(', ') || '(none)'}`,
		`Functions: ${functions.join(', ') || '(none)'}`,
		'Emergency: at most three titles (power, network, who to call) only if the lists justify it.',
	].join('\n');
}

const SUGGEST_SYSTEM = 'You help document a smart home. Return JSON only. Notes are for family, not technicians.';

/**
 * @param {object|null|undefined} parsed JSON
 * @returns {boolean} irgendetwas Übernehmbares
 */
function hasAnySuggestion(parsed) {
	if (!parsed) {
		return false;
	}
	return parsed.rooms.length + parsed.adapters.length + parsed.functions.length + parsed.emergency.length > 0;
}

module.exports = {
	MAX_NOTE,
	extractJsonObject,
	existingNames,
	filterSuggestions,
	buildSuggestPrompt,
	SUGGEST_SYSTEM,
	hasAnySuggestion,
};
