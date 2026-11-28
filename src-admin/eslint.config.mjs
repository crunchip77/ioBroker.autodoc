import config from '@iobroker/eslint-config';

export default [
	...config,
	{
		ignores: ['.__mf__temp/', 'admin/', '**/*.test.js', 'build/'],
	},
	{
		rules: {
			'jsdoc/require-jsdoc': 'off',
			'jsdoc/require-param-description': 'off',
			'jsdoc/require-returns-description': 'off',
			'jsdoc/require-returns-check': 'off',
		},
	},
];
