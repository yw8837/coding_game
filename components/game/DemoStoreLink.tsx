import type { Language } from '@/lib/game/translations';

const translations = {
  ko: { label: 'Steam에서 정식판 보기', titleLabel: 'Steam 정식판', locale: 'koreana' },
  en: { label: 'View full game on Steam', titleLabel: 'Full game on Steam', locale: 'english' },
  ja: { label: 'Steamで製品版を見る', titleLabel: 'Steam 製品版', locale: 'japanese' },
  zh: { label: '在 Steam 查看完整版', titleLabel: 'Steam 完整版', locale: 'schinese' },
};

const testIds = { about: 'about-steam', about_faq: 'about-faq-steam', demo_complete: 'demo-steam', demo_title: 'title-steam' };

type Props = {
  language: Language;
  campaign: keyof typeof testIds;
  className: string;
};

export function DemoStoreLink({ language, campaign, className }: Props) {
  const { label, titleLabel, locale } = translations[language];
  return (
    <a className={className} data-testid={testIds[campaign]}
      href={`https://store.steampowered.com/app/5441360/Localhost_Hero/?l=${locale}&utm_source=web_demo&utm_campaign=${campaign}`}
      target="_blank" rel="noopener noreferrer">
      {campaign === 'demo_title' ? titleLabel : label}<span aria-hidden="true">↗</span>
    </a>
  );
}
