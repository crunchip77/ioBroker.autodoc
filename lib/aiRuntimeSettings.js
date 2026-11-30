'use strict';

/**
 * Woher AutoDoc den LLM-Zugang nimmt.
 * Warum: KI-Aus darf **nicht** still system.ai erben (sonst startet Generate Ollama/Cloud).
 * Nur `system` = Admin → System → KI. Alte Instanz-Anbieter (Ollama in autodoc.0) zählen nicht mehr.
 */

const { AiCredentialStore, aiKeyRequired, isAiProvider, readSystemAiSettings } = require('@iobroker/ai-core');

/**
 * @param {Record<string, unknown>|null|undefined} config Adapter-native
 * @returns {boolean} true = Keys/URL aus system.ai
 */
function isSystemCredentialType(config) {
	const raw = config && typeof config.aiCredentialType === 'string' ? config.aiCredentialType : '';
	return raw.trim().toLowerCase() === 'system';
}

/**
 * Alter Instanz-Provider (vor Aus|System-KI). Nur für Warnung, nicht zum Einschalten.
 *
 * @param {Record<string, unknown>|null|undefined} config Adapter-native
 * @returns {boolean} true = in native steht noch ollama/groq/…
 */
function hasLegacyInstanceProvider(config) {
	const raw = config && typeof config.aiProvider === 'string' ? config.aiProvider.trim() : 'none';
	return Boolean(raw) && raw !== 'none';
}

/**
 * Generate darf ein Modell nur anrufen, wenn der Nutzer **System-KI** gewählt hat.
 *
 * @param {Record<string, unknown>|null|undefined} config Adapter-native
 * @returns {boolean} KI-Lauf erlaubt
 */
function isAutodocAiEnabled(config) {
	return isSystemCredentialType(config);
}

/**
 * Löst Provider, Modell und Key für einen Generate-Lauf.
 *
 * @param {ioBroker.Adapter} adapter laufende Instanz (liest system.ai / Credentials)
 * @param {object} config this.config
 * @returns {Promise<object|null>} Runtime oder null = KI überspringen
 */
async function resolveAiRuntime(adapter, config) {
	if (!isSystemCredentialType(config)) {
		if (hasLegacyInstanceProvider(config)) {
			adapter.log.warn(
				'AI: instance provider settings are ignored — choose System-KI and configure Admin → System → AI. Skipping KI.',
			);
		}
		return null;
	}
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
	const leftoverModel = String((config && config.aiModel) || '').trim();
	const model = String(settings.defaultModel || '').trim();
	if (leftoverModel) {
		adapter.log.warn('AI: instance aiModel is ignored — using the model from Admin → System → AI.');
	}
	if (!model) {
		adapter.log.warn('AI: Admin → System → AI has no model — skipping KI.');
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

module.exports = {
	hasLegacyInstanceProvider,
	isAutodocAiEnabled,
	isSystemCredentialType,
	resolveAiRuntime,
};
