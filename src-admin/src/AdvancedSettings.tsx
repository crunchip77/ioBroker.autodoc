import type React from 'react';
import { FormControlLabel, Link, Stack, Switch, TextField, Typography } from '@mui/material';
import { ConfigGeneric, type ConfigGenericProps, type ConfigGenericState } from '@iobroker/json-config';

import NativeTextField from './NativeTextField';
import { widgetPanelSx } from './widgetChrome';
import { widgetT } from './widgetI18n';

const WIKI_LANG =
	'https://github.com/crunchip77/ioBroker.autodoc/blob/main/docs/user-guide/README.de.md#wiki-admin-doc-lang';
const WIKI_QR =
	'https://github.com/crunchip77/ioBroker.autodoc/blob/main/docs/user-guide/README.de.md#wiki-step3-qr-base-url';
const WIKI_TABS =
	'https://github.com/crunchip77/ioBroker.autodoc/blob/main/docs/user-guide/README.de.md#wiki-overview-registerkarten';
const WIKI_PDF =
	'https://github.com/crunchip77/ioBroker.autodoc/blob/main/docs/user-guide/README.de.md#wiki-admin-pdf-export';

function asText(value: unknown): string {
	return typeof value === 'string' ? value : '';
}

function asFlag(value: unknown, defaultOn: boolean): boolean {
	if (value === true) {
		return true;
	}
	if (value === false) {
		return false;
	}
	return defaultOn;
}

function asNum(value: unknown, fallback: number): number {
	if (typeof value === 'number' && Number.isFinite(value)) {
		return value;
	}
	if (typeof value === 'string' && value.trim()) {
		const n = Number(value);
		if (Number.isFinite(n)) {
			return n;
		}
	}
	return fallback;
}

function clamp(n: number, min: number, max: number): number {
	return Math.min(max, Math.max(min, n));
}

/**
 * jsonConfig-Custom: Tab „Erweitert“ als Karten.
 * Schreibt dieselben native-Felder wie die alten Checkboxen/Zahlen.
 */
export default class AdvancedSettings extends ConfigGeneric<ConfigGenericProps, ConfigGenericState> {
	t(key: string): string {
		return widgetT(this.props.oContext, key);
	}

	flag(attr: string, defaultOn: boolean): boolean {
		return asFlag(ConfigGeneric.getValue(this.props.data, attr), defaultOn);
	}

	num(attr: string, fallback: number): number {
		return asNum(ConfigGeneric.getValue(this.props.data, attr), fallback);
	}

	text(attr: string): string {
		return asText(ConfigGeneric.getValue(this.props.data, attr));
	}

