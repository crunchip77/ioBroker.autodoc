'use strict';

const { expect } = require('chai');
const {
	extractJsonObject,
	filterSuggestions,
	buildSuggestPrompt,
	hasAnySuggestion,
} = require('./lib/houseNoteSuggestions');

describe('houseNoteSuggestions', () => {
	it('liest JSON aus einem Markdown-Zaun', () => {
		const json = extractJsonObject('```json\n{"rooms":[{"name":"Küche","note":"Herd"}]}\n```');
		expect(json && json.rooms[0].name).to.equal('Küche');
	});

	it('lässt vorhandene Notizen weg', () => {
		const filtered = filterSuggestions(
			{
				rooms: [
					{ name: 'Küche', note: 'Herd' },
					{ name: 'Flur', note: 'Licht' },
				],
			},
			{ roomNotes: [{ room: 'Küche', note: 'schon da' }] },
		);
		expect(filtered.rooms.map(r => r.name)).to.deep.equal(['Flur']);
		expect(hasAnySuggestion(filtered)).to.equal(true);
	});

	it('baut einen Prompt mit Raumnamen', () => {
		const prompt = buildSuggestPrompt(
			{ rooms: { list: [{ name: 'Wohnzimmer', deviceCount: 2, highlights: [{ name: 'HK', value: 21 }] }] } },
			{ adapters: ['hue'], functions: ['light'] },
			'de',
		);
		expect(prompt).to.include('Wohnzimmer');
		expect(prompt).to.include('German');
		expect(prompt).to.include('hue');
	});
});
