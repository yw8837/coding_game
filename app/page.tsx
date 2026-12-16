import GameShell from '@/components/game/GameShell';
import { parseLanguagePreference } from '@/lib/game/locale';
import { demoMetadata } from './site-preview';

type Props = { searchParams: Promise<{ lang?: string | string[] }> };

export async function generateMetadata({ searchParams }: Props) {
  // Match the first lang value read by GameShell, without changing a player's saved preference.
  const { lang } = await searchParams;
  const entry = parseLanguagePreference(Array.isArray(lang) ? lang[0] : lang);
  return demoMetadata(entry === 'auto' ? undefined : entry);
}

export default function Home(){return <GameShell edition="demo"/>;}
