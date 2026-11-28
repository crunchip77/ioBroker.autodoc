'use strict';

/**
 * Wer darf sendTo generateNow auslösen?
 *
 * js-controller ≥ 7.2.5 setzt `obj.user` (Socket-User). Ohne dieses Feld
 * (älterer Controller, Adapter, Skript) bleibt das alte Verhalten: erlaubt.
 * Ein gesetzter User braucht Gruppenrecht object.write — wie Instanz-Config,
 * nicht Shell-execute. Minimum js-controller bleibt 6.0.11.
 */

const SYSTEM_USER_ADMIN = 'system.user.admin';

/**
 * User-Id aus der sendTo-Nachricht. Leer = niemand gesetzt = nicht prüfen.
 *
 * @param {unknown} obj sendTo-Objekt (command, from, user?, …)
 * @returns {string} `system.user.…` oder `''`
 */
function normalizeMessageUser(obj) {
	if (!obj || typeof obj !== 'object') {
		return '';
	}
	const raw = 'user' in obj ? obj.user : undefined;
	if (typeof raw !== 'string') {
		return '';
	}
	const s = raw.trim();
	if (!s) {
		return '';
	}
	if (s.startsWith('system.user.')) {
		return s;
	}
	return `system.user.${s}`;
}

/**
 * Ob eine Gruppenliste diesem User object.write gibt.
 * Leere userId → true (kein Controller-User). admin immer true.
 *
 * @param {string} userId `system.user.…` oder `''`
 * @param {unknown} groups Objekte `system.group.*` (common.members + common.acl)
 * @returns {boolean} generateNow erlaubt
 */
function groupsAllowObjectWrite(userId, groups) {
	if (!userId) {
		return true;
	}
	if (userId === SYSTEM_USER_ADMIN) {
		return true;
	}
	if (!Array.isArray(groups)) {
		return false;
	}
	for (const g of groups) {
		if (!g || typeof g !== 'object') {
			continue;
		}
		const common = 'common' in g ? g.common : undefined;
		if (!common || typeof common !== 'object') {
			continue;
		}
		const members = Array.isArray(common.members) ? common.members : [];
		if (!members.includes(userId)) {
			continue;
		}
		if (common.acl && common.acl.object && common.acl.object.write === true) {
			return true;
		}
	}
	return false;
}

module.exports = {
	SYSTEM_USER_ADMIN,
	normalizeMessageUser,
	groupsAllowObjectWrite,
};
