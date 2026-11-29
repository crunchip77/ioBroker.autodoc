import type { SxProps, Theme } from '@mui/material/styles';

/** Gemeinsames Aussehen der Custom-Widgets — eine Karte, kein jsonConfig-Tabellenlook. */
export const widgetPanelSx: SxProps<Theme> = {
	width: '100%',
	minWidth: 0,
	border: '1px solid',
	borderColor: 'divider',
	borderRadius: 2,
	p: 2,
	bgcolor: 'background.paper',
};

export const widgetRowSx: SxProps<Theme> = {
	border: '1px solid',
	borderColor: 'divider',
	borderRadius: 2,
	p: 1.5,
	bgcolor: 'action.hover',
};

export const widgetAddSx: SxProps<Theme> = {
	borderStyle: 'dashed',
	justifyContent: 'flex-start',
	textTransform: 'none',
	py: 1.25,
};
