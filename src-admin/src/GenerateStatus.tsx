import type React from 'react';
import {
	Box,
	Button,
	Chip,
	Dialog,
	DialogActions,
	DialogContent,
	DialogTitle,
	Link,
	Stack,
	Typography,
} from '@mui/material';
import { ConfigGeneric, type ConfigGenericProps, type ConfigGenericState } from '@iobroker/json-config';

import { widgetPanelSx } from './widgetChrome';
import { widgetT } from './widgetI18n';
import { asFlag } from './widgetForm';

type GenState = ConfigGenericState & {
	lastGeneration: string;
	lastTrigger: string;
	nextGeneration: string;
	running: boolean;
	confirmOpen: boolean;
	sending: boolean;
	error: string;
	htmlUrlAdmin: string;
	htmlUrlUser: string;
	htmlUrlOnboarding: string;
};

type SocketSend = {
	sendTo: (instance: string, command: string, msg: unknown) => Promise<unknown>;
};

/**
 * jsonConfig-Custom: Erzeugen + Status der laufenden Instanz (nicht fest autodoc.0).
 */
export default class GenerateStatus extends ConfigGeneric<ConfigGenericProps, GenState> {
	private timer: ReturnType<typeof setInterval> | null = null;
	private alive = true;

	constructor(props: ConfigGenericProps) {
		super(props);
		this.state = {
			...this.state,
			lastGeneration: '',
			lastTrigger: '',
			nextGeneration: '',
			running: false,
			confirmOpen: false,
			sending: false,
			error: '',
			htmlUrlAdmin: '',
			htmlUrlUser: '',
			htmlUrlOnboarding: '',
		};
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

	asText(value: unknown): string {
		if (value == null) {
			return '';
		}
		if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
			return String(value);
		}
		return '';
	}

	applyStatus(raw: unknown): void {
		if (!this.alive) {
			return;
		}
		if (!raw || typeof raw !== 'object') {
			if (typeof raw === 'string') {
				this.setState({ lastGeneration: raw, error: '' });
			}
			return;
		}
		const rec = raw as {
			lastGeneration?: unknown;
			lastTrigger?: unknown;
			nextGeneration?: unknown;
			running?: unknown;
			text?: unknown;
			error?: unknown;
			htmlUrlAdmin?: unknown;
			htmlUrlUser?: unknown;
			htmlUrlOnboarding?: unknown;
		};
		if (rec.error === 'forbidden') {
			this.setState({ error: this.t('gen_forbidden'), sending: false });
			return;
		}
		this.setState({
			lastGeneration: this.asText(rec.lastGeneration) || this.asText(rec.text),
			lastTrigger: this.asText(rec.lastTrigger),
			nextGeneration: this.asText(rec.nextGeneration),
			running: !!rec.running,
			error: '',
			htmlUrlAdmin: this.asText(rec.htmlUrlAdmin),
			htmlUrlUser: this.asText(rec.htmlUrlUser),
			htmlUrlOnboarding: this.asText(rec.htmlUrlOnboarding),
		});
	}

	async refresh(): Promise<void> {
		const sock = this.socket();
		if (!sock || !this.props.alive) {
			return;
		}
		try {
			const raw = await sock.sendTo(this.instanceId(), 'getStatus', null);
			this.applyStatus(raw);
		} catch {
			if (this.alive) {
				this.setState({ error: this.t('gen_error') });
			}
		}
	}

	async componentDidMount(): Promise<void> {
		await super.componentDidMount();
		void this.refresh();
		this.timer = setInterval(() => {
			void this.refresh();
		}, 5000);
	}

	componentWillUnmount(): void {
		this.alive = false;
		if (this.timer) {
			clearInterval(this.timer);
			this.timer = null;
		}
	}

	async startGenerate(): Promise<void> {
		const sock = this.socket();
		if (!sock) {
			return;
		}
		this.setState({ sending: true, confirmOpen: false, error: '' });
		try {
			const raw = await sock.sendTo(this.instanceId(), 'generateNow', null);
			if (raw && typeof raw === 'object' && (raw as { error?: unknown }).error === 'forbidden') {
				this.setState({ sending: false, error: this.t('gen_forbidden') });
				return;
			}
			this.setState({ sending: false, running: true });
			void this.refresh();
		} catch {
			this.setState({ sending: false, error: this.t('gen_error') });
		}
	}

	renderItem(_error: string, disabled: boolean): React.JSX.Element {
		const never = !this.state.lastGeneration;
		return (
			<Stack
				spacing={1.5}
				sx={widgetPanelSx}
			>
				<Typography
					variant="body2"
					color="text.secondary"
				>
					{this.t('gen_hint')}
				</Typography>
				<Chip
					size="small"
					color={this.state.running ? 'warning' : never ? 'default' : 'success'}
					label={
						this.state.running
							? this.t('gen_status_running')
							: never
								? this.t('gen_status_never')
								: this.t('gen_status_idle')
					}
					sx={{ alignSelf: 'flex-start' }}
				/>
				{this.state.lastGeneration ? (
					<Typography variant="body2">
						{this.t('gen_status_last')}: {this.state.lastGeneration}
						{this.state.lastTrigger ? ` (${this.state.lastTrigger})` : ''}
					</Typography>
				) : null}
				{this.state.lastGeneration ? (
					<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2 }}>
						{this.state.htmlUrlAdmin ? (
							<Link
								href={this.state.htmlUrlAdmin}
								target="_blank"
								rel="noreferrer"
							>
								{this.t('gen_open_admin')}
							</Link>
						) : null}
						{this.state.htmlUrlUser ? (
							<Link
								href={this.state.htmlUrlUser}
								target="_blank"
								rel="noreferrer"
							>
								{this.t('gen_open_user')}
							</Link>
						) : null}
						{asFlag(ConfigGeneric.getValue(this.props.data, 'onboardingHtmlEnabled'), true) &&
						this.state.htmlUrlOnboarding ? (
							<Link
								href={this.state.htmlUrlOnboarding}
								target="_blank"
								rel="noreferrer"
							>
								{this.t('gen_open_guest')}
							</Link>
						) : null}
					</Box>
				) : null}
				{this.state.nextGeneration ? (
					<Typography variant="body2">
						{this.t('gen_status_next')}: {this.state.nextGeneration}
					</Typography>
				) : null}
				{this.state.error ? (
					<Typography
						variant="body2"
						color="error"
					>
						{this.state.error}
					</Typography>
				) : null}
				<Button
					variant="contained"
					disabled={disabled || this.state.sending || this.state.running || !this.props.alive}
					onClick={() => this.setState({ confirmOpen: true })}
				>
					{this.t('gen_btn')}
				</Button>
				<Dialog
					open={this.state.confirmOpen}
					onClose={() => this.setState({ confirmOpen: false })}
				>
					<DialogTitle>{this.t('gen_confirm_title')}</DialogTitle>
					<DialogContent>
						<Typography>{this.t('gen_confirm_text')}</Typography>
					</DialogContent>
					<DialogActions>
						<Button onClick={() => this.setState({ confirmOpen: false })}>
							{this.t('gen_confirm_cancel')}
						</Button>
						<Button
							variant="contained"
							onClick={() => {
								void this.startGenerate();
							}}
						>
							{this.t('gen_confirm_ok')}
						</Button>
					</DialogActions>
				</Dialog>
			</Stack>
		);
	}
}
