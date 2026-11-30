import type React from 'react';
import {
	Accordion,
	AccordionDetails,
	AccordionSummary,
	Box,
	FormControlLabel,
	Link,
	Stack,
	Switch,
	Tab,
	Tabs,
	Typography,
} from '@mui/material';
import ExpandMore from '@mui/icons-material/ExpandMore';
import { ConfigGeneric, type ConfigGenericProps, type ConfigGenericState } from '@iobroker/json-config';

import AdvancedSettings from './AdvancedSettings';
import AiSettings from './AiSettings';
import BasicSettings from './BasicSettings';
import ChapterLayout from './ChapterLayout';
import CustomDocSections from './CustomDocSections';
import ForumCard from './ForumCard';
import GenerateStatus from './GenerateStatus';
import HouseNotesSuggest from './HouseNotesSuggest';
import HtmlAppearance from './HtmlAppearance';
import HtmlStyling from './HtmlStyling';
import ManualDocs from './ManualDocs';
import NotesTable from './NotesTable';
import NotifySettings from './NotifySettings';
import { asFlag } from './widgetForm';
import { adminInheritSx } from './widgetChrome';
import { widgetT } from './widgetI18n';

/** Tabs nach Job, nicht nach internem Modul — PLAN Doku-Modell. */
type TabId = 'run' | 'house' | 'guest' | 'look' | 'extra';

type ShellState = ConfigGenericState & { tab: TabId };

const TABS: TabId[] = ['run', 'house', 'guest', 'look', 'extra'];

const README_JSON = 'https://github.com/crunchip77/ioBroker.autodoc/blob/main/README.md#json-cookbook-snippets';
const README_CSS = 'https://github.com/crunchip77/ioBroker.autodoc/blob/main/README.md#html-custom-css-examples';
const WIKI_CHAPTERS =
	'https://github.com/crunchip77/ioBroker.autodoc/blob/main/docs/user-guide/README.de.md#wiki-admin-json-cookbook';
const WIKI_SECTIONS =
	'https://github.com/crunchip77/ioBroker.autodoc/blob/main/docs/user-guide/README.de.md#wiki-step4-custom-sections-json';

/**
 * Ein festes Schema-Objekt: bei jedem Render ein neues würde ConfigGeneric neu einhängen
 * und den Cursor in Textfeldern ans Ende setzen.
 */
const CHILD_SCHEMA: ConfigGenericProps['schema'] = {
	type: 'custom',
	i18n: true,
	url: 'custom/customComponents.20.js',
	name: 'AutodocSet20/Components/InstanceConfig',
	guiApi: 2,
	newLine: true,
	xs: 12,
	sm: 12,
	md: 12,
	lg: 12,
	xl: 12,
};

function childProps(parent: ConfigGenericProps, attr: string): ConfigGenericProps {
	return {
		...parent,
		attr,
		schema: CHILD_SCHEMA,
	};
}

/**
 * Eine React-Instanzseite: Tabs nach Job, ein native-Datenobjekt.
 */
export default class InstanceConfig extends ConfigGeneric<ConfigGenericProps, ShellState> {
	constructor(props: ConfigGenericProps) {
		super(props);
		this.state = { ...this.state, tab: 'run' };
	}

	t(key: string): string {
		return widgetT(this.props.oContext, key);
	}

	wrap(attr: string, Child: React.ComponentType<ConfigGenericProps>): React.JSX.Element {
		const C = Child;
		return (
			<C
				{...childProps(this.props, attr)}
				key={attr}
			/>
		);
	}

	header(textKey: string): React.JSX.Element {
		return (
			<Typography
				variant="subtitle1"
				sx={{ mt: 1 }}
			>
				{this.t(textKey)}
			</Typography>
		);
	}

	docLink(href: string, labelKey: string): React.JSX.Element {
		return (
			<Link
				href={href}
				target="_blank"
				rel="noreferrer"
				variant="body2"
			>
				{this.t(labelKey)}
			</Link>
		);
	}

	panelRun(disabled: boolean): React.JSX.Element {
		void disabled;
		return (
			<Stack spacing={2}>
				<Typography variant="body2">{this.t('inst_run_intro')}</Typography>
				{this.wrap('_basicSettings', BasicSettings)}
				{this.wrap('_generateStatus', GenerateStatus)}
				<Accordion disableGutters>
					<AccordionSummary expandIcon={<ExpandMore />}>
						<Typography variant="subtitle2">{this.t('inst_run_more')}</Typography>
					</AccordionSummary>
					<AccordionDetails>
						<Stack spacing={2}>
							{this.wrap('_forumCard', ForumCard)}
							{this.wrap('_advancedSettings', AdvancedSettings)}
						</Stack>
					</AccordionDetails>
				</Accordion>
			</Stack>
		);
	}

