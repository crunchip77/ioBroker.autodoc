'use strict';

const { expect } = require('chai');
const { parseAutodocCustom, firstNote, combineDescAndOwnerNote, MAX_AUTODOC_NOTE_CHARS } = require('./lib/autodocCustom');

describe('autodocCustom', () => {
	it('liest String und note/text am Objekt', () => {
		expect(parseAutodocCustom({ autodoc: 'Gäste-WC, Licht nur manuell.' })).to.equal(
			'Gäste-WC, Licht nur manuell.',
		);
		expect(parseAutodocCustom({ autodoc: { note: 'Heizung bleibt auf Auto.' } })).to.equal(
			'Heizung bleibt auf Auto.',
		);
		expect(parseAutodocCustom({ 'autodoc.0': { text: 'Nur Instanz 0.' } })).to.equal('Nur Instanz 0.');
	});

	it('ignoriert disabled und fremde custom-Keys', () => {
		expect(parseAutodocCustom({ autodoc: { enabled: false, note: 'weg' } })).to.equal('');
		expect(parseAutodocCustom({ 'history.0': { enabled: true } })).to.equal('');
		expect(parseAutodocCustom(null)).to.equal('');
	});

	it('kürzt lange Texte und firstNote bevorzugt das Objekt', () => {
		const long = 'x'.repeat(MAX_AUTODOC_NOTE_CHARS + 40);
		expect(parseAutodocCustom({ autodoc: long })).to.have.length(MAX_AUTODOC_NOTE_CHARS);
		expect(firstNote('am Objekt', 'aus Tabelle')).to.equal('am Objekt');
		expect(firstNote('', 'aus Tabelle')).to.equal('aus Tabelle');
	});

	it('combineDescAndOwnerNote: Notiz wenn desc leer, sonst beide', () => {
		expect(combineDescAndOwnerNote('', 'mein neues Handy')).to.equal('mein neues Handy');
		expect(combineDescAndOwnerNote('Licht', 'nur manuell')).to.equal('Licht — nur manuell');
		expect(combineDescAndOwnerNote('gleich', 'gleich')).to.equal('gleich');
		expect(combineDescAndOwnerNote('', '')).to.equal('');
	});
});
