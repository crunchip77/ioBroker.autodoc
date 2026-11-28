import type React from 'react';
import { ThemeProvider, StyledEngineProvider } from '@mui/material/styles';
import { Box } from '@mui/material';
import {
	GenericApp,
	I18n,
	Loader,
	type GenericAppProps,
	type GenericAppState,
	type IobTheme,
} from '@iobroker/gui-components';

import { type ConfigGenericProps } from '@iobroker/json-config';
import ChapterLayout from './ChapterLayout';
import enLocal from './i18n/en.json';
import deLocal from './i18n/de.json';

const styles: Record<string, unknown> = {
	app: (theme: IobTheme): React.CSSProperties => ({
		backgroundColor: theme.palette.background.default,
		color: theme.palette.text.primary,
		height: '100%',
	}),
	item: {
		padding: 24,
		maxWidth: 640,
	},
};

interface AppState extends GenericAppState {
	data: Record<string, string>;
	originalData: Record<string, string>;
}

export default class App extends GenericApp<GenericAppProps, AppState> {
	constructor(props: GenericAppProps) {
		super(props, { ...props });
		this.state = {
			...this.state,
			data: { adminChapterOrderJson: '[]', adminHiddenChaptersJson: '[]' },
			originalData: { adminChapterOrderJson: '[]', adminHiddenChaptersJson: '[]' },
			theme: this.createTheme(),
		};
		I18n.setTranslations({ en: enLocal, de: deLocal });
		I18n.setLanguage((navigator.language || 'en').substring(0, 2).toLowerCase() as 'en');
	}

	render(): React.JSX.Element {
		if (!this.state.loaded) {
			return (
				<StyledEngineProvider injectFirst>
					<ThemeProvider theme={this.state.theme}>
						<Loader themeType={this.state.themeType} />
					</ThemeProvider>
				</StyledEngineProvider>
			);
		}

		return (
			<StyledEngineProvider injectFirst>
				<ThemeProvider theme={this.state.theme}>
					<Box sx={styles.app as object}>
						<div style={styles.item as React.CSSProperties}>
							<ChapterLayout
								oContext={
									{
										adapterName: 'autodoc',
										socket: this.socket,
										instance: 0,
										themeType: this.state.theme.palette.mode,
										isFloatComma: true,
										dateFormat: '',
										forceUpdate: (): void => {},
										systemConfig: {} as ioBroker.SystemConfigCommon,
										theme: this.state.theme,
										_themeName: this.state.themeName,
										onCommandRunning: (_commandRunning: boolean): void => {},
										t: (key: string) => I18n.t(key),
									} as unknown as ConfigGenericProps['oContext']
								}
								alive
								changed={JSON.stringify(this.state.originalData) !== JSON.stringify(this.state.data)}
								themeName={this.state.theme.palette.mode}
								common={{} as ioBroker.InstanceCommon}
								attr="adminChapterOrderJson"
								data={this.state.data}
								originalData={this.state.originalData}
								onError={() => {}}
								schema={
									{
										url: '',
										i18n: true,
										name: 'AutodocSet/Components/ChapterLayout',
										type: 'custom',
										profile: 'admin',
										hiddenAttr: 'adminHiddenChaptersJson',
									} as ConfigGenericProps['schema']
								}
								onChange={data => this.setState({ data: data as Record<string, string> })}
							/>
						</div>
					</Box>
				</ThemeProvider>
			</StyledEngineProvider>
		);
	}
}
