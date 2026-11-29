'use strict';

const { expect } = require('chai');
const {
	hasLegacyInstanceProvider,
	isAutodocAiEnabled,
	isSystemCredentialType,
} = require('./lib/aiRuntimeSettings');

describe('aiRuntimeSettings', () => {
	it('KI bleibt aus, solange nicht System-KI gewählt ist', () => {
		expect(isAutodocAiEnabled({})).to.equal(false);
		expect(isAutodocAiEnabled({ aiCredentialType: 'none' })).to.equal(false);
		expect(isAutodocAiEnabled({ aiCredentialType: 'manual', aiProvider: 'ollama' })).to.equal(false);
		expect(isSystemCredentialType({ aiProvider: 'ollama' })).to.equal(false);
	});

	it('alter Instanz-Provider schaltet KI nicht an', () => {
		expect(hasLegacyInstanceProvider({ aiProvider: 'ollama' })).to.equal(true);
		expect(isAutodocAiEnabled({ aiProvider: 'ollama' })).to.equal(false);
		expect(isAutodocAiEnabled({ aiProvider: 'groq', aiCredentialType: 'manual' })).to.equal(false);
	});

	it('nur system-Modus schaltet KI an', () => {
		expect(isAutodocAiEnabled({ aiCredentialType: 'system', aiProvider: 'none' })).to.equal(true);
		expect(isSystemCredentialType({ aiCredentialType: 'system' })).to.equal(true);
	});
});
