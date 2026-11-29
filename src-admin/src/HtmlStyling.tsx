import type React from 'react';
import { Box, Chip, Stack, TextField, Typography } from '@mui/material';
import { ConfigGeneric, type ConfigGenericProps, type ConfigGenericState } from '@iobroker/json-config';

import { widgetPanelSx } from './widgetChrome';
import { widgetT } from './widgetI18n';

/** Voreinstellungen: nur Systemschriften, kein Webfont-Download. Leer = Theme. */
const FONT_PRESETS: { key: string; stack: string }[] = [
	{ key: 'style_font_preset_theme', stack: '' },
	{ key: 'style_font_preset_system', stack: 'system-ui, sans-serif' },
	{ key: 'style_font_preset_segoe', stack: '"Segoe UI", Tahoma, sans-serif' },
	{ key: 'style_font_preset_arial', stack: 'Arial, Helvetica, sans-serif' },
	{ key: 'style_font_preset_verdana', stack: 'Verdana, Geneva, sans-serif' },
	{ key: 'style_font_preset_trebuchet', stack: '"Trebuchet MS", sans-serif' },
	{ key: 'style_font_preset_georgia', stack: 'Georgia, serif' },
	{ key: 'style_font_preset_palatino', stack: 'Palatino, "Palatino Linotype", "Book Antiqua", serif' },
	{ key: 'style_font_preset_times', stack: '"Times New Roman", Times, serif' },
	{ key: 'style_font_preset_mono', stack: 'ui-monospace, Consolas, monospace' },
];

function asText(value: unknown): string {
	return typeof value === 'string' ? value : '';
}

/**
 * jsonConfig-Custom: Schrift + Extra-CSS mit Vorschau.
 * Schreibt weiter htmlFontStack / htmlExtraCss (kein zweites Schema).
 */
export default class HtmlStyling extends ConfigGeneric<ConfigGenericProps, ConfigGenericState> {
	t(key: string): string {
		return widgetT(this.props.oContext, key);
	}

	font(): string {
		return asText(ConfigGeneric.getValue(this.props.data, 'htmlFontStack'));
	}

	css(): string {
		return asText(ConfigGeneric.getValue(this.props.data, 'htmlExtraCss'));
	}

	renderItem(_error: string, disabled: boolean): React.JSX.Element {
		const font = this.font();
		const css = this.css();
		const previewFont = font.trim() || 'inherit';

		return (
			<Stack
				spacing={2}
				sx={widgetPanelSx}
			>
				<Typography
					variant="body2"
					color="text.secondary"
				>
					{this.t('style_hint')}
				</Typography>
				<Box
					sx={{
						p: 2,
						borderRadius: 2,
						border: '1px solid',
						borderColor: 'divider',
						bgcolor: 'background.default',
						fontFamily: previewFont,
					}}
				>
					<Typography
						variant="subtitle1"
						sx={{ fontFamily: 'inherit' }}
					>
						{this.t('style_preview_title')}
					</Typography>
					<Typography
						variant="body2"
						color="text.secondary"
						sx={{ fontFamily: 'inherit' }}
					>
						{this.t('style_preview_body')}
					</Typography>
				</Box>
				<Stack
					direction="row"
					sx={{ flexWrap: 'wrap', gap: 1 }}
				>
					{FONT_PRESETS.map(preset => (
						<Chip
							key={preset.key}
							size="small"
							label={this.t(preset.key)}
							variant={font === preset.stack ? 'filled' : 'outlined'}
							color={font === preset.stack ? 'primary' : 'default'}
							disabled={disabled}
							onClick={() => {
								void this.onChange('htmlFontStack', preset.stack);
							}}
						/>
					))}
				</Stack>
				<TextField
					size="small"
					label={this.t('style_font_label')}
					helperText={this.t('style_font_help')}
					disabled={disabled}
					value={font}
					onChange={event => {
						void this.onChange('htmlFontStack', event.target.value);
					}}
				/>
				<TextField
					size="small"
					multiline
					minRows={5}
					maxRows={16}
					label={this.t('style_css_label')}
					helperText={this.t('style_css_help')}
					disabled={disabled}
					value={css}
					onChange={event => {
						void this.onChange('htmlExtraCss', event.target.value);
					}}
					slotProps={{
						input: {
							sx: {
								fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
								fontSize: 13,
							},
						},
					}}
				/>
			</Stack>
		);
	}
}
