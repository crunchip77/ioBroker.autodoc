'use strict';

const { expect } = require('chai');
const { modeFromAttr, parseRows, emptyRow, sanitizeRows, MAX_NOTE_ROWS } = require('./lib/notesTableState');

describe('notesTableState', () => {
	it('modeFromAttr erkennt Notizen vs. Ausblenden nur am Feldnamen', () => {
		expect(modeFromAttr('adapterNotes')).to.deep.include({ keyField: 'adapter', hasNote: true });
		expect(modeFromAttr('roomNotes')).to.deep.include({ keyField: 'room', hasNote: true });
		expect(modeFromAttr('functionNotes')).to.deep.include({
			keyField: 'function',
			hasNote: true,
			hintKey: 'notes_hint_function',
		});
		expect(modeFromAttr('onboardingHideRooms')).to.deep.include({ keyField: 'room', hasNote: false });
		expect(modeFromAttr('userHideAdapters')).to.deep.include({ keyField: 'adapter', hasNote: false });
		expect(modeFromAttr('troubleshootLines')).to.deep.include({
			keyField: 'title',
			hasNote: true,
			maxRows: 12,
		});
	});

	it('parseRows liest native-Arrays und JSON-Strings', () => {
		const mode = modeFromAttr('adapterNotes');
		expect(parseRows('', mode)).to.deep.equal([]);
		expect(parseRows([{ adapter: 'hue', note: 'Szene' }], mode)).to.deep.equal([{ adapter: 'hue', note: 'Szene' }]);
		expect(parseRows('[{"adapter":"hue","note":"x"}]', mode)).to.deep.equal([{ adapter: 'hue', note: 'x' }]);
		expect(parseRows([{ adapter: '', note: '' }], mode)).to.deep.equal([{ adapter: '', note: '' }]);
	});

	it('emptyRow und sanitizeRows halten die native-Form', () => {
		const hide = modeFromAttr('userHideRooms');
		expect(emptyRow(modeFromAttr('functionNotes'))).to.deep.equal({ function: '', note: '' });
		expect(emptyRow(hide)).to.deep.equal({ room: '' });
		expect(sanitizeRows([{ room: 'Küche' }], hide)).to.deep.equal([{ room: 'Küche' }]);
		expect(parseRows([{ room: 'Küche' }, 1], hide)).to.deep.equal([{ room: 'Küche' }]);
		expect(MAX_NOTE_ROWS).to.equal(40);
		const quick = modeFromAttr('troubleshootLines');
		expect(emptyRow(quick)).to.deep.equal({ title: '', note: '' });
		expect(sanitizeRows([{ title: 'WLAN', note: 'Gast' }], quick)).to.deep.equal([
			{ title: 'WLAN', note: 'Gast' },
		]);
	});
});
