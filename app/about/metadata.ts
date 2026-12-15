import type { Metadata } from 'next';
import { type AboutLanguage } from './content';
import { demoCopy as aboutCopy } from './demo-content';
import { GAME_BRAND, GAME_VERSION_LABEL } from '@/lib/game/brand';
import { previewImage, SITE_ORIGIN } from '../site-preview';

export const aboutPaths: Record<AboutLanguage, string> = { ko: '/about', en: '/about/en', ja: '/about/ja', zh: '/about/zh' };

export function aboutMetadata(language: AboutLanguage): Metadata {
  const copy = aboutCopy[language];
  const url = SITE_ORIGIN + aboutPaths[language];
  const locales = { ko: 'ko_KR', en: 'en_US', ja: 'ja_JP', zh: 'zh_CN' };
  return {
    title: GAME_BRAND,
    description: copy.description,
    alternates: {
      canonical: url,
      languages: {
        ko: SITE_ORIGIN + aboutPaths.ko,
        en: SITE_ORIGIN + aboutPaths.en,
        ja: SITE_ORIGIN + aboutPaths.ja,
        'zh-Hans': SITE_ORIGIN + aboutPaths.zh,
        'x-default': SITE_ORIGIN + aboutPaths.ko,
      },
    },
    robots: { index: true, follow: true },
    openGraph: {
      type: 'website', title: GAME_BRAND, description: copy.description,
      url, siteName: GAME_BRAND, locale: locales[language],
      images: [previewImage],
      alternateLocale: Object.entries(locales).filter(([key]) => key !== language).map(([, value]) => value),
    },
    twitter: { card: 'summary_large_image', title: GAME_BRAND, description: copy.description, images: [previewImage] },
    other: { 'content-language': language, 'game-version': GAME_VERSION_LABEL },
  };
}