	panelHouse(): React.JSX.Element {
		return (
			<Stack spacing={2}>
				<Typography variant="body2">{this.t('inst_house_intro')}</Typography>
				{this.wrap('_houseNotesSuggest', HouseNotesSuggest)}
				{this.wrap('_manualDocs', ManualDocs)}
				{this.header('man_section_quick')}
				{this.wrap('troubleshootLines', NotesTable)}
				{this.header('notes_key_adapter')}
				{this.wrap('adapterNotes', NotesTable)}
				{this.header('notes_key_room')}
				{this.wrap('roomNotes', NotesTable)}
				{this.header('notes_key_function')}
				{this.wrap('functionNotes', NotesTable)}
			</Stack>
		);
	}

	panelGuest(disabled: boolean): React.JSX.Element {
		const showScripts = asFlag(ConfigGeneric.getValue(this.props.data, 'onboardingGuestShowScriptNames'), false);
		return (
			<Stack spacing={2}>
				<Typography variant="body2">{this.t('inst_guest_intro')}</Typography>
				<FormControlLabel
					control={
						<Switch
							checked={showScripts}
							disabled={disabled}
							onChange={event => {
								void this.onChange('onboardingGuestShowScriptNames', event.target.checked);
							}}
						/>
					}
					label={this.t('man_guest_scripts')}
				/>
				<Typography
					variant="caption"
					color="text.secondary"
				>
					{this.t('man_guest_scripts_help')}
				</Typography>
				{this.header('inst_hide_onboarding')}
				<Typography variant="body2">{this.t('inst_hide_onboarding_help')}</Typography>
				{this.wrap('onboardingHideRooms', NotesTable)}
				{this.wrap('onboardingHideAdapters', NotesTable)}
				{this.header('inst_hide_user')}
				<Typography variant="body2">{this.t('inst_hide_user_help')}</Typography>
				{this.wrap('userHideRooms', NotesTable)}
				{this.wrap('userHideAdapters', NotesTable)}
				{this.header('inst_chapters_onboarding')}
				{this.wrap('onboardingChapterOrderJson', ChapterLayout)}
			</Stack>
		);
	}

	panelLook(): React.JSX.Element {
		return (
			<Stack spacing={2}>
				<Typography variant="body2">{this.t('inst_look_intro')}</Typography>
				{this.wrap('_htmlAppearance', HtmlAppearance)}
				{this.header('inst_styling')}
				{this.wrap('_htmlStyling', HtmlStyling)}
				{this.docLink(README_CSS, 'inst_link_css')}
				{this.docLink(README_JSON, 'inst_link_json')}
				{this.docLink(WIKI_CHAPTERS, 'inst_link_wiki_chapters')}
				{this.header('inst_chapters_admin')}
				{this.wrap('adminChapterOrderJson', ChapterLayout)}
				{this.header('inst_chapters_user')}
				{this.wrap('userChapterOrderJson', ChapterLayout)}
				{this.header('inst_custom_sections')}
				{this.docLink(WIKI_SECTIONS, 'inst_link_wiki_sections')}
				{this.wrap('customDocSectionsJson', CustomDocSections)}
			</Stack>
		);
	}

	panelExtra(): React.JSX.Element {
		return (
			<Stack spacing={2}>
				<Typography variant="body2">{this.t('inst_extra_intro')}</Typography>
				{this.wrap('_notifySettings', NotifySettings)}
				{this.wrap('_aiSettings', AiSettings)}
			</Stack>
		);
	}

	renderItem(_error: string, disabled: boolean): React.JSX.Element {
		const guestOn = asFlag(ConfigGeneric.getValue(this.props.data, 'onboardingHtmlEnabled'), true);
		const tabs = guestOn ? TABS : TABS.filter(id => id !== 'guest');
		const tab = this.state.tab === 'guest' && !guestOn ? 'run' : this.state.tab;
		return (
			<Stack
				spacing={1}
				sx={{ ...(adminInheritSx as object), width: '100%', minWidth: 0 }}
			>
				<Tabs
					value={tab}
					onChange={(_event, next: TabId) => this.setState({ tab: next })}
					variant="scrollable"
					scrollButtons="auto"
				>
					{tabs.map(id => (
						<Tab
							key={id}
							value={id}
							label={this.t(`inst_tab_${id}`)}
							disabled={disabled}
						/>
					))}
				</Tabs>
				<Box sx={{ pt: 1, minWidth: 0 }}>
					{tab === 'run' ? this.panelRun(disabled) : null}
					{tab === 'house' ? this.panelHouse() : null}
					{tab === 'guest' && guestOn ? this.panelGuest(disabled) : null}
					{tab === 'look' ? this.panelLook() : null}
					{tab === 'extra' ? this.panelExtra() : null}
				</Box>
			</Stack>
		);
	}
}
