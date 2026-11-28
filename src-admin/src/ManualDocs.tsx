import type React from 'react';
import { FormControlLabel, Link, Stack, Switch, TextField, Typography } from '@mui/material';
import { ConfigGeneric, type ConfigGenericProps, type ConfigGenericState } from '@iobroker/json-config';

import { widgetPanelSx } from './widgetChrome';
import { widgetT } from './widgetI18n';

const MERMAID_DOCS = 'https://github.com/crunchip77/ioBroker.autodoc/blob/main/README.md#mermaid-cookbook-examples';

function asText(value: unknown): string {
	return typeof value === 'string' ? value : '';
}

function asBool(value: unknown): boolean {
	return value === true;
}

/**
 * jsonConfig-Custom: Tab „Meine Dokumentation“ als Karten.
 * Schreibt dieselben native-Felder wie die alten Textfelder.
 */
export default class ManualDocs extends ConfigGeneric<ConfigGenericProps, ConfigGenericState> {
	t(key: string): string {
		return widgetT(this.props.oContext, key);
	}

	text(attr: string): string {
		return asText(ConfigGeneric.getValue(this.props.data, attr));
	}

	setText(attr: string, value: string): void {
		void this.onChange(attr, value);
	}

	field(
		attr: string,
		labelKey: string,
		helpKey: string,
		disabled: boolean,
		opts?: { rows?: number; mono?: boolean; flex?: string },
	): React.JSX.Element {
		const rows = opts?.rows ?? 1;
		return (
			<TextField
				size="small"
				label={this.t(labelKey)}
				helperText={this.t(helpKey)}
				disabled={disabled}
				value={this.text(attr)}
				multiline={rows > 1}
				minRows={rows > 1 ? rows : undefined}
				onChange={event => this.setText(attr, event.target.value)}
				slotProps={
					opts?.mono
						? {
								input: {
									sx: {
										fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
										fontSize: 13,
									},
								},
							}
						: undefined
				}
				sx={{ width: '100%', flex: opts?.flex }}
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

	renderItem(_error: string, disabled: boolean): React.JSX.Element {
		const mermaidOn = asBool(ConfigGeneric.getValue(this.props.data, 'enableManualMermaid'));

		return (
			<Stack
				spacing={2}
				sx={{ width: '100%' }}
			>
				<Typography
					variant="body2"
					color="text.secondary"
				>
					{this.t('man_intro')}
				</Typography>
				{this.card(
					'man_section_project',
					<>
						<Stack
							direction={{ xs: 'column', sm: 'row' }}
							spacing={1.5}
						>
							{this.field('projectName', 'man_project_name', 'man_project_name_help', disabled)}
							{this.field('manualContact', 'man_contact', 'man_contact_help', disabled)}
						</Stack>
						{this.field('projectDescription', 'man_project_desc', 'man_project_desc_help', disabled, {
							rows: 2,
						})}
						{this.field('additionalNotes', 'man_notes', 'man_notes_help', disabled, { rows: 3 })}
					</>,
				)}
				{this.card(
					'man_section_family',
					<>
						{this.field('guestHelpNote', 'man_guest_help', 'man_guest_help_help', disabled, { rows: 4 })}
						{this.field('homeRoutinesNote', 'man_routines', 'man_routines_help', disabled, { rows: 4 })}
						{this.field('ownerPlaybookNote', 'man_playbook', 'man_playbook_help', disabled, { rows: 4 })}
						<FormControlLabel
							control={
								<Switch
									checked={asBool(
										ConfigGeneric.getValue(this.props.data, 'onboardingGuestShowScriptNames'),
									)}
									disabled={disabled}
									onChange={event => {
										void this.onChange('onboardingGuestShowScriptNames', event.target.checked);
									}}
								/>
							}
							label={this.t('man_guest_scripts')}
						/>
						<Typography
							variant="caption"
							color="text.secondary"
						>
							{this.t('man_guest_scripts_help')}
						</Typography>
					</>,
				)}
				{this.card(
					'man_section_mermaid',
					<>
						<FormControlLabel
							control={
								<Switch
									checked={mermaidOn}
									disabled={disabled}
									onChange={event => {
										void this.onChange('enableManualMermaid', event.target.checked);
									}}
								/>
							}
							label={this.t('man_mermaid_on')}
						/>
						<Typography
							variant="body2"
							color="text.secondary"
						>
							{this.t('man_mermaid_help')}
						</Typography>
						{mermaidOn
							? this.field('manualMermaidDiagram', 'man_mermaid_src', 'man_mermaid_src_help', disabled, {
									rows: 6,
									mono: true,
								})
							: null}
						{mermaidOn ? (
							<Link
								href={MERMAID_DOCS}
								target="_blank"
								rel="noreferrer"
								variant="body2"
							>
								{this.t('man_mermaid_docs')}
							</Link>
						) : null}
					</>,
				)}
				{this.card(
					'man_section_quick',
					<>
						<Typography
							variant="body2"
							color="text.secondary"
						>
							{this.t('man_quick_help')}
						</Typography>
						<Stack
							direction="row"
							sx={{ flexWrap: 'wrap', gap: 1.5 }}
						>
							{this.field('troubleshootWifiHint', 'man_quick_wifi', 'man_quick_wifi_help', disabled, {
								flex: '1 1 240px',
							})}
							{this.field('troubleshootPowerHint', 'man_quick_power', 'man_quick_power_help', disabled, {
								flex: '1 1 240px',
							})}
							{this.field('troubleshootWaterHint', 'man_quick_water', 'man_quick_water_help', disabled, {
								flex: '1 1 240px',
							})}
							{this.field('troubleshootExtraHint', 'man_quick_extra', 'man_quick_extra_help', disabled, {
								flex: '1 1 240px',
							})}
						</Stack>
					</>,
				)}
			</Stack>
		);
	}
}
