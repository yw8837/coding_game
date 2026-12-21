export type AboutLanguage = 'ko' | 'en' | 'ja' | 'zh';

type Chapter = { title: string; problem: string; action: string; code: string };
export type AboutCopy = {
  title: string; description: string; nav: [string, string, string]; navLabel: string;
  languageLabel: string; skip: string; workingTitle: string; hero: string; lead: string;
  play: string; facts: { label: string; value: string }[]; overviewTitle: string;
  overview: string; chaptersTitle: string; chapters: Chapter[]; howTitle: string;
  how: string; helpTitle: string; help: string; controlsTitle: string;
  controls: { key: string; action: string }[]; requirementsTitle: string;
  requirements: string[]; faqTitle: string; faq: { question: string; answer: string }[];
  footer: string;
};
