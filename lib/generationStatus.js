'use strict';

/**
 * Antwort für sendTo getStatus — Text für alte Clients, Felder für das Admin-Widget.
 *
 * @param {{ lastGeneration?: unknown, nextGeneration?: unknown, lastTrigger?: unknown, running?: unknown }} raw States + Flag
 * @returns {{ text: string, lastGeneration: string, nextGeneration: string, lastTrigger: string, running: boolean }} Anzeige plus Felder
 */
function buildGenerationStatus(raw) {
	const lastGeneration = raw && raw.lastGeneration != null ? String(raw.lastGeneration) : '';
	const nextGeneration = raw && raw.nextGeneration != null ? String(raw.nextGeneration) : '';
	const lastTrigger = raw && raw.lastTrigger != null ? String(raw.lastTrigger) : '';
	const running = !!(raw && raw.running);
	const text = lastGeneration
		? `${lastGeneration}${lastTrigger ? ` (${lastTrigger})` : ''}${nextGeneration ? ` · Next: ${nextGeneration}` : ''}`
		: 'Not yet generated';
	return { text, lastGeneration, nextGeneration, lastTrigger, running };
}

module.exports = { buildGenerationStatus };
