import type { SxProps, Theme } from '@mui/material/styles';

/** Dunkles Admin: Labels/Hilfetext von outlined-Feldern sonst fast unsichtbar. */
export function fieldContrastSx(theme: Theme): SxProps<Theme> {
	if (theme.palette.mode !== 'dark') {
		return {};
	}
	return {
		'& .MuiInputLabel-root': { color: theme.palette.text.primary, opacity: 0.78 },
		'& .MuiInputLabel-root.Mui-focused': { opacity: 1 },
		'& .MuiFormHelperText-root': { color: theme.palette.text.primary, opacity: 0.62 },
		'& .MuiOutlinedInput-notchedOutline': { borderColor: 'rgba(255,255,255,0.32)' },
		'& .MuiFilledInput-root': { backgroundColor: 'rgba(255,255,255,0.09)' },
	};
}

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
