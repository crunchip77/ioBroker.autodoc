import type React from 'react';
import { Box, Checkbox, IconButton, List, ListItem, ListItemText, Stack, Typography } from '@mui/material';
import ArrowDownward from '@mui/icons-material/ArrowDownward';
import ArrowUpward from '@mui/icons-material/ArrowUpward';
import DragIndicator from '@mui/icons-material/DragIndicator';
import { ConfigGeneric, type ConfigGenericProps, type ConfigGenericState } from '@iobroker/json-config';

import catalog from '../../lib/chapterCatalog.json';
import layout from '../../lib/chapterLayoutState.js';
import { widgetPanelSx } from './widgetChrome';
import { widgetT } from './widgetI18n';

const { mergeVisibleOrder, moveItem, moveItemTo, parseIdArray } = layout;

type Profile = 'admin' | 'user' | 'onboarding';

const PROFILE_IDS: Record<Profile, string[]> = {
	admin: catalog.admin,
	user: catalog.user,
	onboarding: catalog.onboarding,
};

const HIDDEN_ATTR: Record<Profile, string> = {
	admin: 'adminHiddenChaptersJson',
	user: 'userHiddenChaptersJson',
	onboarding: 'onboardingHiddenChaptersJson',
};

/**
 * jsonConfig-Custom: Kapitel per Liste sortieren und ein-/ausblenden.
 * Speichert weiter die JSON-Strings in native (ein Schema, kein zweites Feld).
 */
export default class ChapterLayout extends ConfigGeneric<ConfigGenericProps, ConfigGenericState> {
	private dragFrom = -1;

	t(key: string): string {
		return widgetT(this.props.oContext, key);
	}

	profile(): Profile {
		const attr = this.props.attr || '';
		if (attr.startsWith('user')) {
			return 'user';
		}
		if (attr.startsWith('onboarding')) {
			return 'onboarding';
		}
		return 'admin';
	}

	hiddenAttr(): string {
		return HIDDEN_ATTR[this.profile()];
	}

	order(): string[] {
		const defaults = PROFILE_IDS[this.profile()];
		const raw = ConfigGeneric.getValue(this.props.data, this.props.attr);
		return mergeVisibleOrder(defaults, parseIdArray(raw));
	}

	hiddenSet(): Set<string> {
		const raw = ConfigGeneric.getValue(this.props.data, this.hiddenAttr());
		return new Set(parseIdArray(raw));
	}

	write(order: string[], hidden: Set<string>): void {
		// Ein Clone, beide Felder: zwei onChange hintereinander lesen noch das alte props.data
		// und der zweite überschreibt die neue Reihenfolge wieder.
		const data = JSON.parse(JSON.stringify(this.props.data || {})) as Record<string, unknown>;
		ConfigGeneric.setValue(data, this.props.attr, JSON.stringify(order));
		ConfigGeneric.setValue(data, this.hiddenAttr(), JSON.stringify([...hidden]));
		this.props.onChange(data);
	}

	renderItem(_error: string, disabled: boolean): React.JSX.Element {
		const order = this.order();
		const hidden = this.hiddenSet();
		const last = order.length - 1;

		return (
			<Stack
				spacing={1}
				sx={widgetPanelSx}
			>
				<Typography
					variant="body2"
					color="text.secondary"
				>
					{this.t('chapter_layout_hint')}
				</Typography>
				<List
					dense
					disablePadding
				>
					{order.map((id, index) => {
						const visible = !hidden.has(id);
						return (
							<ListItem
								key={id}
								onDragOver={event => {
									event.preventDefault();
									event.dataTransfer.dropEffect = 'move';
								}}
								onDrop={event => {
									event.preventDefault();
									const fromId = event.dataTransfer.getData('text/plain');
									const from = fromId ? order.indexOf(fromId) : this.dragFrom;
									this.dragFrom = -1;
									if (from < 0 || from === index) {
										return;
									}
									this.write(moveItemTo(order, from, index), hidden);
								}}
								sx={{
									borderBottom: '1px solid',
									borderColor: 'divider',
									opacity: visible ? 1 : 0.55,
								}}
								secondaryAction={
									<Stack
										direction="row"
										sx={{ alignItems: 'center' }}
									>
										<IconButton
											size="small"
											disabled={disabled || index === 0}
											aria-label={this.t('chapter_move_up')}
											onClick={() => this.write(moveItem(order, index, -1), hidden)}
										>
											<ArrowUpward fontSize="inherit" />
										</IconButton>
										<IconButton
											size="small"
											disabled={disabled || index === last}
											aria-label={this.t('chapter_move_down')}
											onClick={() => this.write(moveItem(order, index, 1), hidden)}
										>
											<ArrowDownward fontSize="inherit" />
										</IconButton>
									</Stack>
								}
							>
								<Box
									draggable={!disabled}
									onDragStart={event => {
										this.dragFrom = index;
										event.stopPropagation();
										event.dataTransfer.effectAllowed = 'move';
										event.dataTransfer.setData('text/plain', id);
									}}
									onDragEnd={() => {
										this.dragFrom = -1;
									}}
									sx={{
										display: 'flex',
										mr: 1,
										cursor: disabled ? 'default' : 'grab',
										color: 'text.disabled',
										'&:active': { cursor: disabled ? 'default' : 'grabbing' },
									}}
								>
									<DragIndicator fontSize="small" />
								</Box>
								<Checkbox
									edge="start"
									disabled={disabled}
									checked={visible}
									onChange={event => {
										const next = new Set(hidden);
										if (event.target.checked) {
											next.delete(id);
										} else {
											next.add(id);
										}
										this.write(order, next);
									}}
									slotProps={{ input: { 'aria-label': this.t('chapter_visible') } }}
								/>
								<ListItemText
									primary={this.t(`chapter_id_${id}`)}
									secondary={id}
								/>
							</ListItem>
						);
					})}
				</List>
			</Stack>
		);
	}
}
