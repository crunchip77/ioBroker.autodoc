import type React from 'react';
import { Button, Checkbox, FormControlLabel, IconButton, Stack, Typography } from '@mui/material';
import Add from '@mui/icons-material/Add';
import ArrowDownward from '@mui/icons-material/ArrowDownward';
import ArrowUpward from '@mui/icons-material/ArrowUpward';
import Delete from '@mui/icons-material/Delete';
import { ConfigGeneric, type ConfigGenericProps, type ConfigGenericState } from '@iobroker/json-config';

import sections from '../../lib/customDocSectionsState.js';
import NativeTextField from './NativeTextField';
import { widgetAddSx, widgetPanelSx, widgetRowSx } from './widgetChrome';
import { widgetT } from './widgetI18n';

const { parseRows, stringifyRows, emptyRow, MAX_CUSTOM_SECTIONS } = sections;

function swapRows<T>(list: T[], index: number, delta: number): T[] {
	const next = list.slice();
	const j = index + delta;
	if (index < 0 || j < 0 || index >= next.length || j >= next.length) {
		return next;
	}
	const tmp = next[index];
	next[index] = next[j];
	next[j] = tmp;
	return next;
}

const ALL_PROFILES = ['admin', 'user', 'onboarding'] as const;

/**
 * jsonConfig-Custom: eigene Markdown-Kapitel als Formular, Speichern weiter als JSON-String.
 */
export default class CustomDocSections extends ConfigGeneric<ConfigGenericProps, ConfigGenericState> {
	t(key: string): string {
		return widgetT(this.props.oContext, key);
	}

	rows(): ReturnType<typeof parseRows> {
		return parseRows(ConfigGeneric.getValue(this.props.data, this.props.attr));
	}

	write(next: ReturnType<typeof parseRows>): void {
		void this.onChange(this.props.attr, stringifyRows(next));
	}

	renderItem(_error: string, disabled: boolean): React.JSX.Element {
		const rows = this.rows();
		const last = rows.length - 1;
		const canAdd = !disabled && rows.length < MAX_CUSTOM_SECTIONS;

		return (
			<Stack
				spacing={1.5}
				sx={widgetPanelSx}
			>
				<Typography
					variant="body2"
					color="text.secondary"
				>
					{this.t('custom_sections_hint')}
				</Typography>
				{rows.map((row, index) => (
					<Stack
						key={index}
						spacing={1}
						sx={widgetRowSx}
					>
						<Stack
							direction="row"
							sx={{ justifyContent: 'space-between', alignItems: 'center' }}
						>
							<Typography variant="subtitle2">
								{this.t('custom_section_n').replace('{n}', String(index + 1))}
							</Typography>
							<Stack direction="row">
								<IconButton
									size="small"
									disabled={disabled || index === 0}
									aria-label={this.t('chapter_move_up')}
									onClick={() => this.write(swapRows(rows, index, -1))}
								>
									<ArrowUpward fontSize="inherit" />
								</IconButton>
								<IconButton
									size="small"
									disabled={disabled || index === last}
									aria-label={this.t('chapter_move_down')}
									onClick={() => this.write(swapRows(rows, index, 1))}
								>
									<ArrowDownward fontSize="inherit" />
								</IconButton>
								<IconButton
									size="small"
									disabled={disabled}
									aria-label={this.t('custom_section_remove')}
									onClick={() => this.write(rows.filter((_, i) => i !== index))}
								>
									<Delete fontSize="inherit" />
								</IconButton>
							</Stack>
						</Stack>
						<NativeTextField
							size="small"
							label={this.t('custom_section_title')}
							disabled={disabled}
							value={row.title}
							onValueChange={value => {
								const next = rows.slice();
								next[index] = { ...row, title: value };
								this.write(next);
							}}
						/>
						<NativeTextField
							size="small"
							multiline
							minRows={4}
							label={this.t('custom_section_body')}
							disabled={disabled}
							value={row.body}
							onValueChange={value => {
								const next = rows.slice();
								next[index] = { ...row, body: value };
								this.write(next);
							}}
						/>
						<Stack
							direction="row"
							sx={{ flexWrap: 'wrap' }}
						>
							{ALL_PROFILES.map(profile => {
								const checked = row.profiles.length === 0 || row.profiles.includes(profile);
								return (
									<FormControlLabel
										key={profile}
										control={
											<Checkbox
												size="small"
												disabled={disabled}
												checked={checked}
												onChange={event => {
													let profiles: string[];
													if (row.profiles.length === 0) {
														profiles = ALL_PROFILES.filter(p => p !== profile);
													} else if (event.target.checked) {
														profiles = [...row.profiles, profile];
													} else {
														profiles = row.profiles.filter(p => p !== profile);
													}
													if (profiles.length === ALL_PROFILES.length) {
														profiles = [];
													}
													const next = rows.slice();
													next[index] = { ...row, profiles };
													this.write(next);
												}}
											/>
										}
										label={this.t(`custom_profile_${profile}`)}
									/>
								);
							})}
						</Stack>
					</Stack>
				))}
				<Button
					size="small"
					variant="outlined"
					startIcon={<Add />}
					disabled={!canAdd}
					onClick={() => this.write([...rows, emptyRow()])}
					sx={widgetAddSx}
				>
					{this.t('custom_section_add')}
				</Button>
			</Stack>
		);
	}
}
