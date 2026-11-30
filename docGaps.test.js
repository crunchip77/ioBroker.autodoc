'use strict';

const { expect } = require('chai');
const { buildDocGaps, hasDocGaps, docGapsLines, adapterRuntimeKind } = require('./lib/docGaps');

describe('docGaps', () => {
	it('listet leere Räume und Notizen ohne Treffer', () => {
		const gaps = buildDocGaps({
			rooms: {
				rooms: [
					{ name: 'Wohnzimmer', deviceCount: 3 },
					{ name: 'Abstellkammer', deviceCount: 0 },
				],
				functions: [{ name: 'Licht' }],
			},
			adapters: { adapters: [{ name: 'hue' }] },
			manualContext: {
				rooms: { Wohnzimmer: 'ok', Keller: 'fehlt' },
				functions: { Heizung: 'notiz' },
				adapters: { hue: 'ok', phantom: 'weg' },
			},
		});
		expect(gaps.emptyRooms).to.deep.equal(['Abstellkammer']);
		expect(gaps.unmatchedRoomNotes).to.deep.equal(['Keller']);
		expect(gaps.unmatchedFunctionNotes).to.deep.equal(['Heizung']);
		expect(gaps.unmatchedAdapterNotes).to.deep.equal(['phantom']);
		expect(hasDocGaps(gaps)).to.equal(true);
		const lines = docGapsLines(gaps, (key, names) => `${key}:${names}`);
		expect(lines.join(' ')).to.include('Abstellkammer');
		expect(lines.join(' ')).to.include('Keller');
	});

	it('adapterRuntimeKind nur bei klarem alive/connected', () => {
		expect(adapterRuntimeKind({ instances: [{ enabled: true, alive: false }] })).to.equal('down');
		expect(
			adapterRuntimeKind({
				instances: [{ enabled: true, alive: true, connected: false }],
			}),
		).to.equal('disconnected');
		expect(adapterRuntimeKind({ instances: [{ enabled: true, alive: null }] })).to.equal(null);
		expect(adapterRuntimeKind({ instances: [{ enabled: false, alive: false }] })).to.equal(null);
	});
});
