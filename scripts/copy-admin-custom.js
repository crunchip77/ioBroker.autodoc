'use strict';

/**
 * Kopiert das Vite-Build nach admin/custom (Admin lädt url custom/customComponents.js).
 */
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const build = path.join(root, 'src-admin', 'build');
const dest = path.join(root, 'admin', 'custom');

function copyFile(fromRel, toRel) {
	const from = path.join(build, fromRel);
	if (!fs.existsSync(from)) {
		return;
	}
	const to = path.join(dest, toRel);
	fs.mkdirSync(path.dirname(to), { recursive: true });
	fs.copyFileSync(from, to);
}

function copyDir(fromRel, toRel) {
	const from = path.join(build, fromRel);
	if (!fs.existsSync(from)) {
		return;
	}
	const to = path.join(dest, toRel);
	fs.cpSync(from, to, { recursive: true });
}

fs.mkdirSync(dest, { recursive: true });
copyFile('customComponents.20.js', 'customComponents.20.js');
copyFile('customComponents.20.js.map', 'customComponents.20.js.map');
for (const stale of [
	'customComponents.js',
	'customComponents.js.map',
	'customComponents.8.js',
	'customComponents.8.js.map',
	'customComponents.9.js',
	'customComponents.9.js.map',
	'customComponents.10.js',
	'customComponents.10.js.map',
	'customComponents.11.js',
	'customComponents.11.js.map',
	'customComponents.12.js',
	'customComponents.12.js.map',
	'customComponents.13.js',
	'customComponents.13.js.map',
	'customComponents.14.js',
	'customComponents.14.js.map',
	'customComponents.15.js',
	'customComponents.15.js.map',
	'customComponents.16.js',
	'customComponents.16.js.map',
	'customComponents.17.js',
	'customComponents.17.js.map',
	'customComponents.18.js',
	'customComponents.18.js.map',
	'customComponents.19.js',
	'customComponents.19.js.map',
]) {
	const p = path.join(dest, stale);
	if (fs.existsSync(p)) {
		fs.rmSync(p);
	}
}
copyFile('mf-manifest.json', 'mf-manifest.json');
copyDir('static', 'static');
const assetsDest = path.join(dest, 'assets');
if (fs.existsSync(assetsDest)) {
	fs.rmSync(assetsDest, { recursive: true, force: true });
}
copyDir('assets', 'assets');

function indentOf(text) {
	const m = text.match(/\n([ \t]+)"/);
	return m ? m[1] : '\t';
}

/**
 * Fehlende Keys aus dem Englischen übernehmen, vorhandene Übersetzungen nicht anfassen.
 * Warum: der Checker (W5604) vergleicht jede Sprache mit en.json — Lücken zählen als Fehler.
 * Andere Sprachen dürfen laut CONTRIBUTING vorerst englischen Text zeigen (W5606 ist dann erwartet).
 *
 * @param {Record<string, string>} target
 * @param {Record<string, string>} english
 */
function fillMissingFromEn(target, english) {
	let added = 0;
	for (const key of Object.keys(english)) {
		if (!(key in target)) {
			target[key] = english[key];
			added += 1;
		}
	}
	return added;
}

function writeJson(filePath, obj, raw) {
	fs.writeFileSync(filePath, `${JSON.stringify(obj, null, indentOf(raw))}\n`);
}

const i18nSrc = path.join(root, 'src-admin', 'src', 'i18n');
const srcEn = JSON.parse(fs.readFileSync(path.join(i18nSrc, 'en.json'), 'utf8'));
for (const file of fs.readdirSync(i18nSrc).filter(f => f.endsWith('.json') && f !== 'en.json')) {
	const p = path.join(i18nSrc, file);
	const raw = fs.readFileSync(p, 'utf8');
	const loc = JSON.parse(raw);
	fillMissingFromEn(loc, srcEn);
	writeJson(p, loc, raw);
}

const i18nDest = path.join(dest, 'i18n');
fs.cpSync(i18nSrc, i18nDest, { recursive: true });

/**
 * Widget-Keys auch nach admin/i18n, damit jsonConfig/oContext.t dieselben Texte hat.
 * Vorhandene jsonConfig-Keys (englische Sätze) bleiben; gleiche Key-Namen werden vom Widget überschrieben.
 */
const adminI18n = path.join(root, 'admin', 'i18n');
const adminEnRaw = fs.readFileSync(path.join(adminI18n, 'en.json'), 'utf8');
const adminEn = JSON.parse(adminEnRaw);
for (const file of fs.readdirSync(i18nSrc)) {
	if (!file.endsWith('.json')) {
		continue;
	}
	const dstPath = path.join(adminI18n, file);
	if (!fs.existsSync(dstPath)) {
		continue;
	}
	const src = JSON.parse(fs.readFileSync(path.join(i18nSrc, file), 'utf8'));
	const raw = fs.readFileSync(dstPath, 'utf8');
	const dst = JSON.parse(raw);
	Object.assign(dst, src);
	if (file !== 'en.json') {
		fillMissingFromEn(dst, adminEn);
	}
	writeJson(dstPath, dst, raw);
}

console.log('copied admin/custom');
