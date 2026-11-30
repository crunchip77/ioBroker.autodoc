'use strict';

/**
 * Liest den optionalen AutoDoc-Satz aus `common.custom`.
 * Warum: Objekte (Raum, Gerät, Instanz) können Absicht tragen, die Enums nicht kennen.
 * Die Adapter-Tabellen `roomNotes` / `adapterNotes` / `functionNotes` bleiben Fallback.
 */

/** Ein Satz, kein Essay — Generate und HTML bleiben kurz. */
const MAX_AUTODOC_NOTE_CHARS = 280;

/**
 * @param {unknown} value Rohtext
 * @returns {string} getrimmt und gekürzt
 */
function clipNote(value) {
	const s = String(value || '')
		.replace(/\s+/g, ' ')
		.trim();
	if (!s) {
		return '';
	}
	return s.length <= MAX_AUTODOC_NOTE_CHARS ? s : s.slice(0, MAX_AUTODOC_NOTE_CHARS).trim();
}

/**
 * @param {unknown} raw `common.custom.autodoc` oder `common.custom['autodoc.0']`
 * @returns {string} Notiz oder leer
 */
function noteFromCustomValue(raw) {
	if (raw == null) {
		return '';
	}
	if (typeof raw === 'string' || typeof raw === 'number') {
		return clipNote(raw);
	}
	if (typeof raw !== 'object' || Array.isArray(raw)) {
		return '';
	}
	if (Reflect.get(raw, 'enabled') === false) {
		return '';
	}
	const field =
		Reflect.get(raw, 'note') != null
			? Reflect.get(raw, 'note')
			: Reflect.get(raw, 'text') != null
				? Reflect.get(raw, 'text')
				: Reflect.get(raw, 'comment');
	return clipNote(field);
}

/**
 * @param {object|null|undefined} custom `common.custom` eines ioBroker-Objekts
 * @returns {string} erster AutoDoc-Satz
 */
function parseAutodocCustom(custom) {
	if (!custom || typeof custom !== 'object' || Array.isArray(custom)) {
		return '';
	}
	const direct = noteFromCustomValue(Reflect.get(custom, 'autodoc'));
	if (direct) {
		return direct;
	}
	for (const key of Object.keys(custom)) {
		if (!/^autodoc(\.\d+)?$/.test(key)) {
			continue;
		}
		const n = noteFromCustomValue(Reflect.get(custom, key));
		if (n) {
			return n;
		}
	}
	return '';
}

/**
 * Objekt-Notiz gewinnt; sonst Tabellen-Fallback aus der Instanz-Config.
 *
 * @param {...unknown} parts Kandidaten in Priorität
 * @returns {string} erste nicht-leere Notiz
 */
function firstNote(...parts) {
	for (const p of parts) {
		const s = clipNote(p);
		if (s) {
			return s;
		}
	}
	return '';
}

/**
 * Tabellenzelle: Objekt-Beschreibung plus Custom-Notiz.
 * Warum: `common.desc` ist Stammdaten, `custom.autodoc` die Doku-Absicht.
 * Gleicher Text nur einmal; beide verschieden → „desc — Notiz“.
 *
 * @param {unknown} desc `common.desc`
 * @param {unknown} ownerNote geparste Custom-Notiz
 * @returns {string} Anzeigetext oder leer
 */
function combineDescAndOwnerNote(desc, ownerNote) {
	const d = clipNote(desc);
	const n = clipNote(ownerNote);
	if (d && n && d !== n) {
		return `${d} — ${n}`;
	}
	return d || n;
}

module.exports = {
	MAX_AUTODOC_NOTE_CHARS,
	clipNote,
	parseAutodocCustom,
	firstNote,
	combineDescAndOwnerNote,
};
