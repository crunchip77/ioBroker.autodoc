import type React from 'react';
import { Box, Button, Chip, Stack, Typography } from '@mui/material';
import { ConfigGeneric, type ConfigGenericProps, type ConfigGenericState } from '@iobroker/json-config';

import notes from '../../lib/notesTableState.js';
import { widgetPanelSx } from './widgetChrome';
import { widgetT } from './widgetI18n';

const { modeFromAttr, parseRows, sanitizeRows, emptyRow } = notes;

type SuggestRow = { name: string; note: string };

type Suggestions = {
	rooms: SuggestRow[];
	adapters: SuggestRow[];
	functions: SuggestRow[];
	emergency: SuggestRow[];
};

type SuggestState = ConfigGenericState & {
	loading: boolean;
	error: string;
	suggestions: Suggestions | null;
};

type SocketSend = {
	sendTo: (instance: string, command: string, msg: unknown) => Promise<unknown>;
};

function emptySuggestions(): Suggestions {
	return { rooms: [], adapters: [], functions: [], emergency: [] };
}

function asSuggestions(raw: unknown): Suggestions | null {
	if (!raw || typeof raw !== 'object') {
		return null;
	}
	const rec = raw as Record<string, unknown>;
	const pick = (key: string): SuggestRow[] => {
		const list = rec[key];
		if (!Array.isArray(list)) {
			return [];
		}
		const out: SuggestRow[] = [];
		for (const row of list) {
			if (!row || typeof row !== 'object') {
				continue;
			}
			const item = row as Record<string, unknown>;
			const name = String(item.name || item.title || '').trim();
			const note = String(item.note || '').trim();
			if (name && note) {
				out.push({ name, note });
			}
		}
		return out;
	};
	return {
		rooms: pick('rooms'),
		adapters: pick('adapters'),
		functions: pick('functions'),
		emergency: pick('emergency'),
	};
}

/**
 * System-KI holt kurze Hauswissen-Zeilen — speichert erst nach Klick (native bleibt euer Text).
 */
export default class HouseNotesSuggest extends ConfigGeneric<ConfigGenericProps, SuggestState> {
	constructor(props: ConfigGenericProps) {
		super(props);
		this.state = { ...this.state, loading: false, error: '', suggestions: null };
	}

	t(key: string): string {
		return widgetT(this.props.oContext, key);
	}

	instanceId(): string {
		const ctx = this.props.oContext;
		return `${ctx.adapterName}.${ctx.instance}`;
	}

	socket(): SocketSend | null {
		const sock = this.props.oContext.socket as unknown as SocketSend | undefined;
		if (sock && typeof sock.sendTo === 'function') {
			return sock;
		}
		return null;
	}

	aiOn(): boolean {
		return String(ConfigGeneric.getValue(this.props.data, 'aiCredentialType') || '') === 'system';
	}

	appendRow(attr: string, keyField: 'room' | 'adapter' | 'function' | 'title', name: string, note: string): void {
		const mode = modeFromAttr(attr);
		const rows = parseRows(ConfigGeneric.getValue(this.props.data, attr), mode);
		const hit = rows.some(row => String(Reflect.get(row, keyField) || '').toLowerCase() === name.toLowerCase());
		if (hit) {
			return;
		}
		const next = { ...emptyRow(mode), [keyField]: name, note };
		void this.onChange(attr, sanitizeRows([...rows, next], mode));
	}

	dropSuggestion(kind: keyof Suggestions, name: string): void {
		const cur = this.state.suggestions;
		if (!cur) {
			return;
		}
		this.setState({
			suggestions: {
				...cur,
				[kind]: cur[kind].filter(row => row.name !== name),
			},
		});
	}

	applyOne(kind: keyof Suggestions, row: SuggestRow): void {
		if (kind === 'rooms') {
			this.appendRow('roomNotes', 'room', row.name, row.note);
		} else if (kind === 'adapters') {
			this.appendRow('adapterNotes', 'adapter', row.name, row.note);
		} else if (kind === 'functions') {
			this.appendRow('functionNotes', 'function', row.name, row.note);
		} else {
			this.appendRow('troubleshootLines', 'title', row.name, row.note);
		}
		this.dropSuggestion(kind, row.name);
	}

	async fetchSuggestions(): Promise<void> {
		const sock = this.socket();
		if (!sock) {
			return;
		}
		this.setState({ loading: true, error: '', suggestions: null });
		try {
			const raw = await sock.sendTo(this.instanceId(), 'suggestHouseNotes', null);
			const rec = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
			if (rec.error === 'ai_off') {
				this.setState({ loading: false, error: this.t('sug_err_ai') });
				return;
			}
			if (rec.error === 'no_pack') {
				this.setState({ loading: false, error: this.t('sug_err_pack') });
				return;
			}
			if (rec.error === 'empty') {
				this.setState({ loading: false, error: this.t('sug_err_empty') });
				return;
			}
			if (rec.result !== 'ok') {
				this.setState({ loading: false, error: this.t('sug_err_fail') });
				return;
			}
			const suggestions = asSuggestions(rec.suggestions) || emptySuggestions();
			this.setState({ loading: false, suggestions });
		} catch {
			this.setState({ loading: false, error: this.t('sug_err_fail') });
		}
	}

	block(kind: keyof Suggestions, titleKey: string): React.JSX.Element | null {
		const list = this.state.suggestions && this.state.suggestions[kind];
		if (!list || list.length === 0) {
			return null;
		}
		return (
			<Stack spacing={0.75}>
				<Typography variant="subtitle2">{this.t(titleKey)}</Typography>
				{list.map(row => (
					<Box
						key={`${kind}-${row.name}`}
						sx={{ display: 'flex', gap: 1, alignItems: 'flex-start' }}
					>
						<Chip
							size="small"
							label={row.name}
							sx={{ mt: 0.3 }}
						/>
						<Typography
							variant="body2"
							sx={{ flex: 1 }}
						>
							{row.note}
						</Typography>
						<Button
							size="small"
							onClick={() => this.applyOne(kind, row)}
						>
							{this.t('sug_apply')}
						</Button>
					</Box>
				))}
			</Stack>
		);
	}

	renderItem(_error: string, disabled: boolean): React.JSX.Element {
		const aiOn = this.aiOn();
		return (
			<Stack
				spacing={1.25}
				sx={widgetPanelSx}
			>
				<Typography variant="body2">{this.t('sug_intro')}</Typography>
				{!aiOn ? (
					<Typography
						variant="caption"
						color="text.secondary"
					>
						{this.t('sug_need_ai')}
					</Typography>
				) : null}
				<Button
					variant="outlined"
					disabled={disabled || this.state.loading || !aiOn || !this.props.alive}
					onClick={() => {
						void this.fetchSuggestions();
					}}
				>
					{this.state.loading ? this.t('sug_loading') : this.t('sug_btn')}
				</Button>
				{this.state.error ? (
					<Typography
						variant="body2"
						color="error"
					>
						{this.state.error}
					</Typography>
				) : null}
				{this.block('rooms', 'notes_key_room')}
				{this.block('adapters', 'notes_key_adapter')}
				{this.block('functions', 'notes_key_function')}
				{this.block('emergency', 'man_section_quick')}
			</Stack>
		);
	}
}
