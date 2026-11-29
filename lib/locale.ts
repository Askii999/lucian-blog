import type { Language } from './translations';

export async function getLanguage(): Promise<Language> {
  return 'en';
}
