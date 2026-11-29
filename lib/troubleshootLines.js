'use strict';

/**
 * Notfall-Kurzzeilen: Liste { title, note } plus Fallback der vier alten native-Felder.
 */

const MAX_TROUBLESHOOT_LINES = 12;
const MAX_LINE_CHARS = 400;

/** Titel, wenn nur die alten WLAN/Strom/Wasser/Sonstiges-Felder existieren. */
const LEGACY_TITLES = {
	de: {
		wifi: 'WLAN / Netz',
		power: 'Strom / Sicherungen',
		water: 'Wasserhahn',
		extra: 'Sonstiges',
	},
	en: {
		wifi: 'Wi-Fi / network',
		power: 'Power / fuses',
		water: 'Water shutoff',
		extra: 'Other',
	},
	fr: {
		wifi: 'Wi-Fi / réseau',
		power: 'Électricité / fusibles',
		water: 'Eau',
		extra: 'Autre',
	},
};

/**
 * @param {unknown} value Rohtext
 * @returns {string} gekürzter Einzeiler
 */
function clip(value) {
	return String(value || '')
		.replace(/\s+/g, ' ')
		.trim()
		.slice(0, MAX_LINE_CHARS);
}

/**
 * @param {unknown} raw native troubleshootLines
 * @returns {{ title: string, note: string }[]} gültige Zeilen
 */
function parseStoredLines(raw) {
	const arr = Array.isArray(raw) ? raw : [];
	const out = [];
	for (let i = 0; i < arr.length && out.length < MAX_TROUBLESHOOT_LINES; i++) {
		const row = arr[i];
		if (!row || typeof row !== 'object') {
			continue;
		}
		const title = clip(Reflect.get(row, 'title'));
		const note = clip(Reflect.get(row, 'note'));
		if (!title && !note) {
			continue;
		}
		out.push({ title, note });
	}
	return out;
}

/**
 * @param {string} lang Dokumentationssprache
 * @returns {typeof LEGACY_TITLES.de} WLAN/Strom/Wasser/Sonstiges-Titel
 */
function legacyTitlesFor(lang) {
	const l = String(lang || 'en').slice(0, 2);
	return LEGACY_TITLES[l] || LEGACY_TITLES.en;
}

/**
 * @param {Record<string, unknown>|object|null|undefined} config Adapter-native
 * @param {string} [lang] für Legacy-Titel
 * @returns {{ title: string, note: string }[]} Zeilen für UI und HTML
 */
function resolveTroubleshootLines(config, lang) {
	const stored = parseStoredLines(config && config.troubleshootLines);
	if (stored.length > 0) {
		return stored;
	}
	const titles = legacyTitlesFor(lang || (config && config.language) || 'en');
	const legacy = [
		[titles.wifi, config && config.troubleshootWifiHint],
		[titles.power, config && config.troubleshootPowerHint],
		[titles.water, config && config.troubleshootWaterHint],
		[titles.extra, config && config.troubleshootExtraHint],
	];
	const out = [];
	for (const [title, note] of legacy) {
		const n = clip(note);
		if (n) {
			out.push({ title, note: n });
		}
	}
	return out;
}

module.exports = {
	MAX_TROUBLESHOOT_LINES,
	parseStoredLines,
	resolveTroubleshootLines,
	legacyTitlesFor,
};
