import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

// Import translations
import frTranslation from './locales/fr/translation.json';
import enTranslation from './locales/en/translation.json';

// The translations
const resources = {
  en: {
    translation: enTranslation
  },
  fr: {
    translation: frTranslation
  }
};

i18n
  .use(initReactI18next) // passes i18n down to react-i18next
  .init({
    resources,
    lng: "fr", // default language
    fallbackLng: "en", // fallback language

    interpolation: {
      escapeValue: false // react already safes from xss
    }
  });

export default i18n;