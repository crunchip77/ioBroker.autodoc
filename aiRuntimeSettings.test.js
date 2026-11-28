'use strict';

const { expect } = require('chai');
const {
	isAutodocAiEnabled,
	isManualAiEnabled,
	isSystemCredentialType,
	manualProviderId,
} = require('./lib/aiRuntimeSettings');

describe('aiRuntimeSettings', () => {
	it('KI bleibt aus, wenn nichts gewählt ist — auch ohne explizites none', () => {
		expect(isAutodocAiEnabled({})).to.equal(false);
		expect(isAutodocAiEnabled({ aiProvider: 'none', aiCredentialType: 'manual' })).to.equal(false);
		expect(isManualAiEnabled({ aiProvider: 'none' })).to.equal(false);
	});

	it('eigener Provider schaltet KI an, system.ai nicht still', () => {
		expect(isAutodocAiEnabled({ aiProvider: 'ollama' })).to.equal(true);
		expect(isSystemCredentialType({ aiProvider: 'ollama' })).to.equal(false);
		expect(manualProviderId({ aiProvider: 'groq' })).to.equal('groq');
	});

	it('system-Modus schaltet KI an, auch wenn aiProvider none bleibt', () => {
		expect(isAutodocAiEnabled({ aiCredentialType: 'system', aiProvider: 'none' })).to.equal(true);
		expect(isSystemCredentialType({ aiCredentialType: 'system' })).to.equal(true);
	});
});
