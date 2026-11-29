import type React from 'react';
import { Button, Stack, Typography } from '@mui/material';
import ContentCopy from '@mui/icons-material/ContentCopy';
import { ConfigGeneric, type ConfigGenericProps, type ConfigGenericState } from '@iobroker/json-config';

import { widgetPanelSx } from './widgetChrome';
import { widgetT } from './widgetI18n';

type ForumState = ConfigGenericState & { text: string; error: string };

type SocketSend = {
	sendTo: (instance: string, command: string, msg: unknown) => Promise<unknown>;
};

/**
 * jsonConfig-Custom: Forum-Visitenkarte dieser Instanz (sendTo getForumCard).
 */
export default class ForumCard extends ConfigGeneric<ConfigGenericProps, ForumState> {
	private alive = true;

	constructor(props: ConfigGenericProps) {
		super(props);
		this.state = { ...this.state, text: '', error: '' };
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

	async refresh(): Promise<void> {
		const sock = this.socket();
		if (!sock || !this.props.alive) {
			return;
		}
		try {
			const raw = await sock.sendTo(this.instanceId(), 'getForumCard', null);
			if (!this.alive) {
				return;
			}
			this.setState({ text: typeof raw === 'string' ? raw : '', error: '' });
		} catch {
			if (this.alive) {
				this.setState({ error: this.t('forum_error') });
			}
		}
	}

	async componentDidMount(): Promise<void> {
		await super.componentDidMount();
		void this.refresh();
	}

	componentWillUnmount(): void {
		this.alive = false;
	}

	renderItem(_error: string, disabled: boolean): React.JSX.Element {
		return (
			<Stack
				spacing={1.5}
				sx={widgetPanelSx}
			>
				<Typography variant="subtitle1">{this.t('forum_title')}</Typography>
				<Typography
					variant="body2"
					color="text.secondary"
				>
					{this.t('forum_help')}
				</Typography>
				{this.state.error ? (
					<Typography
						variant="body2"
						color="error"
					>
						{this.state.error}
					</Typography>
				) : (
					<Typography
						component="pre"
						variant="body2"
						sx={{
							m: 0,
							p: 1.5,
							borderRadius: 1,
							bgcolor: 'rgba(128,128,128,0.12)',
							color: 'inherit',
							whiteSpace: 'pre-wrap',
							fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
							fontSize: 13,
						}}
					>
						{this.state.text || this.t('forum_empty')}
					</Typography>
				)}
				<Button
					size="small"
					variant="outlined"
					startIcon={<ContentCopy />}
					disabled={disabled || !this.state.text}
					onClick={() => {
						void navigator.clipboard.writeText(this.state.text);
					}}
					sx={{ alignSelf: 'flex-start', textTransform: 'none' }}
				>
					{this.t('forum_copy')}
				</Button>
			</Stack>
		);
	}
}
