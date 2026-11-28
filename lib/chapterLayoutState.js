'use strict';

/**
 * Kapitel-Liste für Admin-React: JSON-String aus native → Reihenfolge + Sichtbarkeit.
 * Warum: Adapter speichert weiter JSON-Arrays; die UI zeigt Listen statt Roh-JSON.
 */

/**
 * @param {unknown} raw native-Wert (String oder Array)
 * @returns {string[]} nur String-Ids
 */
function parseIdArray(raw) {
	if (Array.isArray(raw)) {
		return raw.filter(id => typeof id === 'string' && id.trim());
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
		if (!Array.isArray(parsed)) {
			return [];
		}
		return parsed.filter(id => typeof id === 'string' && id.trim());
	} catch {
		return [];
	}
}

/**
 * Volle Reihenfolge: gespeicherte Ids (gültig) zuerst, Rest der Defaults hinten.
 *
 * @param {string[]} defaultIds Katalog
 * @param {string[]} storedOrder aus Config
 * @returns {string[]} jede Default-Id genau einmal
 */
function mergeVisibleOrder(defaultIds, storedOrder) {
	const allowed = new Set(defaultIds);
	const out = [];
	for (const id of storedOrder) {
		if (allowed.has(id) && !out.includes(id)) {
			out.push(id);
		}
	}
	for (const id of defaultIds) {
		if (!out.includes(id)) {
			out.push(id);
		}
	}
	return out;
}

/**
 * @param {string[]} list aktuelle Reihenfolge
 * @param {number} index Eintrag
 * @param {number} delta -1 hoch, +1 runter
 * @returns {string[]} neue Liste
 */
function moveItem(list, index, delta) {
	const next = list.slice();
	const j = index + delta;
	if (index < 0 || j < 0 || index >= next.length || j >= next.length) {
		return next;
	}
	const tmp = next[index];
	next[index] = next[j];
	next[j] = tmp;
	return next;
}

/**
 * @param {string[]} list aktuelle Reihenfolge
 * @param {number} fromIndex Start
 * @param {number} toIndex Drop-Ziel
 * @returns {string[]} neue Liste
 */
function moveItemTo(list, fromIndex, toIndex) {
	if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0 || fromIndex >= list.length || toIndex >= list.length) {
		return list.slice();
	}
	const next = list.slice();
	const [item] = next.splice(fromIndex, 1);
	next.splice(toIndex, 0, item);
	return next;
}

module.exports = {
	parseIdArray,
	mergeVisibleOrder,
	moveItem,
	moveItemTo,
};
