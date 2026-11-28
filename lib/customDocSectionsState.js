'use strict';

/**
 * Eigene Markdown-Kapitel: JSON-String in native ↔ Liste für Admin-React.
 * Warum: Adapter bleibt bei einem String; die UI braucht Titel/Text/Profile ohne Roh-JSON.
 */

const MAX_CUSTOM_SECTIONS = 12;
const MAX_CUSTOM_BODY_CHARS = 24000;
const PROFILE_SET = new Set(['admin', 'user', 'onboarding']);

/**
 * profiles leer = alle drei HTML-Profile (kein `profiles`-Feld im JSON).
 *
 * @param {unknown} raw native customDocSectionsJson
 * @returns {unknown[]} geparstes Array oder leer
 */
function parseArray(raw) {
	if (Array.isArray(raw)) {
		return raw;
	}
	if (typeof raw !== 'string') {
		return [];
	}
	const s = raw.trim();
	if (!s) {
		return [];
	}
	try {
		const parsed = JSON.parse(s);
		return Array.isArray(parsed) ? parsed : [];
	} catch {
		return [];
	}
}

/**
 * @param {unknown} row ein JSON-Objekt aus der Liste
 * @returns {{ title: string, body: string, profiles: string[] } | null} Zeile oder null
 */
function asRow(row) {
	if (!row || typeof row !== 'object') {
		return null;
	}
	const title = String(Reflect.get(row, 'title') || '').trim();
	const body = String(Reflect.get(row, 'body') || Reflect.get(row, 'bodyMarkdown') || '');
	let profiles = [];
	const rawProfiles = Reflect.get(row, 'profiles');
	if (Array.isArray(rawProfiles) && rawProfiles.length) {
		profiles = rawProfiles.map(p => String(p).trim().toLowerCase()).filter(p => PROFILE_SET.has(p));
	}
	return { title, body, profiles };
}

/**
 * Entwürfe für die UI (auch unvollständig, damit Tippen nicht verloren geht).
 *
 * @param {unknown} raw native-Wert
 * @returns {{ title: string, body: string, profiles: string[] }[]} UI-Zeilen
 */
function parseRows(raw) {
	const out = [];
	const arr = parseArray(raw);
	for (let i = 0; i < arr.length && out.length < MAX_CUSTOM_SECTIONS; i++) {
		const row = asRow(arr[i]);
		if (row) {
			out.push(row);
		}
	}
	return out;
}

/**
 * Nur vollständige Blöcke für den Export (wie bisher).
 *
 * @param {unknown} raw native-Wert
 * @returns {{ title: string, bodyMarkdown: string, profiles?: string[], anchorId: string }[]} Exportzeilen
 */
function parseRowsForExport(raw) {
	const rows = parseRows(raw);
	const out = [];
	for (const row of rows) {
		const title = row.title.trim();
		const body = row.body.trim();
		if (!title || !body) {
			continue;
		}
		if (row.profiles.length === 0) {
			out.push({
				title,
				bodyMarkdown: body.length > MAX_CUSTOM_BODY_CHARS ? body.slice(0, MAX_CUSTOM_BODY_CHARS) : body,
				anchorId: `custom-doc-${out.length}`,
			});
			continue;
		}
		out.push({
			title,
			bodyMarkdown: body.length > MAX_CUSTOM_BODY_CHARS ? body.slice(0, MAX_CUSTOM_BODY_CHARS) : body,
			profiles: row.profiles.slice(),
			anchorId: `custom-doc-${out.length}`,
		});
	}
	return out;
}

/**
 * @param {{ title: string, body: string, profiles: string[] }[]} rows UI-Zeilen
 * @returns {string} JSON für native
 */
function stringifyRows(rows) {
	const payload = rows.slice(0, MAX_CUSTOM_SECTIONS).map(row => {
		const item = {
			title: String(row.title || ''),
			body: String(row.body || ''),
		};
		if (row.profiles && row.profiles.length) {
			item.profiles = row.profiles.filter(p => PROFILE_SET.has(p));
		}
		return item;
	});
	return JSON.stringify(payload);
}

/**
 * @returns {{ title: string, body: string, profiles: string[] }} leere UI-Zeile
 */
function emptyRow() {
	return { title: '', body: '', profiles: [] };
}

module.exports = {
	MAX_CUSTOM_SECTIONS,
	MAX_CUSTOM_BODY_CHARS,
	PROFILE_SET,
	parseRows,
	parseRowsForExport,
	stringifyRows,
	emptyRow,
};
