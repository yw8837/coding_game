import { aboutCopy, type AboutLanguage, type AboutCopy } from './content';
import { chineseDemoCopy } from './zh-content';

/** Public browser demo content and the separate Windows release. */
export const demoCopy: Record<AboutLanguage, AboutCopy> = {
  zh: chineseDemoCopy,
  ko: {
    ...aboutCopy.ko,
    title: 'Localhost Hero 무료 데모 | 우리 동네 코딩 시뮬레이터',
    description: '가상 컴퓨터에서 카페 메뉴판과 계산대, 주문 연결을 고쳐 보세요. 카페 입문 3장, 오픈 행사와 새벽빵집 첫 의뢰를 무료로 플레이하는 코딩 시뮬레이터 데모. 가입 없이 브라우저에서 시작하고 진행을 저장할 수 있습니다.',
    workingTitle: 'Localhost Hero · 웹 데모',
    hero: '이 카페, 당신의 코드가 필요해요.',
    lead: '메뉴판과 계산대를 고쳐 첫 주문을 받아 보세요. Windows용 Steam 정식판에서는 동네 의뢰를 골라 맡고 직접 만든 웹사이트나 웹앱을 HTML 파일로 내보낼 수 있어요.',
    play: '무료 데모 플레이',
    facts: [{ label: '공개 범위', value: '카페 3장 + OPEN + 새벽빵집 의뢰' }, { label: '플레이 환경', value: 'PC 브라우저 · 무료 · 가입 없이' }, { label: '언어', value: '한국어 / English / 日本語 / 简体中文' }],
    overview: 'Localhost Hero는 가상 컴퓨터를 직접 조작하는 코딩 시뮬레이터입니다. 무료 데모에서는 카페의 세 가지 문제를 고쳐 OPEN 간판을 켠 뒤, 새벽빵집의 상자 가격 오류를 직접 해결합니다. 함께 배우기에서도 실제 소스를 작성하며, 에디터와 터미널에서 직접 작업할 수도 있습니다. 터미널·서버·API는 게임 안의 시뮬레이션입니다.',
    chaptersTitle: '카페를 열고 새벽빵집의 첫 의뢰까지',
    chapters: [
      ...aboutCopy.ko.chapters.slice(0, 3),
      { title: '새벽빵집의 아침 주문', problem: '여섯 개에 한 상자예요. 빵을 여덟 개 산 손님에게는 얼마를 받아야 할까요?', action: '가격 설정을 고치거나 JavaScript로 직접 계산해 보세요. 여러 주문을 시험한 뒤 해나에게 답장을 보내세요.', code: 'pricing.json · JavaScript' },
    ],
    how: '메시지로 부탁을 받고, 고장 난 화면을 살펴보고, 파일을 고친 뒤 검사해 전달합니다. 지금 할 일과 대상 앱·파일은 퀘스트에 표시됩니다. 함께 배우기와 직접 작업 모드는 설정에서 언제든 바꿀 수 있습니다. 카페 문을 연 뒤 새벽빵집 파일을 받아, 바뀐 주문에서도 가격이 맞는지 검사하고 고객 답장을 골라 전달하면 데모를 마칩니다.',
    help: '힌트는 보고 싶을 때 직접 엽니다. 사용해도 보상은 줄지 않습니다. 자동완성, 실행 취소, 터미널 기록과 Tab 완성을 사용할 수 있고, 두 플레이 방식은 같은 카페 파일을 수정합니다.',
    faq: aboutCopy.ko.faq.concat([{ question: '이전에 저장한 전체판 진행은 어떻게 되나요?', answer: '기존 진행은 삭제하거나 카페 3장으로 잘라내지 않습니다. 본편 콘텐츠는 데모에서 실행할 수 없지만 설정에서 전체 저장 백업을 내보낼 수 있습니다. 새로 시작하려면 초기화 확인이 필요합니다. 저장은 접속한 주소와 브라우저마다 별도입니다.' }]),
    footer: '소개 영상은 본편 개발 빌드의 실제 플레이를 편집했으며 데모에서 잠긴 동네 의뢰와 최종 배포도 포함합니다. 완성한 서비스는 게임 속 동네에 공개됩니다.',
  },
  en: {
    ...aboutCopy.en,
    title: 'Localhost Hero Free Demo | Neighborhood Coding Simulator',
    description: 'Fix a cafe menu, repair its till and reconnect customer orders on a virtual PC. Play three cafe chapters, OPEN and the first Dawn Bakery case in this free browser coding sim demo. No signup; local saves included.',
    workingTitle: 'Localhost Hero · Browser demo',
    hero: 'This café needs your code.',
    lead: 'Fix the menu and the till to take your first order. In the full game on Steam for Windows, pick jobs around town and export your own website or web app as HTML.',
    play: 'Play the free demo',
    facts: [{ label: 'Demo content', value: '3 café chapters + OPEN + bakery case' }, { label: 'Play on', value: 'PC browser · Free · No signup' }, { label: 'Languages', value: 'Korean / English / Japanese / Simplified Chinese' }],
    overview: 'Localhost Hero is a coding simulator played through a virtual desktop. The free demo covers three café repairs, OPEN and an independent pricing repair for Dawn Bakery. Learn Together also uses source you author yourself; you can work directly in the editor and terminal. Commands, servers and APIs run inside the game simulation.',
    chaptersTitle: 'Three café fixes, then a job at Dawn Bakery',
    chapters: [
      ...aboutCopy.en.chapters.slice(0, 3),
      { title: 'The morning rush at Dawn Bakery', problem: 'Six rolls fit in a box. What should Hana charge for eight?', action: 'Edit the pricing rules or write JavaScript. Test a few orders and reply to Hana.', code: 'pricing.json · JavaScript' },
    ],
    how: 'Read a request, inspect the broken screen, edit the files, then check and deliver the result. Your quest shows the current task and its app or file. Switch between Learn Together and Direct Work in Settings. After the café opens, take Dawn Bakery’s files, test its pricing on changed orders, choose a client reply and deliver your repair to complete the demo.',
    help: 'Open hints when you want them, with no reward penalty. Autocomplete, undo, terminal history and Tab completion remain available. Both play styles edit the same cafe files.',
    faq: aboutCopy.en.faq.concat([{ question: 'What happens to an older full-game save?', answer: 'Existing progress is preserved, not cut down to three chapters. Full-game content is locked in the demo, but you can export your complete save backup in Settings. Starting over requires confirmation. Saves are separate for each website address and browser.' }]),
    footer: 'The trailer is edited from actual gameplay in the full development build, including neighborhood jobs and the final release that are locked in this demo. Your in-game release serves the virtual neighborhood.',
  },
  ja: {
    ...aboutCopy.ja,
    title: 'Localhost Hero 無料デモ | まちのコーディングシミュレーター',
    description: '仮想PCでカフェのメニュー、レジ、注文の接続を修正。カフェ入門3章、OPEN、夜明けベーカリーの最初の依頼を無料で遊べるブラウザ版コーディングシミュレーターです。登録不要、ローカル保存に対応。',
    workingTitle: 'Localhost Hero · ブラウザデモ',
    hero: 'このカフェに、あなたのコードを。',
    lead: 'メニューとレジを直して、最初の注文を受けよう。Windows向けのSteam製品版では、街の依頼を選び、自作のウェブサイトやウェブアプリをHTMLファイルとして書き出せます。',
    play: '無料デモをプレイ',
    facts: [{ label: 'デモの内容', value: 'カフェ3章 + OPEN + ベーカリーの依頼' }, { label: 'プレイ環境', value: 'PCブラウザ · 無料 · 登録不要' }, { label: '言語', value: '韓国語 / 英語 / 日本語 / 簡体字中国語' }],
    overview: 'Localhost Heroは仮想デスクトップを操作するコーディングシミュレーターです。無料デモではカフェの3つの問題を直してOPENを点けた後、夜明けベーカリーの箱の価格も直します。ガイド付きでも実際のソースを自分で書き、エディターやターミナルでも直接作業できます。コマンド、サーバー、APIはゲーム内のシミュレーションです。',
    chaptersTitle: 'カフェを開いて、夜明けベーカリーへ',
    chapters: [
      ...aboutCopy.ja.chapters.slice(0, 3),
      { title: '夜明けベーカリーの朝の注文', problem: 'パンは6個で1箱。8個買ったお客さんのお会計はいくらでしょう？', action: '料金設定を直すか、JavaScriptで計算を書きます。いくつかの注文で試してから、ハナに返事を送りましょう。', code: 'pricing.json · JavaScript' },
    ],
    how: '依頼を読み、問題の画面を見て、ファイルを修正し、検査して届けます。クエストには現在の作業と対象のアプリ・ファイルが表示されます。ガイド付きと直接作業は設定で切り替えられます。カフェ開店後、夜明けベーカリーのファイルを受け取り、別の注文でも価格を検査し、返事を選んで修正を提出するとデモが完了します。',
    help: 'ヒントは必要なときに開けます。報酬は減りません。補完、取り消し、コマンド履歴、Tab補完も使えます。どちらの方法でも同じカフェのファイルを編集します。',
    faq: aboutCopy.ja.faq.concat([{ question: '以前の本編セーブはどうなりますか？', answer: '進行状況は削除せず、3章分に切り詰めることもありません。本編の内容はデモでは遊べませんが、設定からセーブ全体のバックアップを書き出せます。最初から始めるには確認が必要です。保存はサイトのアドレスとブラウザごとに分かれています。' }]),
    footer: '映像は本編開発ビルドの実際のプレイを編集したもので、デモではロックされているまちの依頼や最後の公開も含まれます。完成した作品はゲーム内のまちで公開されます。',
  },
};

