import type React from 'react';
import { Box, Button, Chip, IconButton, Stack, Typography } from '@mui/material';
import Add from '@mui/icons-material/Add';
import Delete from '@mui/icons-material/Delete';
import { ConfigGeneric, type ConfigGenericProps, type ConfigGenericState } from '@iobroker/json-config';

import notes from '../../lib/notesTableState.js';
import pickNames from '../../lib/notesPickNames.js';
import troubleshoot from '../../lib/troubleshootLines.js';
import NamePickField from './NamePickField';
import NativeTextField from './NativeTextField';
import { widgetAddSx, widgetPanelSx, widgetRowSx } from './widgetChrome';
import { widgetT } from './widgetI18n';

const { modeFromAttr, parseRows, emptyRow, sanitizeRows } = notes;
const { namesFromEnumRows, adapterNamesFromInstanceRows, viewToRows } = pickNames;

type NotesState = ConfigGenericState & { draft: string; picks: string[] };

type ViewSocket = {
	getEnums?: (name?: string) => Promise<unknown>;
	getAdapterInstances?: (adapter?: string) => Promise<unknown>;
	getObjectViewSystem?: (type: string, start: string, end: string) => Promise<unknown>;
	getObjectView?: (start: string, end: string, type: string) => Promise<unknown>;
};

/**
 * jsonConfig-Custom: Notizen als Karten, Ausblenden als Chips.
 * Speichert weiter native-Arrays ({ adapter, note } bzw. { room } …).
 */
export default class NotesTable extends ConfigGeneric<ConfigGenericProps, NotesState> {
	constructor(props: ConfigGenericProps) {
		super(props);
		this.state = { ...this.state, draft: '', picks: [] };
	}

	async componentDidMount(): Promise<void> {
		await super.componentDidMount();
		void this.loadPicks();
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

	docLang(): string {
		const raw = ConfigGeneric.getValue(this.props.data, 'language');
		return typeof raw === 'string' && raw ? raw : 'en';
	}

	socket(): ViewSocket | null {
		const sock = this.props.oContext.socket as unknown as ViewSocket | undefined;
		if (!sock) {
			return null;
		}
		return sock;
	}

	async tryCall(run: () => Promise<unknown>): Promise<unknown> {
		try {
			return await run();
		} catch {
			return null;
		}
	}

	async fetchView(type: string, start: string, end: string): Promise<unknown[]> {
		const sock = this.socket();
		if (!sock) {
			return [];
		}
		const system = await this.tryCall(async () => {
			if (typeof sock.getObjectViewSystem !== 'function') {
				return null;
			}
			return sock.getObjectViewSystem(type, start, end);
		});
		if (system) {
			return viewToRows(system);
		}
		const legacy = await this.tryCall(async () => {
			if (typeof sock.getObjectView !== 'function') {
				return null;
			}
			return sock.getObjectView(start, end, type);
		});
		return viewToRows(legacy);
	}

	async loadPicks(): Promise<void> {
		const field = this.mode().keyField;
		if (field === 'title') {
			return;
		}
		const lang = this.docLang();
		const sock = this.socket();
		let list: string[] = [];
		if (field === 'adapter') {
			const instances = await this.tryCall(async () => {
				if (!sock || typeof sock.getAdapterInstances !== 'function') {
					return null;
				}
				return sock.getAdapterInstances();
			});
			if (instances) {
				list = adapterNamesFromInstanceRows(instances);
			}
			if (list.length === 0) {
				list = adapterNamesFromInstanceRows(
					await this.fetchView('instance', 'system.adapter.', 'system.adapter.\u9999'),
				);
			}
		} else {
			const folder = field === 'function' ? 'functions' : 'rooms';
			const enums = await this.tryCall(async () => {
				if (!sock || typeof sock.getEnums !== 'function') {
					return null;
				}
				return sock.getEnums(folder);
			});
			if (enums) {
				list = namesFromEnumRows(enums, lang, `enum.${folder}`);
			}
			if (list.length === 0) {
				list = namesFromEnumRows(
					await this.fetchView('enum', `enum.${folder}.`, `enum.${folder}.\u9999`),
					lang,
					`enum.${folder}`,
				);
			}
		}
		this.setState({ picks: list });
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

	keyLabel(): string {
		const field = this.mode().keyField;
		if (field === 'adapter') {
			return this.t('notes_key_adapter');
		}
		if (field === 'title') {
			return this.t('notes_key_title');
		}
		if (field === 'function') {
			return this.t('notes_key_function');
		}
		return this.t('notes_key_room');
	}

	addChip(name?: string): void {
		const mode = this.mode();
		const value = (name != null ? name : this.state.draft).trim();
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
		const used = new Set(keys.map(k => k.toLowerCase()));
		const options = this.state.picks.filter(n => !used.has(n.toLowerCase()));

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
				<Typography
					variant="caption"
					color="text.secondary"
				>
					{this.t('notes_typeahead')}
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
					<NamePickField
						disabled={disabled || rows.length >= this.mode().maxRows}
						placeholder={this.keyLabel()}
						options={options}
						value={this.state.draft}
						onValueChange={next => this.setState({ draft: next })}
						onEnter={() => this.addChip()}
						onPick={next => this.addChip(next)}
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
		const keyLabel = this.keyLabel();
		const usePick = mode.keyField !== 'title';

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
				{usePick ? (
					<Typography
						variant="caption"
						color="text.secondary"
					>
						{this.t('notes_typeahead')}
					</Typography>
				) : null}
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
						{usePick ? (
							<NamePickField
								placeholder={keyLabel}
								disabled={disabled}
								options={this.state.picks}
								value={row[mode.keyField] || ''}
								onValueChange={value => {
									const next = rows.slice();
									next[index] = { ...row, [mode.keyField]: value };
									this.write(next);
								}}
								sx={{ flex: '0 0 28%', minWidth: 140 }}
							/>
						) : (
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
						)}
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
