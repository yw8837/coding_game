import type { AboutLanguage, AboutCopy } from './content';
import { koreanDemoCopy } from './ko-content';
import { englishDemoCopy } from './en-content';
import { japaneseDemoCopy } from './ja-content';
import { chineseDemoCopy } from './zh-content';

export const demoCopy: Record<AboutLanguage, AboutCopy> = {
  ko: koreanDemoCopy,
  en: englishDemoCopy,
  ja: japaneseDemoCopy,
  zh: chineseDemoCopy,
};

type TrailerCopy = { title: string; scope: string; summary: string; capture: string; credit: string };

export const trailerCopy: Record<AboutLanguage, TrailerCopy> = {
  ko: {
    title: 'Localhost Hero 플레이 영상 · 36초',
    scope: '퍼즐 풀이 일부와 데모 이후의 본편 장면이 나옵니다.',
    summary: '커피 세 잔이 4,503원? 계산식을 고치고 영수증을 다시 확인하세요. 밤에는 배달 순서를 바꿔 손님이 막차를 타게 해 보세요. 마지막엔 내 사이트를 동네에 공개합니다.',
    capture: '영어판 실제 플레이 · 한국어 자막 · 자동 조작 및 속도 편집',
    credit: '게임 음악 〈Last Stop〉 · ACE Music으로 제작 · 게임 효과음과 함께 편집',
  },
  en: {
    title: 'Localhost Hero gameplay · 36 seconds',
    scope: 'Includes puzzle spoilers and scenes beyond the demo.',
    summary: 'Three coffees for ₩4,503? Fix the till and check the receipt again. On the night shift, change the delivery order so a customer catches the last bus. Then launch your own site for the neighborhood.',
    capture: 'Actual English gameplay · automated input and speed edits',
    credit: 'Game music “Last Stop” · Created with ACE Music and edited with game sound effects',
  },
  ja: {
    title: 'Localhost Hero プレイ映像 · 36秒',
    scope: 'パズルの解き方の一部と、体験版の先の場面が含まれます。',
    summary: 'コーヒー3杯で4,503ウォン？ レジの計算を直したら、もう一度レシートを確認。夜は配達順を変えて、お客さんを終バスに間に合わせよう。最後は自分のサイトを街に公開します。',
    capture: '英語版の実際のプレイ映像 · 日本語字幕 · 自動操作と速度編集あり',
    credit: 'ゲーム内楽曲「Last Stop」 · ACE Musicで制作し、ゲームの効果音と合わせて編集',
  },
  zh: {
    title: 'Localhost Hero 实机演示 · 36秒',
    scope: '视频含部分解谜过程和试玩版之后的正式版内容。',
    summary: '三杯咖啡只收了4,503韩元？修好收银台，再核对一次小票。到了夜班，调整配送顺序，帮顾客赶上末班车。最后，把自己做的网站发布到街区。',
    capture: '英语版实机画面 · 简体中文字幕 · 含自动操作和变速剪辑',
    credit: '游戏音乐《Last Stop》 · 使用 ACE Music 制作，配合游戏音效剪辑',
  },
};
