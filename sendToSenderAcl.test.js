'use strict';

const { expect } = require('chai');
const { normalizeMessageUser, groupsAllowObjectWrite } = require('./lib/sendToSenderAcl');

describe('sendToSenderAcl', () => {
	it('normalizeMessageUser: ohne User leer, Namen werden zu system.user.*', () => {
		expect(normalizeMessageUser(null)).to.equal('');
		expect(normalizeMessageUser({})).to.equal('');
		expect(normalizeMessageUser({ user: '' })).to.equal('');
		expect(normalizeMessageUser({ user: 'system.user.admin' })).to.equal('system.user.admin');
		expect(normalizeMessageUser({ user: '  guest ' })).to.equal('system.user.guest');
	});

	it('groupsAllowObjectWrite: kein User und admin immer erlaubt', () => {
		expect(groupsAllowObjectWrite('', [])).to.equal(true);
		expect(groupsAllowObjectWrite('system.user.admin', [])).to.equal(true);
	});

	it('groupsAllowObjectWrite: object.write in einer Gruppe des Users', () => {
		const groups = [
			{
				common: {
					members: ['system.user.fred'],
					acl: { object: { write: true } },
				},
			},
		];
		expect(groupsAllowObjectWrite('system.user.fred', groups)).to.equal(true);
		expect(groupsAllowObjectWrite('system.user.vis', groups)).to.equal(false);
	});

	it('groupsAllowObjectWrite: Mitglied ohne object.write ist verboten', () => {
		const groups = [
			{
				common: {
					members: ['system.user.vis'],
					acl: { object: { write: false }, other: { sendto: true } },
				},
			},
		];
		expect(groupsAllowObjectWrite('system.user.vis', groups)).to.equal(false);
	});
});
