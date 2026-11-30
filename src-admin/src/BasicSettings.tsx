import type React from 'react';
import {
	FormControl,
	FormControlLabel,
	InputLabel,
	Link,
	MenuItem,
	Select,
	Stack,
	Switch,
	TextField,
	Typography,
} from '@mui/material';
import { ConfigGeneric, type ConfigGenericProps, type ConfigGenericState } from '@iobroker/json-config';

import { asFlag, asNum, clamp } from './widgetForm';
import { widgetPanelSx } from './widgetChrome';
import { widgetT } from './widgetI18n';

const WIKI_LANG =
	'https://github.com/crunchip77/ioBroker.autodoc/blob/main/docs/user-guide/README.de.md#wiki-admin-doc-lang';

/**
 * jsonConfig-Custom: Tab Grundeinstellungen (ohne Generate/Forum-Karte).
 */
export default class BasicSettings extends ConfigGeneric<ConfigGenericProps, ConfigGenericState> {
	t(key: string): string {
		return widgetT(this.props.oContext, key);
	}

	/** Gäste-HTML aus: Markdown-Fokus darf nicht auf Onboarding stehen bleiben. */
	swGuestHtml(disabled: boolean): React.JSX.Element {
		return (
			<Stack spacing={0.25}>
				<FormControlLabel
					control={
						<Switch
							checked={asFlag(ConfigGeneric.getValue(this.props.data, 'onboardingHtmlEnabled'), true)}
							disabled={disabled}
							onChange={event => {
								const on = event.target.checked;
								void this.onChange('onboardingHtmlEnabled', on);
								if (!on && ConfigGeneric.getValue(this.props.data, 'profile') === 'onboarding') {
									void this.onChange('profile', 'admin');
								}
							}}
						/>
					}
					label={this.t('bas_guest_html')}
				/>
				<Typography
					variant="caption"
					color="text.secondary"
				>
					{this.t('bas_guest_html_help')}
				</Typography>
			</Stack>
		);
	}

	sw(attr: string, labelKey: string, helpKey: string, disabled: boolean, defaultOn: boolean): React.JSX.Element {
		return (
			<Stack spacing={0.25}>
				<FormControlLabel
					control={
						<Switch
							checked={asFlag(ConfigGeneric.getValue(this.props.data, attr), defaultOn)}
							disabled={disabled}
							onChange={event => {
								void this.onChange(attr, event.target.checked);
							}}
						/>
					}
					label={this.t(labelKey)}
				/>
				<Typography
					variant="caption"
					color="text.secondary"
				>
					{this.t(helpKey)}
				</Typography>
			</Stack>
		);
	}

	sel(
		attr: string,
		labelKey: string,
		disabled: boolean,
		options: { value: string; labelKey: string }[],
		fallback: string,
	): React.JSX.Element {
		const raw = ConfigGeneric.getValue(this.props.data, attr);
		let value = typeof raw === 'string' && raw ? raw : fallback;
		if (!options.some(opt => opt.value === value)) {
			value = fallback;
		}
		return (
			<FormControl
				size="small"
				sx={{ flex: '1 1 200px' }}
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
		const hours = asNum(ConfigGeneric.getValue(this.props.data, 'autoGenerateInterval'), 0);
		const guestOn = asFlag(ConfigGeneric.getValue(this.props.data, 'onboardingHtmlEnabled'), true);
		const profileOpts = [
			{ value: 'admin', labelKey: 'bas_profile_admin' },
			{ value: 'user', labelKey: 'bas_profile_user' },
		];
		if (guestOn) {
			profileOpts.push({ value: 'onboarding', labelKey: 'bas_profile_onboarding' });
		}
		return (
			<Stack
				spacing={2}
				sx={{ width: '100%' }}
			>
				<Typography
					variant="body2"
					color="text.secondary"
				>
					{this.t('bas_intro')}
				</Typography>
				<Stack
					spacing={1.5}
					sx={widgetPanelSx}
				>
					<Typography variant="subtitle1">{this.t('bas_section_profile')}</Typography>
					<Stack
						direction="row"
						sx={{ flexWrap: 'wrap', gap: 1.5 }}
					>
						{this.sel('profile', 'bas_profile', disabled, profileOpts, 'admin')}
						{this.sel(
							'language',
							'bas_language',
							disabled,
							[
								{ value: 'en', labelKey: 'bas_lang_en' },
								{ value: 'de', labelKey: 'bas_lang_de' },
								{ value: 'fr', labelKey: 'bas_lang_fr' },
							],
							'en',
						)}
					</Stack>
					<Typography
						variant="caption"
						color="text.secondary"
					>
						{this.t('bas_profile_help')}
					</Typography>
					<Link
						href={WIKI_LANG}
						target="_blank"
						rel="noreferrer"
						variant="body2"
					>
						{this.t('bas_docs_lang')}
					</Link>
					{this.swGuestHtml(disabled)}
				</Stack>
				<Stack
					spacing={1.5}
					sx={widgetPanelSx}
				>
					<Typography variant="subtitle1">{this.t('bas_section_triggers')}</Typography>
					{this.sw('autoGenerateOnStart', 'bas_on_start', 'bas_on_start_help', disabled, true)}
					{this.sw('autoGenerateOnEvents', 'bas_on_events', 'bas_on_events_help', disabled, false)}
					<TextField
						size="small"
						type="number"
						label={this.t('bas_interval')}
						helperText={this.t('bas_interval_help')}
						disabled={disabled}
						value={hours}
						onChange={event => {
							const n = Number(event.target.value);
							void this.onChange('autoGenerateInterval', Number.isFinite(n) ? clamp(n, 0, 168) : 0);
						}}
						slotProps={{ htmlInput: { min: 0, max: 168 } }}
						sx={{ maxWidth: 280 }}
					/>
				</Stack>
				<Stack
					spacing={1.5}
					sx={widgetPanelSx}
				>
					<Typography variant="subtitle1">{this.t('bas_section_live')}</Typography>
					{this.sw('readLiveStates', 'bas_live', 'bas_live_help', disabled, false)}
				</Stack>
			</Stack>
		);
	}
}
