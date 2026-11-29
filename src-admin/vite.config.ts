import react from '@vitejs/plugin-react';
import commonjs from 'vite-plugin-commonjs';
import { federation } from '@module-federation/vite';
import { moduleFederationShared } from '@iobroker/gui-components/modulefederation.admin.config';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const srcAdminDir = path.dirname(fileURLToPath(import.meta.url));

const config = {
	plugins: [
		federation({
			manifest: true,
			name: 'AutodocSet12',
			filename: 'customComponents.12.js',
			exposes: {
				'./Components': './src/Components.tsx',
			},
			remotes: {},
			shared: moduleFederationShared(JSON.parse(readFileSync('./package.json').toString())),
		}),
		react(),
		commonjs(),
	],
	resolve: {
		tsconfigPaths: true,
		alias: {
			'@lib': path.resolve(srcAdminDir, '../lib'),
		},
	},
	server: {
		port: 3000,
		fs: {
			allow: ['..'],
		},
	},
	base: './',
	build: {
		target: 'chrome89',
		outDir: './build',
	},
};

export default config;
