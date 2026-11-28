'use strict';

const { expect } = require('chai');
const { mapDetectorType, looksLikeDetectorType, pickPrimaryDetectorType } = require('./lib/deviceKind');
const { mapRole } = require('./lib/roleMapper');

describe('deviceKind', () => {
	it('maps Device Manager / type-detector names', () => {
		expect(mapDetectorType('rgb')).to.include({ category: 'light' });
		expect(mapDetectorType('blind')).to.include({ category: 'blind' });
		expect(mapDetectorType('socket')).to.include({ category: 'switch' });
		expect(mapDetectorType('')).to.equal(null);
	});

	it('picks the main job when a device has extra sensors', () => {
		expect(pickPrimaryDetectorType(['electricity', 'blind', 'button'])).to.equal('blind');
		expect(pickPrimaryDetectorType(['button', 'rgbSingle'])).to.equal('rgbSingle');
	});

	it('mapRole still prefers state roles, then detector names', () => {
		expect(mapRole('level.blind').category).to.equal('blind');
		expect(mapRole('rgb').category).to.equal('light');
		expect(mapRole('socket').category).to.equal('switch');
		expect(looksLikeDetectorType('rgb')).to.equal(true);
		expect(looksLikeDetectorType('switch.light')).to.equal(false);
	});
});
