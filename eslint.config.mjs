// ioBroker eslint template configuration file for js and ts files
// Please note that esm or react based modules need additional modules loaded.
import config from '@iobroker/eslint-config';

export default [
	...config,
	{
		// specify files to exclude from linting here
		ignores: [
			'.dev-server/',
			'.vscode/',
			'*.test.js',
			'test/**/*.js',
			'*.config.mjs',
			'build',
			'dist',
			'admin/words.js',
			'admin/admin.d.ts',
			'admin/blockly.js',
			'**/adapter-config.d.ts',
			'widgets/**/*.js',
			'iobroker-data/',
			'install/',
			'controller.js',
			'install.js',
			'uninstall.js',
			'src-admin/',
			'admin/custom/',
			'.__mf__temp/',
		],
	},
	{
		// you may disable some 'jsdoc' warnings - but using jsdoc is highly recommended
		// as this improves maintainability. jsdoc warnings will not block build process.
		rules: {
			// 'jsdoc/require-jsdoc': 'off',
			// 'jsdoc/require-param': 'off',
			// 'jsdoc/require-param-description': 'off',
			// 'jsdoc/require-returns-description': 'off',
			// 'jsdoc/require-returns-check': 'off',
		},
	},
	// Very large files: param/return *descriptions* would be hundreds of one-liners; types stay in JSDoc.
	// Smaller modules keep full descriptions. Prefer expanding docs here over blanket lib/ relax.
	{
		files: ['lib/aiEnhancer.js', 'lib/htmlRenderer.js', 'lib/markdownRenderer.js'],
		rules: {
			'jsdoc/require-param-description': 'off',
			'jsdoc/require-returns-description': 'off',
		},
	},
];
