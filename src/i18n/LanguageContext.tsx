import React, { createContext, useContext } from 'react';
import { SiteLanguageCode, TranslationKeys, t } from './translations';

interface LanguageContextValue {
  lang: SiteLanguageCode;
  tr: (key: keyof TranslationKeys) => string;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: 'en',
  tr: (key) => t('en', key),
});

export const LanguageProvider: React.FC<{
  language: SiteLanguageCode;
  children: React.ReactNode;
}> = ({ language, children }) => {
  const value: LanguageContextValue = {
    lang: language,
    tr: (key) => t(language, key),
  };
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export function useLanguage() {
  return useContext(LanguageContext);
}
