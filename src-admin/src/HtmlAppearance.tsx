import type React from 'react';
import { FormControl, InputLabel, MenuItem, Select, Stack, Typography } from '@mui/material';
import { ConfigGeneric, type ConfigGenericProps, type ConfigGenericState } from '@iobroker/json-config';

import NativeTextField from './NativeTextField';
import { asText } from './widgetForm';
import { widgetPanelSx } from './widgetChrome';
import { widgetT } from './widgetI18n';

/**
 * jsonConfig-Custom: HTML-Farbschema, Theme, Logo.
 */
export default class HtmlAppearance extends ConfigGeneric<ConfigGenericProps, ConfigGenericState> {
	t(key: string): string {
		return widgetT(this.props.oContext, key);
	}

	sel(
		attr: string,
		labelKey: string,
		disabled: boolean,
		options: { value: string; labelKey: string }[],
		fallback: string,
	): React.JSX.Element {
		const raw = ConfigGeneric.getValue(this.props.data, attr);
		const value = typeof raw === 'string' && raw ? raw : fallback;
		return (
			<FormControl
				size="small"
				sx={{ flex: '1 1 220px' }}
			>
				<InputLabel>{this.t(labelKey)}</InputLabel>
				<Select
					label={this.t(labelKey)}
					disabled={disabled}
					value={value}
					onChange={event => {
						void this.onChange(attr, event.target.value);
					}}
				>
					{options.map(opt => (
						<MenuItem
							key={opt.value}
							value={opt.value}
						>
							{this.t(opt.labelKey)}
						</MenuItem>
					))}
				</Select>
			</FormControl>
		);
	}

	renderItem(_error: string, disabled: boolean): React.JSX.Element {
		return (
			<Stack
				spacing={1.5}
				sx={widgetPanelSx}
			>
				<Typography variant="subtitle1">{this.t('app_title')}</Typography>
				<Typography
					variant="body2"
					color="text.secondary"
				>
					{this.t('app_intro')}
				</Typography>
				<Stack
					direction="row"
					sx={{ flexWrap: 'wrap', gap: 1.5 }}
				>
					{this.sel(
						'htmlColorScheme',
						'app_scheme',
						disabled,
						[
							{ value: 'auto', labelKey: 'app_scheme_auto' },
							{ value: 'light', labelKey: 'app_scheme_light' },
							{ value: 'dark', labelKey: 'app_scheme_dark' },
						],
						'auto',
					)}
					{this.sel(
						'htmlThemePreset',
						'app_theme',
						disabled,
						[
							{ value: 'default', labelKey: 'app_theme_default' },
							{ value: 'highContrast', labelKey: 'app_theme_hc' },
							{ value: 'warm', labelKey: 'app_theme_warm' },
							{ value: 'slate', labelKey: 'app_theme_slate' },
						],
						'default',
					)}
				</Stack>
				<NativeTextField
					size="small"
					label={this.t('app_logo')}
					helperText={this.t('app_logo_help')}
					disabled={disabled}
					value={asText(ConfigGeneric.getValue(this.props.data, 'htmlHeaderLogoUrl'))}
					onValueChange={value => {
						void this.onChange('htmlHeaderLogoUrl', value);
					}}
				/>
			</Stack>
		);
	}
}
