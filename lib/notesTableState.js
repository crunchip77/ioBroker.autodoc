'use strict';

/**
 * Adapter-/Raum-Notizen und Ausblend-Listen: native bleibt ein Array von Objekten.
 * Warum eigene Parse-Hilfe: jsonConfig-Tabellen und React-Widget müssen dieselben Zeilen lesen.
 */

const MAX_NOTE_ROWS = 40;
const MAX_NOTE_CHARS = 4000;

/**
 * Modus nur aus dem jsonConfig-attr (keine Extra-Keys — Admin lehnt die ab).
 *
 * @param {unknown} attr Feldname in native
 * @returns {{ keyField: 'adapter' | 'room', hasNote: boolean, hintKey: string }} welcher Spaltentyp
 */
function modeFromAttr(attr) {
	const a = String(attr || '');
	if (a === 'adapterNotes' || a.includes('HideAdapters')) {
		return {
			keyField: 'adapter',
			hasNote: a === 'adapterNotes',
			hintKey: a === 'adapterNotes' ? 'notes_hint_adapter' : 'notes_hint_hide_adapters',
		};
	}
	return {
		keyField: 'room',
		hasNote: a === 'roomNotes',
		hintKey: a === 'roomNotes' ? 'notes_hint_room' : 'notes_hint_hide_rooms',
	};
}

/**
 * @param {unknown} raw native-Wert (Array oder JSON-String)
 * @returns {unknown[]} Rohzeilen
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
 * @param {unknown} row eine Tabellenzeile
 * @param {{ keyField: 'adapter' | 'room', hasNote: boolean, hintKey: string }} mode Spalten
 * @returns {{ adapter?: string, room?: string, note?: string } | null} normalisierte Zeile oder null
 */
function asRow(row, mode) {
	if (!row || typeof row !== 'object') {
		return null;
	}
	const key = String(Reflect.get(row, mode.keyField) || '');
	if (mode.keyField === 'adapter') {
		if (!mode.hasNote) {
			return { adapter: key };
		}
		let note = String(Reflect.get(row, 'note') || '');
		if (note.length > MAX_NOTE_CHARS) {
			note = note.slice(0, MAX_NOTE_CHARS);
		}
		return { adapter: key, note };
	}
	if (!mode.hasNote) {
		return { room: key };
	}
	let note = String(Reflect.get(row, 'note') || '');
	if (note.length > MAX_NOTE_CHARS) {
		note = note.slice(0, MAX_NOTE_CHARS);
	}
	return { room: key, note };
}

/**
 * UI-Zeilen (auch leere Entwürfe, damit Tippen nicht verloren geht).
 *
 * @param {unknown} raw native-Wert
 * @param {{ keyField: 'adapter' | 'room', hasNote: boolean, hintKey: string }} mode Spalten
 * @returns {{ adapter?: string, room?: string, note?: string }[]} UI-Zeilen
 */
function parseRows(raw, mode) {
	const out = [];
	const arr = parseArray(raw);
	for (let i = 0; i < arr.length && out.length < MAX_NOTE_ROWS; i++) {
		const row = asRow(arr[i], mode);
		if (row) {
			out.push(row);
		}
	}
	return out;
}

/**
 * @param {{ keyField: 'adapter' | 'room', hasNote: boolean, hintKey: string }} mode Spalten
 * @returns {{ adapter?: string, room?: string, note?: string }} leere Zeile
 */
function emptyRow(mode) {
	if (mode.keyField === 'adapter') {
		return mode.hasNote ? { adapter: '', note: '' } : { adapter: '' };
	}
	return mode.hasNote ? { room: '', note: '' } : { room: '' };
}

/**
 * @param {{ adapter?: string, room?: string, note?: string }[]} rows UI-Zeilen
 * @param {{ keyField: 'adapter' | 'room', hasNote: boolean, hintKey: string }} mode Spalten
 * @returns {{ adapter?: string, room?: string, note?: string }[]} native-Array, gekürzt
 */
function sanitizeRows(rows, mode) {
	const list = Array.isArray(rows) ? rows : [];
	const out = [];
	for (let i = 0; i < list.length && out.length < MAX_NOTE_ROWS; i++) {
		const row = asRow(list[i], mode);
		if (row) {
			out.push(row);
		}
	}
	return out;
}

module.exports = {
	MAX_NOTE_ROWS,
	MAX_NOTE_CHARS,
	modeFromAttr,
	parseRows,
	emptyRow,
	sanitizeRows,
};
