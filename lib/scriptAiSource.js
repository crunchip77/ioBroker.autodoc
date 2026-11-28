'use strict';

/**
 * Was die Skript-KI an das Modell schickt.
 * Warum: Voller Quelltext ist teuer und riskant. Bei euch steht die Absicht oft im Kopfkommentar.
 * Blockly/Rules: nur Name (kein generiertes JS, kein XML).
 */

/** Ab so vielen Zeichen (desc + Kommentare) reicht Intent — kein voller Code. */
const MIN_INTENT_CHARS = 80;

/**
 * @param {unknown} engineType common.engineType
 * @returns {boolean} Blockly oder Rules — kein Quelltext an die KI
 */
function isVisualScriptEngine(engineType) {
	const t = String(engineType || '').toLowerCase();
	return t.includes('blockly') || t.includes('rules');
}

/**
 * Zieht // und /* *-Kommentare aus JS, überspringt Strings.
 *
 * @param {unknown} source common.source
 * @returns {string[]} nicht-leere Kommentartexte
 */
function extractJsComments(source) {
	const s = String(source || '');
	const out = [];
	let i = 0;
	let state = 'code';
	let buf = '';
	while (i < s.length) {
		const c = s[i];
		const n = s[i + 1];
		if (state === 'code') {
			if (c === '/' && n === '/') {
				state = 'line';
				buf = '';
				i += 2;
				continue;
			}
			if (c === '/' && n === '*') {
				state = 'block';
				buf = '';
				i += 2;
				continue;
			}
			if (c === "'") {
				state = 'sq';
				i += 1;
				continue;
			}
			if (c === '"') {
				state = 'dq';
				i += 1;
				continue;
			}
			if (c === '`') {
				state = 'tmpl';
				i += 1;
				continue;
			}
			i += 1;
			continue;
		}
		if (state === 'line') {
			if (c === '\n') {
				pushComment(out, buf);
				buf = '';
				state = 'code';
			} else {
				buf += c;
			}
			i += 1;
			continue;
		}
		if (state === 'block') {
			if (c === '*' && n === '/') {
				pushComment(out, buf);
				buf = '';
				state = 'code';
				i += 2;
				continue;
			}
			buf += c;
			i += 1;
			continue;
		}
		if (c === '\\') {
			i += 2;
			continue;
		}
		if (state === 'sq' && c === "'") {
			state = 'code';
		} else if (state === 'dq' && c === '"') {
			state = 'code';
		} else if (state === 'tmpl' && c === '`') {
			state = 'code';
		}
		i += 1;
	}
	if (state === 'line') {
		pushComment(out, buf);
	}
	return out;
}

/**
 * @param {string[]} out gesammelte Kommentare
 * @param {string} raw ein Kommentar, noch roh
 */
function pushComment(out, raw) {
	let t = String(raw || '').trim();
	if (!t) {
		return;
	}
	t = t.replace(/^\s*\*+\s?/gm, '').trim();
	if (!t) {
		return;
	}
	if (/^(eslint|jshint|istanbul|prettier|ts-ignore|ts-expect)/i.test(t)) {
		return;
	}
	out.push(t);
}

/**
 * @param {unknown} desc common.desc am Skript
 * @returns {string} getrimmter Text oder leer
 */
function scriptDescText(desc) {
	if (typeof desc === 'string') {
		return desc.trim();
	}
	return '';
}

/**
 * @param {{ desc?: unknown, source?: unknown, engineType?: unknown }} script Skript aus Discovery
 * @returns {{ mode: 'label'|'intent'|'source', intent: string }} welcher Text an die KI geht
 */
function scriptAiPayload(script) {
	const desc = scriptDescText(script && script.desc);
	if (isVisualScriptEngine(script && script.engineType)) {
		return { mode: 'label', intent: desc };
	}
	const comments = extractJsComments(script && script.source);
	const intent = [desc, ...comments].filter(Boolean).join('\n').trim();
	const compact = intent.replace(/\s+/g, ' ').trim();
	if (compact.length >= MIN_INTENT_CHARS) {
		return { mode: 'intent', intent };
	}
	return { mode: 'source', intent };
}

module.exports = {
	MIN_INTENT_CHARS,
	extractJsComments,
	isVisualScriptEngine,
	scriptAiPayload,
	scriptDescText,
};
