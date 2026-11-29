import type React from 'react';
import { Box, Link, Stack, Tab, Tabs, Typography } from '@mui/material';
import { ConfigGeneric, type ConfigGenericProps, type ConfigGenericState } from '@iobroker/json-config';

import AdvancedSettings from './AdvancedSettings';
import AiSettings from './AiSettings';
import BasicSettings from './BasicSettings';
import ChapterLayout from './ChapterLayout';
import CustomDocSections from './CustomDocSections';
import ForumCard from './ForumCard';
import GenerateStatus from './GenerateStatus';
import HtmlAppearance from './HtmlAppearance';
import HtmlStyling from './HtmlStyling';
import ManualDocs from './ManualDocs';
import NotesTable from './NotesTable';
import NotifySettings from './NotifySettings';
import { widgetT } from './widgetI18n';

type TabId = 'basic' | 'manual' | 'advanced' | 'layout' | 'notify' | 'ai';

type ShellState = ConfigGenericState & { tab: TabId };

const TABS: TabId[] = ['basic', 'manual', 'advanced', 'layout', 'notify', 'ai'];

const README_JSON = 'https://github.com/crunchip77/ioBroker.autodoc/blob/main/README.md#json-cookbook-snippets';
const README_CSS = 'https://github.com/crunchip77/ioBroker.autodoc/blob/main/README.md#html-custom-css-examples';
const WIKI_CHAPTERS =
	'https://github.com/crunchip77/ioBroker.autodoc/blob/main/docs/user-guide/README.de.md#wiki-admin-json-cookbook';
const WIKI_SECTIONS =
	'https://github.com/crunchip77/ioBroker.autodoc/blob/main/docs/user-guide/README.de.md#wiki-step4-custom-sections-json';

/**
 * Schema für verschachtelte jsonConfig-Widgets: ohne eigenes schema malt ConfigGeneric nichts.
 */
function childSchema(label: string): ConfigGenericProps['schema'] {
	return {
		type: 'custom',
		i18n: true,
		url: 'custom/customComponents.11.js',
		name: 'AutodocSet11/Components/InstanceConfig',
		guiApi: 2,
		label,
		newLine: true,
		xs: 12,
		sm: 12,
		md: 12,
		lg: 12,
		xl: 12,
	};
}

function childProps(parent: ConfigGenericProps, attr: string, label: string): ConfigGenericProps {
	return {
		...parent,
		attr,
		schema: childSchema(label),
	};
}

/**
 * Eine React-Instanzseite: dieselben Tabs wie bisher jsonConfig, ein native-Datenobjekt.
 */
export default class InstanceConfig extends ConfigGeneric<ConfigGenericProps, ShellState> {
	constructor(props: ConfigGenericProps) {
		super(props);
		this.state = { ...this.state, tab: 'basic' };
	}

	t(key: string): string {
		return widgetT(this.props.oContext, key);
	}

	wrap(attr: string, label: string, Child: React.ComponentType<ConfigGenericProps>): React.JSX.Element {
		const C = Child;
		return (
			<C
				{...childProps(this.props, attr, label)}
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

	panelBasic(disabled: boolean): React.JSX.Element {
		void disabled;
		return (
			<Stack spacing={2}>
				{this.wrap('_basicSettings', this.t('inst_tab_basic'), BasicSettings)}
				{this.wrap('_generateStatus', this.t('gen_btn'), GenerateStatus)}
				{this.wrap('_forumCard', this.t('inst_tab_basic'), ForumCard)}
			</Stack>
		);
	}

	panelManual(): React.JSX.Element {
		return (
			<Stack spacing={2}>
				{this.wrap('_manualDocs', this.t('inst_tab_manual'), ManualDocs)}
				{this.header('man_section_quick')}
				{this.wrap('troubleshootLines', this.t('man_section_quick'), NotesTable)}
				{this.header('notes_key_adapter')}
				{this.wrap('adapterNotes', this.t('notes_key_adapter'), NotesTable)}
				{this.header('notes_key_room')}
				{this.wrap('roomNotes', this.t('notes_key_room'), NotesTable)}
				{this.header('inst_hide_onboarding')}
				<Typography
					variant="body2"
					color="text.secondary"
				>
					{this.t('inst_hide_onboarding_help')}
				</Typography>
				{this.wrap('onboardingHideRooms', this.t('inst_hide_onboarding'), NotesTable)}
				{this.wrap('onboardingHideAdapters', this.t('inst_hide_onboarding'), NotesTable)}
				{this.header('inst_hide_user')}
				<Typography
					variant="body2"
					color="text.secondary"
				>
					{this.t('inst_hide_user_help')}
				</Typography>
				{this.wrap('userHideRooms', this.t('inst_hide_user'), NotesTable)}
				{this.wrap('userHideAdapters', this.t('inst_hide_user'), NotesTable)}
			</Stack>
		);
	}

	panelAdvanced(): React.JSX.Element {
		return this.wrap('_advancedSettings', this.t('inst_tab_advanced'), AdvancedSettings);
	}

	panelLayout(): React.JSX.Element {
		return (
			<Stack spacing={2}>
				{this.wrap('_htmlAppearance', this.t('inst_tab_layout'), HtmlAppearance)}
				{this.docLink(README_JSON, 'inst_link_json')}
				{this.docLink(WIKI_CHAPTERS, 'inst_link_wiki_chapters')}
				{this.header('inst_chapters_admin')}
				{this.wrap('adminChapterOrderJson', this.t('inst_chapters_admin'), ChapterLayout)}
				{this.header('inst_chapters_user')}
				{this.wrap('userChapterOrderJson', this.t('inst_chapters_user'), ChapterLayout)}
				{this.header('inst_chapters_onboarding')}
				{this.wrap('onboardingChapterOrderJson', this.t('inst_chapters_onboarding'), ChapterLayout)}
				{this.header('inst_custom_sections')}
				{this.docLink(WIKI_SECTIONS, 'inst_link_wiki_sections')}
				{this.wrap('customDocSectionsJson', this.t('inst_custom_sections'), CustomDocSections)}
				{this.header('inst_styling')}
				{this.wrap('_htmlStyling', this.t('inst_styling'), HtmlStyling)}
				{this.docLink(README_CSS, 'inst_link_css')}
			</Stack>
		);
	}

	panelNotify(): React.JSX.Element {
		return this.wrap('_notifySettings', this.t('inst_tab_notify'), NotifySettings);
	}

	panelAi(): React.JSX.Element {
		return this.wrap('_aiSettings', this.t('inst_tab_ai'), AiSettings);
	}

	renderItem(_error: string, disabled: boolean): React.JSX.Element {
		const tab = this.state.tab;
		return (
			<Stack
				spacing={1}
				sx={{ width: '100%' }}
			>
				<Tabs
					value={tab}
					onChange={(_event, next: TabId) => this.setState({ tab: next })}
					variant="scrollable"
					scrollButtons="auto"
				>
					{TABS.map(id => (
						<Tab
							key={id}
							value={id}
							label={this.t(`inst_tab_${id}`)}
							disabled={disabled}
						/>
					))}
				</Tabs>
				<Box sx={{ pt: 1 }}>
					{tab === 'basic' ? this.panelBasic(disabled) : null}
					{tab === 'manual' ? this.panelManual() : null}
					{tab === 'advanced' ? this.panelAdvanced() : null}
					{tab === 'layout' ? this.panelLayout() : null}
					{tab === 'notify' ? this.panelNotify() : null}
					{tab === 'ai' ? this.panelAi() : null}
				</Box>
			</Stack>
		);
	}
}
