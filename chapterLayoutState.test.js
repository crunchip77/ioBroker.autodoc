'use strict';

const { expect } = require('chai');
const catalog = require('./lib/chapterCatalog.json');
const {
	DEFAULT_ADMIN_CHAPTER_ORDER,
	USER_HTML_CHAPTER_KEYS,
	ONBOARDING_HTML_CHAPTER_KEYS,
	EXTRA_HIDDEN_CHAPTER_IDS,
} = require('./lib/docTemplateConfig');
const { parseIdArray, mergeVisibleOrder, moveItem, moveItemTo } = require('./lib/chapterLayoutState');

describe('chapterCatalog', () => {
	it('Adapter und Katalog nutzen dieselben Ids', () => {
		expect(DEFAULT_ADMIN_CHAPTER_ORDER).to.deep.equal(catalog.admin);
		expect(USER_HTML_CHAPTER_KEYS).to.deep.equal(catalog.user);
		expect(ONBOARDING_HTML_CHAPTER_KEYS).to.deep.equal(catalog.onboarding);
		expect(EXTRA_HIDDEN_CHAPTER_IDS).to.deep.equal(catalog.extraHidden);
	});
});

describe('chapterLayoutState', () => {
	it('parseIdArray liest JSON-String und Array', () => {
		expect(parseIdArray('')).to.deep.equal([]);
		expect(parseIdArray('{"a":1}')).to.deep.equal([]);
		expect(parseIdArray('["rooms","manual"]')).to.deep.equal(['rooms', 'manual']);
		expect(parseIdArray(['system'])).to.deep.equal(['system']);
	});

	it('mergeVisibleOrder hängt fehlende Defaults an', () => {
		expect(mergeVisibleOrder(['a', 'b', 'c'], ['c', 'x'])).to.deep.equal(['c', 'a', 'b']);
	});

	it('moveItem tauscht Nachbarn', () => {
		expect(moveItem(['a', 'b', 'c'], 0, 1)).to.deep.equal(['b', 'a', 'c']);
		expect(moveItem(['a', 'b', 'c'], 0, -1)).to.deep.equal(['a', 'b', 'c']);
	});

	it('moveItemTo verschiebt per Drag-Ziel', () => {
		expect(moveItemTo(['a', 'b', 'c'], 0, 2)).to.deep.equal(['b', 'c', 'a']);
	});
});
