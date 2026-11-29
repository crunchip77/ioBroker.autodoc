import type React from 'react';
import {
	Button,
	Dialog,
	DialogActions,
	DialogContent,
	DialogTitle,
	FormControl,
	FormControlLabel,
	InputLabel,
	MenuItem,
	Select,
	Stack,
	Switch,
	TextField,
	Typography,
} from '@mui/material';
import { ConfigGeneric, type ConfigGenericProps, type ConfigGenericState } from '@iobroker/json-config';

import NativeTextField from './NativeTextField';
import { asFlag, asNum, asText, clamp } from './widgetForm';
import { widgetPanelSx } from './widgetChrome';
import { widgetT } from './widgetI18n';

type AiState = ConfigGenericState & { confirmCancel: boolean };

type SocketSend = {
	sendTo: (instance: string, command: string, msg: unknown) => Promise<unknown>;
};

/**
 * jsonConfig-Custom: Tab KI.
 * Warum nur Aus|System-KI: Keys und Anbieter liegen in Admin → System → KI, nicht in autodoc.0.
 */
export default class AiSettings extends ConfigGeneric<ConfigGenericProps, AiState> {
	constructor(props: ConfigGenericProps) {
		super(props);
		this.state = { ...this.state, confirmCancel: false };
	}

	t(key: string): string {
		return widgetT(this.props.oContext, key);
	}

	/** Altes `manual` zählt als Aus — kein stilles system.ai. */
	credentialType(): 'none' | 'system' {
		const raw = ConfigGeneric.getValue(this.props.data, 'aiCredentialType');
		return raw === 'system' ? 'system' : 'none';
	}

	instanceId(): string {
		const ctx = this.props.oContext;
		return `${ctx.adapterName}.${ctx.instance}`;
	}

	async cancelScripts(): Promise<void> {
		const sock = this.props.oContext.socket as unknown as SocketSend | undefined;
		if (!sock || typeof sock.sendTo !== 'function') {
			return;
		}
		this.setState({ confirmCancel: false });
		await sock.sendTo(this.instanceId(), 'cancelScriptSourceAi', null);
	}

