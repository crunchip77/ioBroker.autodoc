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
 * @param {unknown} rows getObjectView-Zeilen
 * @returns {{ id: string, value: Record<string, unknown> }[]}
 */
function asRows(rows) {
	if (!Array.isArray(rows)) {
		return [];
	}
	const out = [];
	for (const row of rows) {
		if (!row || typeof row !== 'object') {
			continue;
		}
		const rec = /** @type {Record<string, unknown>} */ (row);
		const value = rec.value && typeof rec.value === 'object' ? rec.value : rec;
		const id = String(rec.id || Reflect.get(value, '_id') || '');
		out.push({ id, value: /** @type {Record<string, unknown>} */ (value) });
	}
	return out;
}

/**
 * @param {unknown} rows Enum-View (Räume oder Funktionen)
 * @param {string} lang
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

module.exports = {
	i18nName,
	namesFromEnumRows,
	adapterNamesFromInstanceRows,
};
