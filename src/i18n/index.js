import en from './locales/en'
import zh from './locales/zh'
import { defaultLanguage, useLanguageStore } from '@/store/languageStore'

export const translations = { en, zh }

export const supportedLanguages = [
  { code: 'en', label: 'English' },
  { code: 'zh', label: '中文' }
]

function lookup(dictionary, key) {
  let value = dictionary
  for (const part of key.split('.')) {
    value = value?.[part]
    if (value === undefined) return undefined
  }
  return value
}

function translate(language, key, vars) {
  const dictionary = translations[language] || translations[defaultLanguage]
  let result = lookup(dictionary, key)
  if (result === undefined) {
    result = lookup(translations[defaultLanguage], key)
  }
  if (result === undefined) return key
  if (vars && typeof result === 'string') {
    for (const [name, value] of Object.entries(vars)) {
      result = result.replace(new RegExp(`\\{${name}\\}`, 'g'), String(value))
    }
  }
  return result
}

export function useTranslation() {
  const language = useLanguageStore((state) => state.language)
  const t = (key, vars) => translate(language, key, vars)
  return { t, language }
}