type TrailerCopy = { title: string; scope: string; summary: string; capture: string };

export const trailerCopy: Record<AboutLanguage, TrailerCopy> = {
  ko: {
    title: 'Localhost Hero 플레이 영상 · 28초',
    scope: '퍼즐 풀이 일부와 데모 이후의 본편 장면이 나옵니다.',
    summary: '커피 세 잔이 4,503원? 계산대를 고치고 여섯 잔으로 다시 시험해 보세요. 빵집에서 고친 코드가 카페에서도 쓰이고, 이웃들이 내 웹앱을 찾기 시작합니다.',
    capture: '영어판 실제 플레이 · 한국어 자막 · 자동 조작 및 속도 편집',
  },
  en: {
    title: 'Localhost Hero gameplay · 28 seconds',
    scope: 'Includes puzzle spoilers and scenes beyond the demo.',
    summary: 'Three coffees ring up at ₩4,503. Fix the till and try six cups. Later, the café uses your bakery fix and your neighbors try the web app you built.',
    capture: 'Actual English gameplay · automated input and speed edits',
  },
  ja: {
    title: 'Localhost Hero プレイ映像 · 28秒',
    scope: 'パズルの解き方の一部と、体験版の先の場面が含まれます。',
    summary: 'コーヒー3杯で4,503ウォン？ レジを直して6杯でも試そう。パン屋で直した計算式がカフェでも役立ち、自分で作ったウェブアプリを街の人たちが使ってくれます。',
    capture: '英語版の実際のプレイ映像 · 日本語字幕 · 自動操作と速度編集あり',
  },
  zh: {
    title: 'Localhost Hero 实机演示 · 28秒',
    scope: '视频含部分解谜过程和试玩版之后的正式版内容。',
    summary: '三杯咖啡只收了4,503韩元？修好收银台，再用六杯咖啡试一试。后来，咖啡店也用上了你为面包店修好的计价规则，街坊们还用上了你做的网页应用。',
    capture: '英语版实机画面 · 简体中文字幕 · 含自动操作和变速剪辑',
  },
};
