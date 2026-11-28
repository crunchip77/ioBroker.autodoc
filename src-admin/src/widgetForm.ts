/** Kleine Parser für native-Werte in den Custom-Widgets. */

export function asText(value: unknown): string {
	return typeof value === 'string' ? value : '';
}

export function asFlag(value: unknown, defaultOn: boolean): boolean {
	if (value === true) {
		return true;
	}
	if (value === false) {
		return false;
	}
	return defaultOn;
}

export function asNum(value: unknown, fallback: number): number {
	if (typeof value === 'number' && Number.isFinite(value)) {
		return value;
	}
	if (typeof value === 'string' && value.trim()) {
		const n = Number(value);
		if (Number.isFinite(n)) {
			return n;
		}
	}
	return fallback;
}

export function clamp(n: number, min: number, max: number): number {
	return Math.min(max, Math.max(min, n));
}
