import de from './i18n/de.json';
import en from './i18n/en.json';
import es from './i18n/es.json';
import fr from './i18n/fr.json';
import it from './i18n/it.json';
import nl from './i18n/nl.json';
import pl from './i18n/pl.json';
import pt from './i18n/pt.json';
import ru from './i18n/ru.json';
import uk from './i18n/uk.json';
import zhCn from './i18n/zh-cn.json';

/**
 * Erst das Widget-Wörterbuch, dann Admin `oContext.t` (admin/i18n).
 * copy-admin-custom.js schreibt dieselben Widget-Keys nach admin/i18n,
 * damit jsonConfig und Custom-Widgets nicht auseinanderlaufen.
 */
const DICTS: Record<string, Record<string, string>> = {
	de,
	en,
	es,
	fr,
	it,
	nl,
	pl,
	pt,
	ru,
	uk,
	'zh-cn': zhCn,
	zh: zhCn,
};

function langFrom(oContext: unknown): string {
	const ctx = oContext as {
		lang?: string;
		language?: string;
		systemConfig?: { language?: string; common?: { language?: string } };
	};
	const raw =
		(ctx && ctx.lang) ||
		(ctx && ctx.language) ||
		(ctx && ctx.systemConfig && ctx.systemConfig.language) ||
		(ctx && ctx.systemConfig && ctx.systemConfig.common && ctx.systemConfig.common.language) ||
		'';
	const two = String(raw).toLowerCase();
	if (two.startsWith('zh')) {
		return 'zh-cn';
	}
	return two.slice(0, 2) || 'en';
}

export function widgetT(oContext: unknown, key: string): string {
	const lang = langFrom(oContext);
	const dict = DICTS[lang] || DICTS.en;
	if (dict[key]) {
		return dict[key];
	}
	const ctx = oContext as { t?: (k: string) => string };
	if (ctx && typeof ctx.t === 'function') {
		const fromAdmin = ctx.t(key);
		if (fromAdmin && fromAdmin !== key) {
			return fromAdmin;
		}
	}
	return DICTS.en[key] || key;
}
