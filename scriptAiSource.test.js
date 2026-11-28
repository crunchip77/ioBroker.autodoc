'use strict';

const { expect } = require('chai');
const {
	MIN_INTENT_CHARS,
	extractJsComments,
	isVisualScriptEngine,
	scriptAiPayload,
	scriptDescText,
} = require('./lib/scriptAiSource');

describe('scriptAiSource', () => {
	it('erkennt Blockly und Rules als visuell', () => {
		expect(isVisualScriptEngine('Blockly')).to.equal(true);
		expect(isVisualScriptEngine('Rules')).to.equal(true);
		expect(isVisualScriptEngine('Javascript/js')).to.equal(false);
	});

	it('zieht Block- und Zeilenkommentare, nicht String-Inhalte', () => {
		const src = `const x = 'http://x'; // keep
/* Kopf
 * Wetter-App für die Uhr im Flur, Temperatur von der Station.
 */
log("not // a comment");`;
		const c = extractJsComments(src);
		expect(c.some(t => t.includes('keep'))).to.equal(true);
		expect(c.some(t => t.includes('Wetter-App'))).to.equal(true);
		expect(c.join(' ')).to.not.include('http://x');
	});

	it('Blockly: nur Label, kein generierter Quelltext', () => {
		const p = scriptAiPayload({
			engineType: 'Blockly',
			desc: '',
			source: 'var schedule1;\n// backup 5:20\nsetState("x", true);',
		});
		expect(p.mode).to.equal('label');
	});

	it('dicker Kopfkommentar → intent, dünner Kommentar → source', () => {
		const fat = `/*
 * AwTrix Wetter: Außentemperatur der eigenen Station auf die Uhr,
 * Icon weiter von OpenWeatherMap. Alle 60 Sekunden nachladen.
 */
const x = 1;`;
		expect(scriptAiPayload({ engineType: 'Javascript/js', source: fat }).mode).to.equal('intent');
		expect(scriptAiPayload({ engineType: 'Javascript/js', source: 'const x = 1; // x' }).mode).to.equal('source');
		expect(MIN_INTENT_CHARS).to.equal(80);
	});

	it('common.desc allein kann Intent tragen', () => {
		const long =
			'Schaltet nachts die Sprachausgabe an der Haustür aus und morgens wieder ein, damit Gäste nicht geweckt werden.';
		expect(scriptDescText(long).length).to.be.greaterThan(20);
		expect(scriptAiPayload({ engineType: 'Javascript/js', desc: long, source: 'const a=1;' }).mode).to.equal(
			'intent',
		);
	});
});
