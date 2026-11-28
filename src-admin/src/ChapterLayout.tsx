import type React from 'react';
import { Checkbox, IconButton, List, ListItem, ListItemText, Stack, Typography } from '@mui/material';
import ArrowDownward from '@mui/icons-material/ArrowDownward';
import ArrowUpward from '@mui/icons-material/ArrowUpward';
import DragIndicator from '@mui/icons-material/DragIndicator';
import { ConfigGeneric, type ConfigGenericProps, type ConfigGenericState } from '@iobroker/json-config';

import catalog from '../../lib/chapterCatalog.json';
import layout from '../../lib/chapterLayoutState.js';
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

function asProfile(raw: unknown): Profile {
	if (raw === 'user' || raw === 'onboarding' || raw === 'admin') {
		return raw;
	}
	return 'admin';
}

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
		const schema = this.props.schema as { profile?: unknown };
		return asProfile(schema && schema.profile);
	}

	hiddenAttr(): string {
		const schema = this.props.schema as { hiddenAttr?: unknown };
		if (typeof schema.hiddenAttr === 'string' && schema.hiddenAttr) {
			return schema.hiddenAttr;
		}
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
		void this.onChange(this.props.attr, JSON.stringify(order));
		void this.onChange(this.hiddenAttr(), JSON.stringify([...hidden]));
	}

	renderItem(_error: string, disabled: boolean): React.JSX.Element {
		const order = this.order();
		const hidden = this.hiddenSet();
		const last = order.length - 1;

		return (
			<Stack
				spacing={1}
				sx={{ width: '100%' }}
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
								draggable={!disabled}
								onDragStart={() => {
									this.dragFrom = index;
								}}
								onDragOver={event => {
									event.preventDefault();
								}}
								onDrop={() => {
									if (this.dragFrom < 0) {
										return;
									}
									this.write(moveItemTo(order, this.dragFrom, index), hidden);
									this.dragFrom = -1;
								}}
								sx={{
									borderBottom: '1px solid',
									borderColor: 'divider',
									opacity: visible ? 1 : 0.55,
									cursor: disabled ? 'default' : 'grab',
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
								<DragIndicator
									fontSize="small"
									sx={{ mr: 1, color: 'text.disabled' }}
								/>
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
