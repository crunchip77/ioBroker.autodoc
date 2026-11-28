'use strict';

const { expect } = require('chai');
const { parseCustomDocSections, MAX_CUSTOM_SECTIONS } = require('./lib/docTemplateConfig');
const { parseRows, stringifyRows, parseRowsForExport, emptyRow } = require('./lib/customDocSectionsState');

describe('customDocSectionsState', () => {
	it('parseRows liest JSON und lässt Entwürfe zu', () => {
		expect(parseRows('')).to.deep.equal([]);
		expect(parseRows('[{ "title": "A", "body": "x" }]')).to.deep.equal([{ title: 'A', body: 'x', profiles: [] }]);
		expect(parseRows([{ title: 'Draft', body: '' }])).to.deep.equal([{ title: 'Draft', body: '', profiles: [] }]);
	});

	it('stringifyRows lässt leere profiles weg (alle HTML-Profile)', () => {
		expect(stringifyRows([{ title: 'A', body: 'b', profiles: [] }])).to.equal('[{"title":"A","body":"b"}]');
		expect(stringifyRows([{ title: 'A', body: 'b', profiles: ['onboarding'] }])).to.equal(
			'[{"title":"A","body":"b","profiles":["onboarding"]}]',
		);
	});

	it('parseRowsForExport überspringt leere Titel/Body', () => {
		const exported = parseRowsForExport([{ title: 'A', body: 'Hallo' }, { title: '', body: 'x' }]);
		expect(exported).to.have.length(1);
		expect(exported[0].title).to.equal('A');
		expect(exported[0].bodyMarkdown).to.equal('Hallo');
		expect(exported[0].anchorId).to.equal('custom-doc-0');
	});

	it('parseCustomDocSections bleibt kompatibel', () => {
		expect(parseCustomDocSections({ customDocSectionsJson: 'not json' })).to.deep.equal([]);
		expect(parseCustomDocSections({ customDocSectionsJson: '[]' })).to.deep.equal([]);
		const rows = parseCustomDocSections({
			customDocSectionsJson: JSON.stringify([{ title: 'T', body: 'B', profiles: ['user'] }]),
		});
		expect(rows[0].profiles).to.deep.equal(['user']);
		expect(MAX_CUSTOM_SECTIONS).to.equal(12);
		expect(emptyRow()).to.deep.equal({ title: '', body: '', profiles: [] });
	});
});
