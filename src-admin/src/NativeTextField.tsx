import type React from 'react';
import { useRef, useState } from 'react';
import TextField, { type TextFieldProps } from '@mui/material/TextField';
import { useTheme } from '@mui/material/styles';

import { fieldContrastSx } from './widgetChrome';

type Props = Omit<TextFieldProps, 'value' | 'onChange'> & {
	value: string;
	onValueChange: (value: string) => void;
};

/**
 * Textfeld mit lokalem Wert.
 * Warum: jsonConfig klont bei jedem Buchstaben das ganze native-Objekt.
 * Ein controlled TextField direkt auf props.data setzt den Cursor dann ans Ende.
 * Wie ConfigText: den Parent-Wert nur übernehmen, wenn er nicht vom eigenen Tippen kommt.
 *
 * @param props MUI-TextField plus native Wert/Callback
 */
export default function NativeTextField(props: Props): React.JSX.Element {
	const theme = useTheme();
	const { value, onValueChange, sx, variant, ...rest } = props;
	const [local, setLocal] = useState(value);
	const prevTyped = useRef(value);

	if (value !== local && value !== prevTyped.current) {
		setLocal(value);
		prevTyped.current = value;
	}

	return (
		<TextField
			{...rest}
			variant={variant ?? 'standard'}
			value={local}
			sx={[fieldContrastSx(theme), ...(sx ? [sx] : [])] as TextFieldProps['sx']}
			onChange={event => {
				const next = event.target.value;
				prevTyped.current = local;
				setLocal(next);
				onValueChange(next);
			}}
		/>
	);
}
