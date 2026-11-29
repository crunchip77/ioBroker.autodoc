import type { SxProps, Theme } from '@mui/material/styles';

/**
 * Karten ohne MUI-paper/hover-Farben.
 * Warum: Adapter-MUI kennt Admins Palette nicht — paper wird nach Hell→Dunkel schwarz,
 * text.primary/secondary oft unleserlich. inherit = Admin-Hintergrund und -Schrift.
 */
export const widgetPanelSx: SxProps<Theme> = {
	width: '100%',
	minWidth: 0,
	border: '1px solid rgba(128,128,128,0.35)',
	borderRadius: 2,
	p: 2,
	bgcolor: 'transparent',
	color: 'inherit',
};

export const widgetRowSx: SxProps<Theme> = {
	border: '1px solid rgba(128,128,128,0.35)',
	borderRadius: 2,
	p: 1.5,
	bgcolor: 'transparent',
	color: 'inherit',
};

export const widgetAddSx: SxProps<Theme> = {
	borderStyle: 'dashed',
	justifyContent: 'flex-start',
	textTransform: 'none',
	py: 1.25,
};

/**
 * Adapter-MUI hat ein eigenes Default-Theme (hell, schwarze Schrift, paper oft #000 nach Wechsel).
 * Warum !important: MUI setzt color auf dem Element selbst — Nachfahren-CSS ohne !important verliert.
 */
export const adminInheritSx: SxProps<Theme> = {
	color: 'inherit',
	bgcolor: 'transparent',
	backgroundColor: 'transparent',
	'& .MuiPaper-root, & .MuiAccordion-root': {
		bgcolor: 'transparent !important',
		backgroundImage: 'none',
		color: 'inherit !important',
	},
	'& .MuiTypography-root, & .MuiFormHelperText-root, & .MuiInputLabel-root, & .MuiInputBase-root, & .MuiInput-root, & .MuiInputBase-input, & .MuiFormControlLabel-label, & .MuiTab-root, & .MuiButton-root, & .MuiSelect-select, & .MuiIconButton-root':
		{
			color: 'inherit !important',
		},
	'& .MuiFormHelperText-root, & .MuiInputLabel-root, & .MuiTypography-body2, & .MuiTypography-caption': {
		opacity: 0.72,
	},
	'& .MuiInput-underline:before, & .MuiInput-underline:hover:not(.Mui-disabled):before': {
		borderBottomColor: 'currentColor !important',
	},
	'& .MuiOutlinedInput-notchedOutline': {
		borderColor: 'currentColor !important',
		opacity: 0.35,
	},
	'& .MuiTabs-indicator': {
		backgroundColor: 'currentColor',
	},
};
