'use strict';

const { expect } = require('chai');
const { htmlProfileIds, isOnboardingHtmlEnabled } = require('./lib/htmlProfiles');

describe('htmlProfiles', () => {
	it('Gäste-HTML bleibt an, wenn das Flag fehlt (bestehende Instanzen)', () => {
		expect(isOnboardingHtmlEnabled(undefined)).to.equal(true);
		expect(isOnboardingHtmlEnabled({})).to.equal(true);
		expect(isOnboardingHtmlEnabled({ onboardingHtmlEnabled: true })).to.equal(true);
		expect(htmlProfileIds({})).to.deep.equal(['admin', 'user', 'onboarding']);
	});

	it('Gäste-HTML nur aus bei explizit false', () => {
		expect(isOnboardingHtmlEnabled({ onboardingHtmlEnabled: false })).to.equal(false);
		expect(htmlProfileIds({ onboardingHtmlEnabled: false })).to.deep.equal(['admin', 'user']);
	});

	it('Markdown-Fokus fällt von Gäste auf Admin, wenn Gäste-HTML aus ist', () => {
		const { resolveMarkdownProfile } = require('./lib/htmlProfiles');
		expect(resolveMarkdownProfile({ profile: 'onboarding' })).to.equal('onboarding');
		expect(resolveMarkdownProfile({ profile: 'onboarding', onboardingHtmlEnabled: false })).to.equal('admin');
		expect(resolveMarkdownProfile({ profile: 'user' })).to.equal('user');
	});
});
