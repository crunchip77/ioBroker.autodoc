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
copyFile('customComponents.js', 'customComponents.js');
copyFile('customComponents.js.map', 'customComponents.js.map');
copyFile('mf-manifest.json', 'mf-manifest.json');
copyDir('static', 'static');
const assetsDest = path.join(dest, 'assets');
if (fs.existsSync(assetsDest)) {
	fs.rmSync(assetsDest, { recursive: true, force: true });
}
copyDir('assets', 'assets');

const i18nSrc = path.join(root, 'src-admin', 'src', 'i18n');
const i18nDest = path.join(dest, 'i18n');
fs.cpSync(i18nSrc, i18nDest, { recursive: true });
console.log('copied admin/custom');
