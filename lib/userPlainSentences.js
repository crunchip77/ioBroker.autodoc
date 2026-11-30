'use strict';

/**
 * Alltagssätze für die Familie-HTML aus dem Scan.
 * Warum: ohne Hauswissen-Texte soll die Seite trotzdem lesbar sein — KI-Wiki ist sonst schneller.
 */

const KIND_KEYS = {
	light: 'userKindLight',
	dimmer: 'userKindLight',
	blind: 'userKindBlind',
	thermostat: 'userKindHeat',
	valve: 'userKindHeat',
	humidity: 'userKindClimate',
	weather: 'userKindClimate',
	sensor: 'userKindSensor',
	door: 'userKindDoor',
	window: 'userKindDoor',
	lock: 'userKindDoor',
	motion: 'userKindMotion',
	switch: 'userKindSwitch',
	power: 'userKindSwitch',
	media: 'userKindMedia',
	camera: 'userKindCamera',
};

const MAX_KINDS = 3;
const MAX_LIVE = 3;

/**
 * @param {unknown} value Rohwert
 * @param {(key: string, ...args: unknown[]) => string} t Übersetzung
 * @returns {string} kurz für einen Satz
 */
function liveText(value, t) {
	if (value == null || value === '') {
		return '';
	}
	if (typeof value === 'boolean') {
		return t(value ? 'userLiveOn' : 'userLiveOff');
	}
	return String(value);
}

/**
 * @param {unknown} category Geräte-Kategorie
 * @returns {string} i18n-Key oder leer
 */
function kindKey(category) {
	const c = category && String(category).trim() ? String(category).trim() : '';
	return KIND_KEYS[c] || '';
}

/**
 * Zählt Kategorien und sammelt Live-Werte — ohne erfundene Fakten.
 *
 * @param {{ name?: string, deviceCount?: number, devices?: Array<{ category?: string, deviceName?: string, currentValue?: unknown }> }|null|undefined} room Raumzeile
 * @returns {{ name: string, deviceCount: number, kindKeys: string[], liveRaw: Array<{ name: string, value: unknown }> }} Zählung für den Alltagssatz
 */
function summarizeRoom(room) {
	const name = room && room.name ? String(room.name) : '';
	const devices = room && Array.isArray(room.devices) ? room.devices : [];
	const deviceCount = room && room.deviceCount != null ? Number(room.deviceCount) : devices.length;
	const counts = {};
	const liveRaw = [];
	for (const dev of devices) {
		const key = kindKey(dev && dev.category);
		if (key) {
			counts[key] = (counts[key] || 0) + 1;
		}
		const raw = dev && dev.currentValue;
		const deviceName = dev && dev.deviceName ? String(dev.deviceName) : '';
		if (raw != null && raw !== '' && deviceName && liveRaw.length < MAX_LIVE) {
			liveRaw.push({ name: deviceName, value: raw });
		}
	}
	const kindKeys = Object.keys(counts)
		.sort((a, b) => counts[b] - counts[a])
		.slice(0, MAX_KINDS);
	return { name, deviceCount, kindKeys, liveRaw };
}

/**
 * Ein Satz pro Raum. `t` ist i18n.t — Tests können eine Dummy-Funktion geben.
 *
 * @param {{ name?: string, deviceCount?: number, devices?: object[] }|null|undefined} room Raumzeile
 * @param {(key: string, ...args: unknown[]) => string} t Übersetzung
 * @returns {string} Alltagssatz
 */
function formatRoomPlain(room, t) {
	const sum = summarizeRoom(room);
	if (!sum.name) {
		return '';
	}
	if (!sum.deviceCount) {
		return t('userRoomPlainEmpty', sum.name);
	}
	const parts = [t('userRoomPlainCount', sum.name, sum.deviceCount)];
	if (sum.kindKeys.length > 0) {
		const kinds = sum.kindKeys.map(k => t(k)).join(', ');
		parts.push(t('userRoomPlainKinds', kinds));
	}
	if (sum.liveRaw.length > 0) {
		const list = sum.liveRaw.map(row => `${row.name} ${liveText(row.value, t)}`).join(', ');
		parts.push(t('userRoomPlainLive', list));
	}
	return parts.join(' ');
}

module.exports = {
	KIND_KEYS,
	summarizeRoom,
	formatRoomPlain,
};
