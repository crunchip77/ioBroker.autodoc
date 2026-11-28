'use strict';

const { expect } = require('chai');
const {
	parseContextPackJson,
	normalizeRoomQuery,
	findRoomBrief,
	buildExportMeta,
} = require('./lib/sendToReadApi');

describe('sendToReadApi', () => {
	it('parseContextPackJson unterscheidet leer, kaputt und Objekt', () => {
		const empty = parseContextPackJson('');
		expect(empty.ok).to.equal(false);
		if (!empty.ok) {
			expect(empty.error).to.equal('not_generated');
		}
		const broken = parseContextPackJson('[');
		expect(broken.ok).to.equal(false);
		if (!broken.ok) {
			expect(broken.error).to.equal('invalid');
		}
		const arr = parseContextPackJson('[]');
		expect(arr.ok).to.equal(false);
		if (!arr.ok) {
			expect(arr.error).to.equal('invalid');
		}
		const ok = parseContextPackJson('{"packVersion":1}');
		expect(ok.ok).to.equal(true);
		if (ok.ok) {
			expect(ok.pack.packVersion).to.equal(1);
		}
	});

	it('normalizeRoomQuery liest String und { room }', () => {
		expect(normalizeRoomQuery(null)).to.equal('');
		expect(normalizeRoomQuery('  Wohnzimmer ')).to.equal('Wohnzimmer');
		expect(normalizeRoomQuery({ room: 'Buero' })).to.equal('Buero');
		expect(normalizeRoomQuery({ id: 'enum.rooms.kueche' })).to.equal('enum.rooms.kueche');
	});

	it('findRoomBrief filtert nach Name und hängt Highlights an', () => {
		const pack = {
			rooms: {
				truncated: false,
				list: [
					{ id: 'enum.rooms.wohnzimmer', name: 'Wohnzimmer', deviceCount: 16 },
					{ id: 'enum.rooms.kueche', name: 'Kueche', deviceCount: 8 },
				],
			},
			guest: {
				rooms: [{ name: 'Wohnzimmer', highlights: [{ name: 'Lampe', value: 'an' }] }],
			},
		};
		const all = findRoomBrief(pack, '');
		expect(all.items).to.have.length(2);
		const one = findRoomBrief(pack, { room: 'wohn' });
		expect(one.items).to.have.length(1);
		expect(one.items[0].highlights[0].name).to.equal('Lampe');
		expect(findRoomBrief(pack, 'xyz').items).to.have.length(0);
	});

	it('buildExportMeta liest Hashes und setzt hasContextPack', () => {
		const meta = buildExportMeta({
			lastGeneration: '2026-11-28T18:00:00.000Z',
			templateVersion: '2026.11.28.1',
			htmlUrlAdmin: 'http://x/files/a.html',
			exportHashesJson: '{"autodoc-context.json":"abc","autodoc-latest.json":"def"}',
		});
		expect(meta.result).to.equal('ok');
		expect(meta.hasContextPack).to.equal(true);
		expect(meta.hashes['autodoc-context.json']).to.equal('abc');
	});
});
