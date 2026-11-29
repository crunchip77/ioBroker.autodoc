import type React from 'react';
import { FormControlLabel, Stack, Switch, Typography } from '@mui/material';
import { ConfigGeneric, type ConfigGenericProps, type ConfigGenericState } from '@iobroker/json-config';

import NativeTextField from './NativeTextField';
import { asFlag, asText } from './widgetForm';
import { widgetPanelSx } from './widgetChrome';
import { widgetT } from './widgetI18n';

/**
 * jsonConfig-Custom: Tab Benachrichtigungen.
 */
export default class NotifySettings extends ConfigGeneric<ConfigGenericProps, ConfigGenericState> {
	t(key: string): string {
		return widgetT(this.props.oContext, key);
	}

	renderItem(_error: string, disabled: boolean): React.JSX.Element {
		const on = asFlag(ConfigGeneric.getValue(this.props.data, 'notifyEnabled'), false);
		return (
			<Stack
				spacing={1.5}
				sx={widgetPanelSx}
			>
				<Typography variant="subtitle1">{this.t('ntf_title')}</Typography>
				<Typography
					variant="body2"
					color="text.secondary"
				>
					{this.t('ntf_intro')}
				</Typography>
				<FormControlLabel
					control={
						<Switch
							checked={on}
							disabled={disabled}
							onChange={event => {
								void this.onChange('notifyEnabled', event.target.checked);
							}}
						/>
					}
					label={this.t('ntf_on')}
				/>
				{on ? (
					<>
						<Stack
							direction={{ xs: 'column', sm: 'row' }}
							spacing={1.5}
						>
							<NativeTextField
								size="small"
								label={this.t('ntf_instance')}
								helperText={this.t('ntf_instance_help')}
								disabled={disabled}
								value={asText(ConfigGeneric.getValue(this.props.data, 'notifyInstance'))}
								onValueChange={value => {
									void this.onChange('notifyInstance', value);
								}}
								sx={{ flex: 1 }}
							/>
							<NativeTextField
								size="small"
								label={this.t('ntf_target')}
								helperText={this.t('ntf_target_help')}
								disabled={disabled}
								value={asText(ConfigGeneric.getValue(this.props.data, 'notifyTarget'))}
								onValueChange={value => {
									void this.onChange('notifyTarget', value);
								}}
								sx={{ flex: 1 }}
							/>
						</Stack>
						<NativeTextField
							size="small"
							multiline
							minRows={2}
							label={this.t('ntf_message')}
							helperText={this.t('ntf_message_help')}
							disabled={disabled}
							value={asText(ConfigGeneric.getValue(this.props.data, 'notifyMessage'))}
							onValueChange={value => {
								void this.onChange('notifyMessage', value);
							}}
						/>
					</>
				) : null}
			</Stack>
		);
	}
}
