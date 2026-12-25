import i18next, { type Resource } from 'i18next'
import LanguageDetector from 'i18next-browser-languagedetector'
import { initReactI18next } from 'react-i18next'

export const locales = {
  de: 'Deutsch',
  en: 'English',
  es: 'Español',
  fr: 'Français',
  hi: 'हिन्दी',
  id: 'Bahasa Indonesia',
  pt: 'Português',
  ru: 'Русский',
  zh: '中文',
  ja: '日本語',
  ko: '한국어',
} as const
export type Locale = keyof typeof locales

const messages = import.meta.glob<{ default: Record<string, unknown> }>('../locales/*/index.js', {
  eager: true,
})
const supplements = import.meta.glob<{ default: Record<string, string> }>(
  '../locales/*/react.json',
  { eager: true },
)
const resources: Resource = Object.fromEntries(
  Object.keys(locales).map((locale) => {
    const extra = supplements[`../locales/${locale}/react.json`]?.default ?? {}
    const legacy = messages[`../locales/${locale}/index.js`].default
    // Preserve nested keys such as user.logout when a supplement has a flat "user" label.
    return [locale, { translation: { ...extra, ...legacy, react: extra } }]
  }),
)

function updateDocumentLanguage() {
  document.documentElement.lang = i18next.resolvedLanguage ?? 'en'
}

i18next.on('languageChanged', updateDocumentLanguage)
void i18next
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    supportedLngs: Object.keys(locales),
    fallbackLng: 'en',
    load: 'languageOnly',
    initAsync: false,
    returnEmptyString: false,
    detection: {
      order: ['localStorage', 'cookie', 'navigator'],
      lookupLocalStorage: 'doccano.locale',
      lookupCookie: 'i18n_redirected',
      caches: ['localStorage'],
    },
    interpolation: { prefix: '{', suffix: '}', escapeValue: false },
  })
