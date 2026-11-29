'use strict';

const { expect } = require('chai');
const { resolveTroubleshootLines, parseStoredLines, MAX_TROUBLESHOOT_LINES } = require('./lib/troubleshootLines');

describe('troubleshootLines', () => {
	it('liest die Liste { title, note }', () => {
		expect(
			parseStoredLines([
				{ title: 'WLAN', note: 'Gast-SSID' },
				{ title: '', note: '' },
			]),
		).to.deep.equal([{ title: 'WLAN', note: 'Gast-SSID' }]);
		expect(MAX_TROUBLESHOOT_LINES).to.equal(12);
	});

	it('fällt auf die vier alten Felder zurück, solange die Liste leer ist', () => {
		expect(
			resolveTroubleshootLines(
				{
					language: 'de',
					troubleshootWifiHint: 'SSID Gast',
					troubleshootPowerHint: 'Keller',
				},
				'de',
			),
		).to.deep.equal([
			{ title: 'WLAN / Netz', note: 'SSID Gast' },
			{ title: 'Strom / Sicherungen', note: 'Keller' },
		]);
	});

	it('bevorzugt troubleshootLines vor den alten Feldern', () => {
		expect(
			resolveTroubleshootLines({
				troubleshootLines: [{ title: 'Schlüssel', note: 'Schrank' }],
				troubleshootWifiHint: 'wird ignoriert',
			}),
		).to.deep.equal([{ title: 'Schlüssel', note: 'Schrank' }]);
	});
});