	sw(attr: string, labelKey: string, helpKey: string, disabled: boolean, defaultOn: boolean): React.JSX.Element {
		return (
			<Stack spacing={0.25}>
				<FormControlLabel
					control={
						<Switch
							checked={this.flag(attr, defaultOn)}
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

	numField(
		attr: string,
		labelKey: string,
		helpKey: string,
		disabled: boolean,
		fallback: number,
		min: number,
		max: number,
	): React.JSX.Element {
		return (
			<TextField
				size="small"
				type="number"
				label={this.t(labelKey)}
				helperText={this.t(helpKey)}
				disabled={disabled}
				value={this.num(attr, fallback)}
				onChange={event => {
					const n = Number(event.target.value);
					void this.onChange(attr, Number.isFinite(n) ? clamp(n, min, max) : fallback);
				}}
				slotProps={{ htmlInput: { min, max } }}
				sx={{ flex: '1 1 200px', minWidth: 160 }}
			/>
		);
	}

	card(titleKey: string, children: React.ReactNode): React.JSX.Element {
		return (
			<Stack
				spacing={1.5}
				sx={widgetPanelSx}
			>
				<Typography variant="subtitle1">{this.t(titleKey)}</Typography>
				{children}
			</Stack>
		);
	}

	link(href: string, key: string): React.JSX.Element {
		return (
			<Link
				href={href}
				target="_blank"
				rel="noreferrer"
				variant="body2"
			>
				{this.t(key)}
			</Link>
		);
	}

	renderItem(_error: string, disabled: boolean): React.JSX.Element {
		return (
			<Stack
				spacing={2}
				sx={{ width: '100%' }}
			>
				<Typography
					variant="body2"
					color="text.secondary"
				>
					{this.t('adv_intro')}
				</Typography>
				{this.card(
					'adv_section_content',
					<>
						{this.sw('onlyEnabledInstances', 'adv_only_enabled', 'adv_only_enabled_help', disabled, false)}
						{this.sw(
							'hideInstanceDetailsInMarkdown',
							'adv_hide_md_details',
							'adv_hide_md_details_help',
							disabled,
							false,
						)}
						{this.sw(
							'hideAdminDeltaSinceLastRun',
							'adv_hide_delta',
							'adv_hide_delta_help',
							disabled,
							false,
						)}
						<Stack
							direction="row"
							sx={{ flexWrap: 'wrap', gap: 1.5 }}
						>
							{this.numField(
								'maxDocumentedInstances',
								'adv_max_instances',
								'adv_max_instances_help',
								disabled,
								0,
								0,
								10000,
							)}
							{this.numField('maxStoredFiles', 'adv_max_files', 'adv_max_files_help', disabled, 3, 0, 50)}
						</Stack>
						{this.link(WIKI_LANG, 'adv_docs_lang')}
					</>,
				)}
				{this.card(
					'adv_section_url',
					<>
						<Typography
							variant="body2"
							color="text.secondary"
						>
							{this.t('adv_url_help')}
						</Typography>
						<NativeTextField
							size="small"
							label={this.t('adv_base_url')}
							helperText={this.t('adv_base_url_help')}
							disabled={disabled}
							value={this.text('baseUrl')}
							onValueChange={value => {
								void this.onChange('baseUrl', value);
							}}
						/>
						{this.link(WIKI_QR, 'adv_docs_qr')}
						{this.link(WIKI_TABS, 'adv_docs_tabs')}
					</>,
				)}
				{this.card(
					'adv_section_score',
					<>
						<Typography
							variant="body2"
							color="text.secondary"
						>
							{this.t('adv_score_help')}
						</Typography>
						{this.sw(
							'maintenanceScoreCheckDescription',
							'adv_score_desc',
							'adv_score_desc_help',
							disabled,
							true,
						)}
						{this.sw('maintenanceScoreCheckBaseUrl', 'adv_score_url', 'adv_score_url_help', disabled, true)}
						{this.sw(
							'maintenanceScoreCheckUnassigned',
							'adv_score_unassigned',
							'adv_score_unassigned_help',
							disabled,
							true,
						)}
						<Stack
							direction="row"
							sx={{ flexWrap: 'wrap', gap: 1.5 }}
						>
							{this.numField(
								'maintenanceScoreMinDescriptionChars',
								'adv_score_min_chars',
								'adv_score_min_chars_help',
								disabled,
								40,
								5,
								2000,
							)}
							{this.numField(
								'maintenanceScoreUnassignedWarnAt',
								'adv_score_warn_at',
								'adv_score_warn_at_help',
								disabled,
								30,
								1,
								500,
							)}
						</Stack>
					</>,
				)}
				{this.card(
					'adv_section_export',
					<>
						<NativeTextField
							size="small"
							label={this.t('adv_export_path')}
							helperText={this.t('adv_export_path_help')}
							disabled={disabled}
							value={this.text('exportPath')}
							onValueChange={value => {
								void this.onChange('exportPath', value);
							}}
						/>
						{this.sw('pdfExportAfterGeneration', 'adv_pdf', 'adv_pdf_help', disabled, false)}
						{this.link(WIKI_PDF, 'adv_docs_pdf')}
					</>,
				)}
			</Stack>
		);
	}
}
