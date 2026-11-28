'use strict';

const { expect } = require('chai');
const { detectPrimaryType, enrichDeviceMapWithDetector } = require('./lib/deviceTypeDetect');

describe('deviceTypeDetect', () => {
	it('skips ChannelDetector when Device Manager already set a type role', async () => {
		const deviceMap = {
			'alias.0.licht.wz': {
				deviceId: 'alias.0.licht.wz',
				deviceName: 'WZ TV Strahler',
				role: 'rgb',
			},
		};
		let views = 0;
		const adapter = {
			getForeignObjectAsync: async () => {
				views++;
				return null;
			},
			getObjectViewAsync: async () => {
				views++;
				return { rows: [] };
			},
			log: { debug() {} },
		};
		const stats = await enrichDeviceMapWithDetector(adapter, deviceMap);
		expect(stats.typed).to.equal(1);
		expect(stats.scanned).to.equal(0);
		expect(views).to.equal(0);
		expect(deviceMap['alias.0.licht.wz'].detectedType).to.equal('rgb');
	});

	it('detects a socket from a switch state (type-detector)', () => {
		const objects = {
			'sonoff.0.Luefter': {
				_id: 'sonoff.0.Luefter',
				type: 'channel',
				common: { name: 'Luefter' },
			},
			'sonoff.0.Luefter.POWER': {
				_id: 'sonoff.0.Luefter.POWER',
				type: 'state',
				common: {
					name: 'POWER',
					role: 'switch',
					type: 'boolean',
					read: true,
					write: true,
				},
			},
		};
		const kind = detectPrimaryType(objects, 'sonoff.0.Luefter');
		expect(kind).to.equal('socket');
	});
});