	renderItem(_error: string, disabled: boolean): React.JSX.Element {
		const cred = this.credentialType();
		const on = cred === 'system';
		const scripts = asFlag(ConfigGeneric.getValue(this.props.data, 'aiAnalyzeScriptSources'), false);

		return (
			<Stack
				spacing={2}
				sx={{ width: '100%' }}
			>
				<Stack
					spacing={1.5}
					sx={widgetPanelSx}
				>
					<Typography variant="subtitle1">{this.t('ai_title')}</Typography>
					<Typography
						variant="body2"
						color="text.secondary"
					>
						{this.t('ai_intro')}
					</Typography>
					<Typography
						variant="body2"
						color="warning.main"
					>
						{this.t('ai_privacy')}
					</Typography>
					<FormControl
						size="small"
						sx={{ maxWidth: 480 }}
					>
						<InputLabel>{this.t('ai_cred')}</InputLabel>
						<Select
							label={this.t('ai_cred')}
							disabled={disabled}
							value={cred}
							onChange={event => {
								void this.onChange('aiCredentialType', event.target.value);
							}}
						>
							<MenuItem value="none">{this.t('ai_prov_none')}</MenuItem>
							<MenuItem value="system">{this.t('ai_cred_system')}</MenuItem>
						</Select>
					</FormControl>
					{on ? (
						<Typography
							variant="body2"
							color="text.secondary"
						>
							{this.t('ai_cred_system_help')}
						</Typography>
					) : null}
					{on ? (
						<Stack
							direction="row"
							sx={{ flexWrap: 'wrap', gap: 1.5 }}
						>
							<NativeTextField
								size="small"
								label={this.t('ai_model')}
								helperText={this.t('ai_model_help')}
								disabled={disabled}
								value={asText(ConfigGeneric.getValue(this.props.data, 'aiModel'))}
								onValueChange={value => {
									void this.onChange('aiModel', value);
								}}
								sx={{ flex: '1 1 220px' }}
							/>
							<NativeTextField
								size="small"
								label={this.t('ai_timeout')}
								helperText={this.t('ai_timeout_help')}
								disabled={disabled}
								value={asText(ConfigGeneric.getValue(this.props.data, 'aiRequestTimeoutSeconds'))}
								onValueChange={value => {
									void this.onChange('aiRequestTimeoutSeconds', value);
								}}
								sx={{ flex: '1 1 180px' }}
							/>
						</Stack>
					) : null}
				</Stack>
				{on ? (
					<Stack
						spacing={1.5}
						sx={widgetPanelSx}
					>
						<Typography variant="subtitle1">{this.t('ai_section_hints')}</Typography>
						<NativeTextField
							size="small"
							multiline
							minRows={5}
							label={this.t('ai_hints')}
							helperText={this.t('ai_hints_help')}
							disabled={disabled}
							value={asText(ConfigGeneric.getValue(this.props.data, 'aiOwnerHints'))}
							onValueChange={value => {
								void this.onChange('aiOwnerHints', value);
							}}
						/>
						<Stack
							direction="row"
							sx={{ flexWrap: 'wrap', gap: 1.5 }}
						>
							<NativeTextField
								size="small"
								label={this.t('ai_temp_user')}
								helperText={this.t('ai_temp_user_help')}
								disabled={disabled}
								value={asText(ConfigGeneric.getValue(this.props.data, 'aiTemperatureUser'))}
								onValueChange={value => {
									void this.onChange('aiTemperatureUser', value);
								}}
								sx={{ flex: '1 1 200px' }}
							/>
							<NativeTextField
								size="small"
								label={this.t('ai_temp_onb')}
								helperText={this.t('ai_temp_onb_help')}
								disabled={disabled}
								value={asText(ConfigGeneric.getValue(this.props.data, 'aiTemperatureOnboarding'))}
								onValueChange={value => {
									void this.onChange('aiTemperatureOnboarding', value);
								}}
								sx={{ flex: '1 1 200px' }}
							/>
						</Stack>
					</Stack>
				) : null}
				{on ? (
					<Stack
						spacing={1.5}
						sx={widgetPanelSx}
					>
						<Typography variant="subtitle1">{this.t('ai_section_scripts')}</Typography>
						<FormControlLabel
							control={
								<Switch
									checked={scripts}
									disabled={disabled}
									onChange={event => {
										void this.onChange('aiAnalyzeScriptSources', event.target.checked);
									}}
								/>
							}
							label={this.t('ai_scripts_on')}
						/>
						<Typography
							variant="caption"
							color="text.secondary"
						>
							{this.t('ai_scripts_help')}
						</Typography>
						{scripts ? (
							<>
								<TextField
									size="small"
									type="number"
									label={this.t('ai_scripts_chars')}
									helperText={this.t('ai_scripts_chars_help')}
									disabled={disabled}
									value={asNum(
										ConfigGeneric.getValue(this.props.data, 'aiMaxScriptCharsForAi'),
										12000,
									)}
									onChange={event => {
										const n = Number(event.target.value);
										void this.onChange(
											'aiMaxScriptCharsForAi',
											Number.isFinite(n) ? clamp(n, 2000, 100000) : 12000,
										);
									}}
									slotProps={{ htmlInput: { min: 2000, max: 100000 } }}
									sx={{ maxWidth: 320 }}
								/>
								<Button
									size="small"
									variant="outlined"
									color="warning"
									disabled={disabled}
									onClick={() => this.setState({ confirmCancel: true })}
									sx={{ alignSelf: 'flex-start', textTransform: 'none' }}
								>
									{this.t('ai_cancel')}
								</Button>
							</>
						) : null}
					</Stack>
				) : null}
				<Dialog
					open={this.state.confirmCancel}
					onClose={() => this.setState({ confirmCancel: false })}
				>
					<DialogTitle>{this.t('ai_cancel_title')}</DialogTitle>
					<DialogContent>
						<Typography>{this.t('ai_cancel_text')}</Typography>
					</DialogContent>
					<DialogActions>
						<Button onClick={() => this.setState({ confirmCancel: false })}>
							{this.t('ai_cancel_back')}
						</Button>
						<Button
							color="warning"
							variant="contained"
							onClick={() => {
								void this.cancelScripts();
							}}
						>
							{this.t('ai_cancel_ok')}
						</Button>
					</DialogActions>
				</Dialog>
			</Stack>
		);
	}
}
