'use strict';

/**
 * Namen für die Admin-Auswahlliste — dieselbe Quelle wie Generate (Enum/Instanz).
 * Warum getrennt von NotesTable: unit-testbar ohne Admin-Socket.
 */

/**
 * @param {unknown} value common.name (String oder { de, en, … })
 * @param {string} lang Dokumentationssprache
 * @returns {string} Anzeigename
 */
function i18nName(value, lang) {
	if (value == null) {
		return '';
	}
	if (typeof value === 'string') {
		return value;
	}
	if (typeof value === 'object') {
		const rec = /** @type {Record<string, unknown>} */ (value);
		const pick = rec[lang] || rec.en || Object.values(rec)[0];
		return typeof pick === 'string' ? pick : '';
	}
	return '';
}

/**
 * Admin-Socket liefert oft eine Map id→Objekt, Adapter-Tests ein rows-Array.
 *
 * @param {unknown} raw View-Ergebnis
 * @returns {unknown[]} Zeilen { id, value } oder Rohobjekte
 */
function viewToRows(raw) {
	if (Array.isArray(raw)) {
		return raw;
	}
	if (!raw || typeof raw !== 'object') {
		return [];
	}
	const rec = /** @type {Record<string, unknown>} */ (raw);
	if (Array.isArray(rec.rows)) {
		return rec.rows;
	}
	const out = [];
	for (const id of Object.keys(rec)) {
		if (id === 'rows') {
			continue;
		}
		out.push({ id, value: rec[id] });
	}
	return out;
}

/**
 * @param {unknown} rows getObjectView-Zeilen oder Socket-Map
 * @returns {{ id: string, value: object }[]} Zeilen mit id und Objekt
 */
function asRows(rows) {
	const list = viewToRows(rows);
	const out = [];
	for (const row of list) {
		if (!row || typeof row !== 'object') {
			continue;
		}
		const rec = /** @type {Record<string, unknown>} */ (row);
		const value =
			rec.value && typeof rec.value === 'object' ? /** @type {Record<string, unknown>} */ (rec.value) : rec;
		const id = String(rec.id || value._id || '');
		out.push({ id, value });
	}
	return out;
}

/**
 * @param {unknown} rows Enum-View (Räume oder Funktionen)
 * @param {string} lang Dokumentationssprache
 * @param {string} folderId z. B. enum.rooms — Ordner selbst weglassen
 * @returns {string[]} sortierte Anzeigenamen
 */
function namesFromEnumRows(rows, lang, folderId) {
	const seen = new Set();
	const out = [];
	const code = lang || 'en';
	for (const row of asRows(rows)) {
		if (!row.id || row.id === folderId) {
			continue;
		}
		const common =
			row.value.common && typeof row.value.common === 'object'
				? /** @type {Record<string, unknown>} */ (row.value.common)
				: {};
		const fallback = row.id.split('.').filter(Boolean).pop() || '';
		const name = i18nName(common.name, code) || fallback;
		if (!name || seen.has(name)) {
			continue;
		}
		seen.add(name);
		out.push(name);
	}
	out.sort((a, b) => a.localeCompare(b, code));
	return out;
}

/**
 * @param {unknown} rows Instanz-View
 * @returns {string[]} eindeutige Adapter-Namen (hue, nicht hue.0)
 */
function adapterNamesFromInstanceRows(rows) {
	const seen = new Set();
	const out = [];
	for (const row of asRows(rows)) {
		const common =
			row.value.common && typeof row.value.common === 'object'
				? /** @type {Record<string, unknown>} */ (row.value.common)
				: {};
		const fromId = row.id.split('.')[2] || '';
		const name = typeof common.name === 'string' && common.name ? common.name : fromId;
		if (!name || seen.has(name)) {
			continue;
		}
		seen.add(name);
		out.push(name);
	}
	out.sort((a, b) => a.localeCompare(b, 'en'));
	return out;
}

/**
 * @param {{ rooms?: unknown, functions?: unknown, instances?: unknown }} views Object-Views
 * @param {string} lang Dokumentationssprache
 * @returns {{ rooms: string[], functions: string[], adapters: string[] }} sortierte Namenslisten
 */
function pickNamesFromViews(views, lang) {
	const src = views && typeof views === 'object' ? views : {};
	return {
		rooms: namesFromEnumRows(src.rooms, lang, 'enum.rooms'),
		functions: namesFromEnumRows(src.functions, lang, 'enum.functions'),
		adapters: adapterNamesFromInstanceRows(src.instances),
	};
}

module.exports = {
	i18nName,
	viewToRows,
	namesFromEnumRows,
	adapterNamesFromInstanceRows,
	pickNamesFromViews,
};
