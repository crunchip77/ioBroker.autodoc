'use strict';

const { expect } = require('chai');
const { buildGenerationStatus } = require('./lib/generationStatus');

describe('generationStatus', () => {
	it('leere States → Not yet generated', () => {
		expect(buildGenerationStatus({})).to.deep.equal({
			text: 'Not yet generated',
			lastGeneration: '',
			nextGeneration: '',
			lastTrigger: '',
			running: false,
		});
	});

	it('baut Anzeige-Text und running-Flag', () => {
		const st = buildGenerationStatus({
			lastGeneration: '2026-11-28T19:00:00.000Z',
			lastTrigger: 'startup',
			nextGeneration: '2026-11-29T19:00:00.000Z',
			running: true,
		});
		expect(st.running).to.equal(true);
		expect(st.text).to.include('startup');
		expect(st.text).to.include('Next:');
	});
});
