import { useCallback, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import type { Language } from '../types';
import { LOCALE_BY_LANGUAGE, pickPlural, translate } from './strings';

export function useI18n() {
  const { settings } = useApp();
  const language: Language = settings.language ?? 'pt';
  const locale = LOCALE_BY_LANGUAGE[language];
  const currency = settings.currency ?? 'MT';

  const t = useCallback(
    (key: string, vars?: Record<string, string | number>) => translate(language, key, vars),
    [language],
  );
  const tp = useCallback(
    (key: string, count: number, vars?: Record<string, string | number>) => pickPlural(language, key, count, vars),
    [language],
  );

  const greet = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return t('greet.morning');
    if (hour < 18) return t('greet.afternoon');
    return t('greet.evening');
  }, [t]);

  return { t, tp, language, locale, currency, greet };
}
