import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './locales/en.json';
import lg from './locales/lg.json';

export const supportedLanguages = ['en', 'lg'] as const;
export type SupportedLanguage = (typeof supportedLanguages)[number];

function getInitialLanguage(): SupportedLanguage {
  const saved = localStorage.getItem('broileros.language');
  return saved === 'lg' ? 'lg' : 'en';
}

void i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    lg: { translation: lg },
  },
  lng: getInitialLanguage(),
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
  returnNull: false,
});

export function changeLanguage(language: SupportedLanguage): void {
  localStorage.setItem('broileros.language', language);
  void i18n.changeLanguage(language);
}

export default i18n;
