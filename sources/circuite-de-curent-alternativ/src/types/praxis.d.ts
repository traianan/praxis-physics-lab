import { Language } from './circuit';

declare global {
  interface Window {
    PraxisI18n?: {
      language: Language;
      setLanguage: (language: Language) => Promise<void>;
    };
  }
}

export {};
