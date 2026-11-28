'use strict';

/**
 * Woher AutoDoc den LLM-Zugang nimmt.
 * Warum getrennt: KI-aus darf **nicht** still system.ai erben (sonst startet Generate Ollama/Cloud).
 * `system` = Admin → System → KI. `manual` = AutoDoc-eigene Anbieter (Ollama/Groq/…).
 */

const { AiCredentialStore, aiKeyRequired, isAiProvider, readSystemAiSettings } = require('@iobroker/ai-core');

/**
 * @param {Record<string, unknown>|null|undefined} config Adapter-native
 * @returns {boolean} true = Keys/URL aus system.ai
 */
function isSystemCredentialType(config) {
	const raw = config && typeof config.aiCredentialType === 'string' ? config.aiCredentialType : 'manual';
	return raw.trim().toLowerCase() === 'system';
}

/**
 * @param {Record<string, unknown>|null|undefined} config Adapter-native
 * @returns {string} none | ollama | …
 */
function manualProviderId(config) {
	const raw = config && typeof config.aiProvider === 'string' ? config.aiProvider.trim() : 'none';
	return raw || 'none';
}

/**
 * @param {Record<string, unknown>|null|undefined} config Adapter-native
 * @returns {boolean} eigener Provider ist an
 */
function isManualAiEnabled(config) {
	return manualProviderId(config) !== 'none';
}

/**
 * Generate darf ein Modell nur anrufen, wenn der Nutzer AutoDoc-KI **explizit** anmacht.
 *
 * @param {Record<string, unknown>|null|undefined} config Adapter-native
 * @returns {boolean} KI-Lauf erlaubt
 */
function isAutodocAiEnabled(config) {
	return isSystemCredentialType(config) || isManualAiEnabled(config);
}

/**
 * Löst Provider, Modell und Key für einen Generate-Lauf.
 *
 * @param {ioBroker.Adapter} adapter laufende Instanz (liest system.ai / Credentials)
 * @param {object} config this.config
 * @returns {Promise<object|null>} Runtime oder null = KI überspringen
 */
async function resolveAiRuntime(adapter, config) {
	if (isSystemCredentialType(config)) {
		const settings = await readSystemAiSettings(adapter);
		const stackProvider = settings.defaultProvider;
		if (!stackProvider || !isAiProvider(stackProvider)) {
			adapter.log.warn('AI: credential type is system, but Admin → System → AI has no provider — skipping KI.');
			return null;
		}
		const store = new AiCredentialStore(adapter);
		const credId = settings.credentialIds[stackProvider] || '';
		const apiKey = credId ? await store.getKey(credId) : '';
		const baseUrl = stackProvider === 'custom' ? settings.customBaseUrl || '' : '';
		if (aiKeyRequired({ provider: stackProvider, baseUrl }) && !apiKey) {
			adapter.log.warn(
				'AI: system.ai has no usable API key (missing credential, not type ai, or js-controller older than 7.2) — skipping KI.',
			);
			return null;
		}
		if (stackProvider === 'custom' && !baseUrl) {
			adapter.log.warn('AI: system.ai custom provider has no base URL — skipping KI.');
			return null;
		}
		const model = String((config && config.aiModel) || settings.defaultModel || '').trim();
		if (!model) {
			adapter.log.warn('AI: system.ai has no model (instance model also empty) — skipping KI.');
			return null;
		}
		return {
			mode: 'system',
			label: `system.ai:${stackProvider}`,
			stackProvider,
			model,
			apiKey,
			baseUrl,
			allowSelfSignedCerts: settings.allowSelfSignedCerts === true,
			reasoningEffort: settings.reasoningEffort || '',
		};
	}
	if (!isManualAiEnabled(config)) {
		return null;
	}
	const autodocProvider = manualProviderId(config);
	return {
		mode: 'manual',
		label: autodocProvider,
		autodocProvider,
		model: String((config && config.aiModel) || '').trim(),
	};
}

module.exports = {
	isAutodocAiEnabled,
	isManualAiEnabled,
	isSystemCredentialType,
	manualProviderId,
	resolveAiRuntime,
};
