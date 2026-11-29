'use strict';

const { expect } = require('chai');
const { buildSendToHelpReply, SENDTO_HELP_COMMANDS } = require('./lib/sendToHelp');

describe('sendToHelp', () => {
	it('liefert help-Text und commands mit write-Flags', () => {
		const reply = buildSendToHelpReply();
		expect(reply.help).to.include('generateNow');
		expect(reply.help).to.include('getContextPack');
		expect(reply.commands).to.deep.equal(SENDTO_HELP_COMMANDS);
		const generate = reply.commands.find(c => c.command === 'generateNow');
		const status = reply.commands.find(c => c.command === 'getStatus');
		expect(generate && generate.write).to.equal(true);
		expect(status && status.write).to.equal(false);
	});
});
