'use strict';

/**
 * type-detector-Gerätetypen (Device Manager / Alias-Kanal `common.role`)
 * auf die AutoDoc-Kategorien mappen.
 *
 * Warum extra: State-Rollen heißen `switch.light`, DM-Kanäle oft nur `rgb` / `blind`.
 * Ohne diese Tabelle landet vieles in „other“.
 */

const DETECTOR_KIND = {
	airCondition: { category: 'thermostat', icon: '🌡️' },
	airPurifier: { category: 'other', icon: '💨' },
	airQuality: { category: 'other', icon: '💨' },
	blind: { category: 'blind', icon: '🪟' },
	blindButtons: { category: 'blind', icon: '🪟' },
	button: { category: 'switch', icon: '🔘' },
	buttonSensor: { category: 'switch', icon: '🔘' },
	camera: { category: 'camera', icon: '📷' },
	chart: { category: 'other', icon: '📈' },
	cie: { category: 'light', icon: '💡' },
	coAlarm: { category: 'alarm', icon: '🚨' },
	contact: { category: 'door', icon: '🚪' },
	cte: { category: 'light', icon: '💡' },
	dimmer: { category: 'dimmer', icon: '💡' },
	door: { category: 'door', icon: '🚪' },
	electricity: { category: 'power', icon: '⚡' },
	fan: { category: 'other', icon: '💨' },
	fireAlarm: { category: 'alarm', icon: '🚨' },
	floodAlarm: { category: 'alarm', icon: '🚨' },
	flow: { category: 'other', icon: '💧' },
	gate: { category: 'door', icon: '🚪' },
	hue: { category: 'light', icon: '💡' },
	humidity: { category: 'humidity', icon: '💧' },
	illuminance: { category: 'other', icon: '☀️' },
	info: { category: 'other', icon: 'ℹ️' },
	light: { category: 'light', icon: '💡' },
	lock: { category: 'lock', icon: '🔒' },
	media: { category: 'media', icon: '🎵' },
	motion: { category: 'motion', icon: '🚶' },
	percentage: { category: 'other', icon: '📦' },
	pressure: { category: 'other', icon: '📦' },
	pump: { category: 'other', icon: '💧' },
	rgb: { category: 'light', icon: '💡' },
	rgbSingle: { category: 'light', icon: '💡' },
	rgbwSingle: { category: 'light', icon: '💡' },
	slider: { category: 'dimmer', icon: '💡' },
	socket: { category: 'switch', icon: '🔌' },
	temperature: { category: 'thermostat', icon: '🌡️' },
	thermostat: { category: 'thermostat', icon: '🌡️' },
	tv: { category: 'media', icon: '📺' },
	vacuumCleaner: { category: 'other', icon: '🧹' },
	volume: { category: 'media', icon: '🎵' },
	weatherCurrent: { category: 'other', icon: '🌤️' },
	weatherForecast: { category: 'other', icon: '🌤️' },
	window: { category: 'window', icon: '🪟' },
	windowTilt: { category: 'window', icon: '🪟' },
};

/**
 * Spezifischere Typen zuerst — ein Rollo liefert oft zusätzlich Strommessung/Button.
 * ChannelDetector listet alle Treffer; wir wollen den „Hauptjob“ des Geräts.
 */
const DETECTOR_PRIORITY = [
	'airCondition',
	'thermostat',
	'vacuumCleaner',
	'camera',
	'lock',
	'gate',
	'blind',
	'blindButtons',
	'rgb',
	'rgbSingle',
	'rgbwSingle',
	'hue',
	'cie',
	'cte',
	'dimmer',
	'light',
	'socket',
	'motion',
	'door',
	'window',
	'windowTilt',
	'fireAlarm',
	'floodAlarm',
	'coAlarm',
	'humidity',
	'temperature',
	'media',
	'tv',
	'volume',
	'fan',
	'airPurifier',
	'electricity',
	'slider',
	'button',
	'contact',
];

/**
 * @param {string} type type-detector `Types` oder Kanal-`common.role`
 * @returns {{ category: string, icon: string }|null} ohne i18n-Key (setzt roleMapper)
 */
function mapDetectorType(type) {
	const key = String(type || '').trim();
	if (!key) {
		return null;
	}
	return DETECTOR_KIND[key] || null;
}

/**
 * Device-Manager / type-detector speichert den Typ oft 1:1 in `common.role` (`rgb`, `blind`).
 *
 * @param {string} role Kanal-`common.role` oder State-Role
 * @returns {boolean} true, wenn der String ein type-detector-Typname ist
 */
function looksLikeDetectorType(role) {
	return mapDetectorType(role) !== null;
}

/**
 * @param {string[]} types Erkannte type-detector-Typen
 * @returns {string} gewählter Typ oder leer
 */
function pickPrimaryDetectorType(types) {
	let best = '';
	let bestRank = 999;
	for (const raw of types || []) {
		const t = String(raw || '').trim();
		if (!t) {
			continue;
		}
		const idx = DETECTOR_PRIORITY.indexOf(t);
		const rank = idx === -1 ? 80 : idx;
		if (rank < bestRank) {
			bestRank = rank;
			best = t;
		}
	}
	return best;
}

module.exports = {
	DETECTOR_KIND,
	DETECTOR_PRIORITY,
	mapDetectorType,
	looksLikeDetectorType,
	pickPrimaryDetectorType,
};
