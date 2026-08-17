import { create } from 'zustand'

const STORAGE_KEY = 'miravault.language'
export const defaultLanguage = 'en'

function getInitialLanguage() {
  if (typeof window === 'undefined') return defaultLanguage
  return window.localStorage.getItem(STORAGE_KEY) || defaultLanguage
}

function applyLangAttribute(language) {
  if (typeof document !== 'undefined') {
    document.documentElement.setAttribute('lang', language)
  }
}

const initialLanguage = getInitialLanguage()
applyLangAttribute(initialLanguage)

export const useLanguageStore = create((set) => ({
  language: initialLanguage,
  setLanguage: (language) => {
    set({ language })
    try {
      window.localStorage.setItem(STORAGE_KEY, language)
    } catch {
      // ignore write errors (private mode, quota, etc.)
    }
    applyLangAttribute(language)
  }
}))
