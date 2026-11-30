'use strict';

/**
 * Welche HTML-Sichten ein Generate-Lauf schreibt.
 * Gäste (Onboarding) sind opt-in; fehlt das Flag, bleibt es an (kein Rückschritt).
 *
 * @param {Record<string, unknown>|null|undefined} config Adapter-native
 * @returns {boolean} true = autodoc-onboarding.html erzeugen
 */
function isOnboardingHtmlEnabled(config) {
	return !config || config.onboardingHtmlEnabled !== false;
}

/**
 * @param {Record<string, unknown>|null|undefined} config Adapter-native
 * @returns {Array<'admin'|'user'|'onboarding'>} Profile in der Reihenfolge der Dateien
 */
function htmlProfileIds(config) {
	const ids = ['admin', 'user'];
	if (isOnboardingHtmlEnabled(config)) {
		ids.push('onboarding');
	}
	return ids;
}

/**
 * Markdown (eine Datei) folgt diesem Fokus — nicht welche HTML-Dateien existieren.
 * Gäste-Fokus fällt auf Admin, wenn Gäste-HTML aus ist.
 *
 * @param {Record<string, unknown>|null|undefined} config Adapter-native
 * @returns {'admin'|'user'|'onboarding'}
 */
function resolveMarkdownProfile(config) {
	const raw = config && typeof config.profile === 'string' ? config.profile.trim() : '';
	if (raw === 'onboarding' && !isOnboardingHtmlEnabled(config)) {
		return 'admin';
	}
	if (raw === 'user' || raw === 'onboarding' || raw === 'admin') {
		return raw;
	}
	return 'admin';
}

module.exports = {
	htmlProfileIds,
	isOnboardingHtmlEnabled,
	resolveMarkdownProfile,
};
