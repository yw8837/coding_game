import { AsyncLocalStorage } from 'node:async_hooks';
import { demoTitleLanguage, parseLanguagePreference } from './locale.ts';
import type { Language } from './translations.ts';

// The root layout has no search params. Keep just the resolved language for
// this render, without copying the viewer's URL or headers into client props.
const language = new AsyncLocalStorage<Language>();

export function documentLanguage(): Language {
  return language.getStore() ?? 'ko';
}

export function withDocumentLanguage<T>(url: URL, browser: string | null, render: () => T): T {
  if (url.pathname === '/') {
    return language.run(demoTitleLanguage(url.searchParams.get('lang'), browser), render);
  }
  const about = parseLanguagePreference(/^\/about\/(\w+)\/?$/.exec(url.pathname)?.[1]);
  return language.run(about === 'auto' ? 'ko' : about, render);
}
