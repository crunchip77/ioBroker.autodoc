'use strict';

const { expect } = require('chai');
const {
	i18nName,
	namesFromEnumRows,
	adapterNamesFromInstanceRows,
	pickNamesFromViews,
} = require('./lib/notesPickNames');

describe('notesPickNames', () => {
	it('i18nName nimmt die Dokumentationssprache, sonst en', () => {
		expect(i18nName('Wohnzimmer', 'de')).to.equal('Wohnzimmer');
		expect(i18nName({ de: 'Küche', en: 'Kitchen' }, 'de')).to.equal('Küche');
		expect(i18nName({ en: 'Kitchen' }, 'fr')).to.equal('Kitchen');
		expect(i18nName(null, 'de')).to.equal('');
	});

	it('namesFromEnumRows nutzt common.name und lässt den Ordner weg', () => {
		const rows = [
			{ id: 'enum.rooms', value: { _id: 'enum.rooms', common: { name: 'Rooms' } } },
			{ id: 'enum.rooms.living', value: { common: { name: { de: 'Wohnzimmer', en: 'Living' } } } },
			{ id: 'enum.rooms.kitchen', value: { common: { name: 'Küche' } } },
		];
		expect(namesFromEnumRows(rows, 'de', 'enum.rooms')).to.deep.equal(['Küche', 'Wohnzimmer']);
	});

	it('adapterNamesFromInstanceRows sind eindeutig (kein hue.0)', () => {
		const rows = [
			{ id: 'system.adapter.hue.0', value: { common: { name: 'hue' } } },
			{ id: 'system.adapter.hue.1', value: { common: { name: 'hue' } } },
			{ id: 'system.adapter.telegram.0', value: { common: { name: 'telegram' } } },
		];
		expect(adapterNamesFromInstanceRows(rows)).to.deep.equal(['hue', 'telegram']);
	});

	it('liest Admin-Socket-Map (id→Objekt) wie getObjectViewSystem', () => {
		const map = {
			'system.adapter.shelly.0': { common: { name: 'shelly' } },
			'system.adapter.javascript.0': { common: { name: 'javascript' } },
		};
		expect(adapterNamesFromInstanceRows(map)).to.deep.equal(['javascript', 'shelly']);
	});

	it('liest getAdapterInstances-Array (Objekt selbst, ohne value-Hülle)', () => {
		expect(
			adapterNamesFromInstanceRows([{ _id: 'system.adapter.shelly.0', common: { name: 'shelly' } }]),
		).to.deep.equal(['shelly']);
	});

	it('pickNamesFromViews fasst Couch-Views zusammen', () => {
		const names = pickNamesFromViews(
			{
				rooms: {
					rows: [{ id: 'enum.rooms.living', value: { common: { name: 'Wohnzimmer' } } }],
				},
				functions: {
					rows: [{ id: 'enum.functions.light', value: { common: { name: 'Licht' } } }],
				},
				instances: {
					rows: [{ id: 'system.adapter.hue.0', value: { common: { name: 'hue' } } }],
				},
			},
			'de',
		);
		expect(names).to.deep.equal({
			rooms: ['Wohnzimmer'],
			functions: ['Licht'],
			adapters: ['hue'],
		});
	});
});
