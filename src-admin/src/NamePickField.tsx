import type React from 'react';
import { Box, Chip } from '@mui/material';
import type { TextFieldProps } from '@mui/material/TextField';

import NativeTextField from './NativeTextField';

type Props = Omit<TextFieldProps, 'value' | 'onChange'> & {
	value: string;
	options: string[];
	onValueChange: (value: string) => void;
	/** Hide-Chips: Enter übernimmt den getippten Namen. */
	onEnter?: () => void;
	/** Hide-Chips: Klick auf einen Vorschlag übernimmt sofort. */
	onPick?: (value: string) => void;
};

function matchesFor(query: string, options: string[]): string[] {
	const q = query.trim().toLowerCase();
	if (!q) {
		return [];
	}
	const start = options.filter(name => name.toLowerCase().startsWith(q));
	if (start.length > 0) {
		return start.slice(0, 12);
	}
	return options.filter(name => name.toLowerCase().includes(q)).slice(0, 12);
}

/**
 * Namensfeld mit Type-ahead.
 * Warum keine Autocomplete-Dropdown: jsonConfig klont bei jedem Buchstaben das Formular,
 * die MUI-Liste schließt dann sofort (und liegt oft hinter dem Admin-Dialog).
 * Die Treffer liegen als Chips unter dem Feld — sichtbar, klickbar, Freitext bleibt.
 */
export default function NamePickField(props: Props): React.JSX.Element {
	const { value, options, onValueChange, onEnter, onPick, variant, sx, placeholder, disabled, ...rest } = props;
	const matches = matchesFor(value, options);

	const choose = (name: string): void => {
		onValueChange(name);
		if (onPick) {
			onPick(name);
		}
	};

	return (
		<Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75, minWidth: 0, ...(sx as object) }}>
			<NativeTextField
				{...rest}
				placeholder={placeholder}
				disabled={disabled}
				variant={variant ?? 'filled'}
				hiddenLabel
				size="small"
				value={value}
				onValueChange={onValueChange}
				onKeyDown={event => {
					if (event.key === 'Enter' && onEnter) {
						event.preventDefault();
						onEnter();
					}
				}}
				sx={{ width: '100%' }}
			/>
			{matches.length > 0 ? (
				<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
					{matches.map(name => (
						<Chip
							key={name}
							size="small"
							label={name}
							onClick={disabled ? undefined : () => choose(name)}
							sx={{ color: 'inherit' }}
						/>
					))}
				</Box>
			) : null}
		</Box>
	);
}
