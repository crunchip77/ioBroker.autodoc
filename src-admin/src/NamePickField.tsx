import type React from 'react';
import { useRef, useState } from 'react';
import Autocomplete, { createFilterOptions } from '@mui/material/Autocomplete';
import TextField, { type TextFieldProps } from '@mui/material/TextField';

const startFilter = createFilterOptions<string>({
	matchFrom: 'start',
	stringify: option => option,
});

type Props = Omit<TextFieldProps, 'value' | 'onChange'> & {
	value: string;
	options: string[];
	onValueChange: (value: string) => void;
	/** Hide-Chips: Enter übernimmt den getippten Namen. */
	onEnter?: () => void;
	/** Hide-Chips: Klick auf einen Vorschlag übernimmt sofort. */
	onPick?: (value: string) => void;
};

/**
 * Namensfeld mit Type-ahead.
 * Warum Autocomplete statt extra-Menü: die ersten Buchstaben filtern die ioBroker-Namen
 * (gleicher Wortlaut wie Generate). Freitext bleibt, falls die Liste fehlt oder ein Name neu ist.
 * Lokaler inputValue wie NativeTextField, sonst springt der Cursor beim jsonConfig-Clone.
 */
export default function NamePickField(props: Props): React.JSX.Element {
	const { value, options, onValueChange, onEnter, onPick, variant, sx, placeholder, disabled, ...rest } = props;
	const [local, setLocal] = useState(value);
	const prevTyped = useRef(value);

	if (value !== local && value !== prevTyped.current) {
		setLocal(value);
		prevTyped.current = value;
	}

	const setBoth = (next: string): void => {
		prevTyped.current = local;
		setLocal(next);
		onValueChange(next);
	};

	return (
		<Autocomplete
			freeSolo
			autoHighlight
			openOnFocus
			disablePortal
			disabled={disabled}
			options={options}
			filterOptions={startFilter}
			inputValue={local}
			onInputChange={(_event, next, reason) => {
				if (reason === 'reset') {
					return;
				}
				setBoth(next);
			}}
			onChange={(_event, next) => {
				const name = next == null ? '' : String(next);
				setBoth(name);
				if (name && onPick) {
					onPick(name);
				}
			}}
			slotProps={{
				popper: {
					sx: { zIndex: 20000 },
				},
				paper: {
					sx: {
						bgcolor: 'background.paper',
						backgroundImage: 'none',
						color: 'text.primary',
					},
				},
			}}
			renderInput={params => (
				<TextField
					{...params}
					{...rest}
					placeholder={placeholder}
					disabled={disabled}
					variant={variant ?? 'filled'}
					hiddenLabel
					size="small"
					onKeyDown={event => {
						if (event.key === 'Enter' && onEnter) {
							event.preventDefault();
							onEnter();
						}
					}}
				/>
			)}
			sx={{ color: 'inherit', ...(sx as object) }}
		/>
	);
}
