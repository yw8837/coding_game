import type { Language } from '@/lib/game/translations';

const translations = {
  ko: { label: 'Steam에서 정식판 보기', locale: 'koreana' },
  en: { label: 'View full game on Steam', locale: 'english' },
  ja: { label: 'Steamで製品版を見る', locale: 'japanese' },
  zh: { label: '在 Steam 查看完整版', locale: 'schinese' },
};

type Props = {
  language: Language;
  campaign: 'about' | 'demo_complete';
  className: string;
};

export function DemoStoreLink({ language, campaign, className }: Props) {
  const { label, locale } = translations[language];
  return (
    <a className={className} data-testid={campaign === 'about' ? 'about-steam' : 'demo-steam'}
      href={`https://store.steampowered.com/app/5441360/Localhost_Hero/?l=${locale}&utm_source=web_demo&utm_campaign=${campaign}`}
      target="_blank" rel="noopener noreferrer">
      {label}<span aria-hidden="true">↗</span>
    </a>
  );
}
