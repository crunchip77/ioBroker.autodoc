'use strict';

/**
 * Antwort auf sendTo-Befehl `help` (js-controller 8: common.supportedMessages.help).
 * Warum Englisch: Schema verlangt einen Text für Assistenten (pi-agent) und Skript-Autoren.
 * write: true = der Befehl ändert etwas (Generate starten, KI abbrechen).
 */

const SENDTO_HELP_COMMANDS = [
	{ command: 'help', write: false },
	{ command: 'getStatus', write: false },
	{ command: 'getForumCard', write: false },
	{ command: 'getPickNames', write: false },
	{ command: 'getContextPack', write: false },
	{ command: 'getExportMeta', write: false },
	{ command: 'getRoomBrief', write: false },
	{ command: 'suggestHouseNotes', write: false },
	{ command: 'generateNow', write: true },
	{ command: 'cancelScriptSourceAi', write: true },
];

const SENDTO_HELP_TEXT = [
	'AutoDoc documents an ioBroker installation (HTML/JSON under /files/autodoc.<instance>/).',
	'Messages (sendTo autodoc.<n>):',
	'- help: this text. Answer { help, commands }. commands[].write true = changes something.',
	'- getStatus: last/next generation, running flag. No payload.',
	'- getForumCard: plain-text forum card string (or a hint to generate first).',
	'- getPickNames: { rooms, functions, adapters } name lists for Admin type-ahead. No payload.',
	'- getContextPack: { result, pack } from autodoc-context.json after a generate. Empty until then.',
	'- getExportMeta: URLs and hashes for the last HTML/JSON/PDF export. No payload.',
	'- getRoomBrief: compact room list from the context pack. Payload { room: "name-substring" } or a string; omit for all rooms.',
	'- suggestHouseNotes: optional System-KI drafts for room/adapter/function/emergency notes. Does not save; Admin applies. Needs a prior generate (context pack) and System-KI. { result, suggestions?, error? }.',
	'- generateNow: start a documentation run. Needs group object.write when the controller sets obj.user (js-controller >= 7.2.5). Answer { result: "ok"|"error" } then work continues.',
	'- cancelScriptSourceAi: stop pending script-source KI after the current script request. { result: "ok" }.',
	'Useful states: info.lastGeneration, info.nextGeneration, info.htmlUrlAdmin, info.htmlUrlUser, info.htmlUrlOnboarding, documentation.exportHashes.',
	'Full HTML is not in documentation.* (placeholders); read /files/ or info.htmlUrl*.',
].join('\n');

/**
 * @returns {{ help: string, commands: Array<{ command: string, write: boolean }> }} Payload für sendTo help
 */
function buildSendToHelpReply() {
	return {
		help: SENDTO_HELP_TEXT,
		commands: SENDTO_HELP_COMMANDS.map(row => ({ command: row.command, write: row.write })),
	};
}

module.exports = {
	SENDTO_HELP_COMMANDS,
	SENDTO_HELP_TEXT,
	buildSendToHelpReply,
};
