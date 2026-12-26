import type { Metadata } from 'next';
import { GAME_BRAND } from '@/lib/game/brand';
import type { Language } from '@/lib/game/translations';

export const SITE_ORIGIN = 'https://code.yeolmaeapps.kr';
export const POSTER_PATH = '/media/localhost-hero-night.png';

export const previewImage = {
  url: SITE_ORIGIN + POSTER_PATH,
  type: 'image/png',
  width: 1920,
  height: 1080,
  alt: 'Localhost Hero — a cat reaching for a café inside a computer',
};

export const siteLocales = { ko: 'ko_KR', en: 'en_US', ja: 'ja_JP', zh: 'zh_CN' };

const demoDescriptions: Record<Language, string> = {
  ko: '한 잔에 4,500원인 커피를 세 잔 샀는데 영수증엔 4,503원? 카페 코드를 고치고 다른 주문으로 시험해 보세요. PC 브라우저에서 새벽빵집 의뢰까지 무료로 플레이할 수 있어요.',
  en: 'Three coffees at ₩4,500 each. Why does the receipt say ₩4,503? Fix the café code, test another order and help the bakery in this free PC browser demo.',
  ja: '1杯4,500ウォンのコーヒーを3杯頼んだのに、レシートには4,503ウォン？ カフェのコードを直して、別の注文でも試してみよう。PCブラウザの無料体験版ではパン屋の依頼まで遊べます。',
  zh: '一杯咖啡4,500韩元，买了三杯，小票上怎么只有4,503韩元？修好咖啡馆的代码，再换一笔订单试试。用电脑浏览器免费试玩，还能接到面包店的委托。',
};

export function demoMetadata(language?: Language): Metadata {
  const locale = language ?? 'ko';
  const description = demoDescriptions[locale];
  const url = SITE_ORIGIN + (language ? '/?lang=' + language : '/');
  return {
    title: GAME_BRAND,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: 'website', title: GAME_BRAND, description, url,
      siteName: GAME_BRAND, locale: siteLocales[locale], images: [previewImage],
    },
    twitter: { card: 'summary_large_image', title: GAME_BRAND, description, images: [previewImage] },
  };
}
