import type React from 'react';
import { Box, Button, Chip, IconButton, Stack, TextField, Typography } from '@mui/material';
import Add from '@mui/icons-material/Add';
import Delete from '@mui/icons-material/Delete';
import { ConfigGeneric, type ConfigGenericProps, type ConfigGenericState } from '@iobroker/json-config';

import notes from '../../lib/notesTableState.js';
import troubleshoot from '../../lib/troubleshootLines.js';
import NativeTextField from './NativeTextField';
import { widgetAddSx, widgetPanelSx, widgetRowSx } from './widgetChrome';
import { widgetT } from './widgetI18n';

const { modeFromAttr, parseRows, emptyRow, sanitizeRows } = notes;

type NotesState = ConfigGenericState & { draft: string };

/**
 * jsonConfig-Custom: Notizen als Karten, Ausblenden als Chips.
 * Speichert weiter native-Arrays ({ adapter, note } bzw. { room } …).
 */
export default class NotesTable extends ConfigGeneric<ConfigGenericProps, NotesState> {
	constructor(props: ConfigGenericProps) {
		super(props);
		this.state = { ...this.state, draft: '' };
	}

	async componentDidMount(): Promise<void> {
		await super.componentDidMount();
		// Alte WLAN/Strom-Felder einmal in die Liste übernehmen, sonst löscht „+“ sie.
		if (this.mode().keyField !== 'title') {
			return;
		}
		if (this.rows().length > 0) {
			return;
		}
		const seed = troubleshoot.resolveTroubleshootLines(this.props.data);
		if (seed.length > 0) {
			this.write(seed);
		}
	}

	t(key: string): string {
		return widgetT(this.props.oContext, key);
	}

	mode(): ReturnType<typeof modeFromAttr> {
		return modeFromAttr(this.props.attr);
	}

	rows(): ReturnType<typeof parseRows> {
		return parseRows(ConfigGeneric.getValue(this.props.data, this.props.attr), this.mode());
	}

	write(next: ReturnType<typeof parseRows>): void {
		void this.onChange(this.props.attr, sanitizeRows(next, this.mode()));
	}

	addChip(): void {
		const mode = this.mode();
		const value = this.state.draft.trim();
		if (!value) {
			return;
		}
		const rows = this.rows();
		if (rows.length >= this.mode().maxRows) {
			return;
		}
		const exists = rows.some(row => (row[mode.keyField] || '').trim().toLowerCase() === value.toLowerCase());
		if (!exists) {
			this.write([...rows, { ...emptyRow(mode), [mode.keyField]: value }]);
		}
		this.setState({ draft: '' });
	}

	renderHideChips(disabled: boolean): React.JSX.Element {
		const mode = this.mode();
		const rows = this.rows();
		const keys = rows.map(row => (row[mode.keyField] || '').trim()).filter(Boolean);
		const placeholder = mode.keyField === 'adapter' ? this.t('notes_key_adapter') : this.t('notes_key_room');

		return (
			<Stack
				spacing={1.5}
				sx={widgetPanelSx}
			>
				<Typography
					variant="body2"
					color="text.secondary"
				>
					{this.t(mode.hintKey)}
				</Typography>
				<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, alignItems: 'center' }}>
					{keys.map(name => (
						<Chip
							key={name}
							label={name}
							onDelete={
								disabled
									? undefined
									: () => {
											this.write(rows.filter(row => (row[mode.keyField] || '').trim() !== name));
										}
							}
						/>
					))}
					<TextField
						size="small"
						disabled={disabled || rows.length >= this.mode().maxRows}
						placeholder={placeholder}
						value={this.state.draft}
						onChange={event => this.setState({ draft: event.target.value })}
						onKeyDown={event => {
							if (event.key === 'Enter') {
								event.preventDefault();
								this.addChip();
							}
						}}
						sx={{ minWidth: 160, flex: '1 1 160px' }}
					/>
				</Box>
			</Stack>
		);
	}

	renderNoteCards(disabled: boolean): React.JSX.Element {
		const mode = this.mode();
		const rows = this.rows();
		const canAdd = !disabled && rows.length < mode.maxRows;
		const keyLabel =
			mode.keyField === 'adapter'
				? this.t('notes_key_adapter')
				: mode.keyField === 'title'
					? this.t('notes_key_title')
					: mode.keyField === 'function'
						? this.t('notes_key_function')
						: this.t('notes_key_room');

		return (
			<Stack
				spacing={1.5}
				sx={widgetPanelSx}
			>
				<Typography
					variant="body2"
					color="text.secondary"
				>
					{this.t(mode.hintKey)}
				</Typography>
				{rows.length === 0 ? (
					<Typography
						variant="body2"
						color="text.disabled"
					>
						{this.t('notes_empty')}
					</Typography>
				) : null}
				{rows.map((row, index) => (
					<Stack
						key={index}
						direction={{ xs: 'column', sm: 'row' }}
						spacing={1}
						sx={widgetRowSx}
					>
						<NativeTextField
							size="small"
							variant="filled"
							hiddenLabel
							placeholder={keyLabel}
							disabled={disabled}
							value={row[mode.keyField] || ''}
							onValueChange={value => {
								const next = rows.slice();
								next[index] = { ...row, [mode.keyField]: value };
								this.write(next);
							}}
							sx={{ flex: '0 0 28%', minWidth: 140 }}
						/>
						<NativeTextField
							size="small"
							variant="filled"
							hiddenLabel
							multiline
							minRows={2}
							placeholder={this.t('notes_value')}
							disabled={disabled}
							value={row.note || ''}
							onValueChange={value => {
								const next = rows.slice();
								next[index] = { ...row, note: value };
								this.write(next);
							}}
							sx={{ flex: 1 }}
						/>
						<IconButton
							size="small"
							disabled={disabled}
							aria-label={this.t('notes_remove')}
							onClick={() => this.write(rows.filter((_, i) => i !== index))}
							sx={{ alignSelf: { sm: 'center' } }}
						>
							<Delete fontSize="small" />
						</IconButton>
					</Stack>
				))}
				<Button
					size="small"
					variant="outlined"
					startIcon={<Add />}
					disabled={!canAdd}
					onClick={() => this.write([...rows, emptyRow(mode)])}
					sx={widgetAddSx}
				>
					{this.t('notes_add')}
				</Button>
			</Stack>
		);
	}

	renderItem(_error: string, disabled: boolean): React.JSX.Element {
		if (!this.mode().hasNote) {
			return this.renderHideChips(disabled);
		}
		return this.renderNoteCards(disabled);
	}
}
