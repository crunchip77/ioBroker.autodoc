'use strict';

const { expect } = require('chai');
const { detectPrimaryType, enrichDeviceMapWithDetector, inferKindFromStateRoles } = require('./lib/deviceTypeDetect');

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

	it('infers blind from level.blind even when power states exist', () => {
		const kind = inferKindFromStateRoles({
			'shelly.0.dev.Shutter.Position': {
				type: 'state',
				common: { role: 'level.blind' },
			},
			'shelly.0.dev.Shutter.Power': {
				type: 'state',
				common: { role: 'value.power' },
			},
		});
		expect(kind).to.equal('blind');
	});

	it('infers socket from POWER when the subtree is too large for ChannelDetector', async () => {
		const many = [];
		for (let i = 0; i < 90; i++) {
			many.push({
				id: `sonoff.0.Steckdosenleiste.INFO.${i}`,
				value: {
					_id: `sonoff.0.Steckdosenleiste.INFO.${i}`,
					type: 'state',
					common: { role: 'info.status' },
				},
			});
		}
		many.push({
			id: 'sonoff.0.Steckdosenleiste.POWER',
			value: {
				_id: 'sonoff.0.Steckdosenleiste.POWER',
				type: 'state',
				common: { role: 'switch', type: 'boolean', read: true, write: true },
			},
		});
		const deviceMap = {
			'sonoff.0.Steckdosenleiste': {
				deviceId: 'sonoff.0.Steckdosenleiste',
				memberId: 'sonoff.0.Steckdosenleiste',
				deviceName: 'Steckdosenleiste',
				role: '',
			},
		};
		const adapter = {
			getForeignObjectAsync: async id => ({
				_id: id,
				type: 'device',
				common: { name: 'Steckdosenleiste' },
			}),
			getObjectViewAsync: async (_d, design) => ({
				rows: design === 'state' ? many : [],
			}),
			log: { debug() {} },
		};
		await enrichDeviceMapWithDetector(adapter, deviceMap);
		expect(deviceMap['sonoff.0.Steckdosenleiste'].detectedType).to.equal('socket');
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
