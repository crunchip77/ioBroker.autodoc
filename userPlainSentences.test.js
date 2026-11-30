'use strict';

const { expect } = require('chai');
const { summarizeRoom, formatRoomPlain } = require('./lib/userPlainSentences');

function t(key, ...args) {
	if (key === 'userRoomPlainEmpty') {
		return `empty:${args[0]}`;
	}
	if (key === 'userRoomPlainCount') {
		return `count:${args[0]}:${args[1]}`;
	}
	if (key === 'userRoomPlainKinds') {
		return `kinds:${args[0]}`;
	}
	if (key === 'userRoomPlainLive') {
		return `live:${args[0]}`;
	}
	if (key === 'userLiveOn') {
		return 'an';
	}
	if (key === 'userLiveOff') {
		return 'aus';
	}
	return key;
}

describe('userPlainSentences', () => {
	it('leerer Raum ohne Geräte', () => {
		expect(formatRoomPlain({ name: 'Flur', devices: [] }, t)).to.equal('empty:Flur');
	});

	it('zählt Kategorien und Live-Werte', () => {
		const sum = summarizeRoom({
			name: 'Wohnzimmer',
			deviceCount: 3,
			devices: [
				{ deviceName: 'Licht', category: 'light', currentValue: true },
				{ deviceName: 'HK', category: 'thermostat', currentValue: 21.5 },
				{ deviceName: 'Rollo', category: 'blind' },
			],
		});
		expect(sum.kindKeys).to.include('userKindLight');
		expect(sum.liveRaw).to.have.length(2);
		const line = formatRoomPlain(
			{
				name: 'Wohnzimmer',
				deviceCount: 3,
				devices: [
					{ deviceName: 'Licht', category: 'light', currentValue: true },
					{ deviceName: 'HK', category: 'thermostat', currentValue: 21.5 },
				],
			},
			t,
		);
		expect(line).to.include('count:Wohnzimmer:3');
		expect(line).to.include('Licht an');
		expect(line).to.include('HK 21.5');
	});
});
