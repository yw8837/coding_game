'use client';

import {useState} from 'react';
import {BookOpen,BookmarkCheck,ChevronRight,Filter,Link2,MailOpen,MessageCircle,Search} from 'lucide-react';
import {useLanguage} from '@/lib/game/i18n';
import {localizedCopy as copy} from '@/lib/game/zh';
import type {RequestId,StudioRequest} from '@/lib/game/studio-requests';
import './studio-requests.css';

const jun=copy('준 · 동네도서관','Jun · Library','ジュン · 図書館','俊 · 街区图书馆');
const hana=copy('해나 · 새벽빵집','Hana · Dawn Bakery','ハナ · 夜明けベーカリー','哈娜 · 黎明面包店');
const jiwoo=copy('지우 · 모노 카페','Jiwoo · Mono Café','ジウ · モノカフェ','智友 · 莫诺咖啡馆');
const notes={
 story:{
  who:hana,Icon:BookOpen,
  title:copy('아침에 읽을 글','A morning read','朝の読み物','清晨读物'),
  ask:copy('빵이 구워지는 동안 읽게, 짧은 글 한 편 더 써 줄래요?','I have ten minutes while the bread bakes. Could you add a short piece to read?',
   'パンが焼けるまでに読める、短いお話をもう一つお願いできますか？','趁面包还在烤，能再写一篇短文给我读吗？'),
  tip:copy('section이나 article 안에 소제목(h2~h6)과 그 아래 문단(p)을 써요. 1.0과 다른 내용을 담아 보세요.',
   'Inside a section or article, write a heading (h2–h6) followed by a paragraph (p). Give it something new since 1.0.',
   'section か article の中に小見出し（h2〜h6）と、その下に段落（p）を書こう。1.0 と違う内容にしてみて。',
   '在 section 或 article 中写小标题（h2 到 h6），再写一段正文（p）。内容要和 1.0 有所不同。'),
  reply:copy('첫 빵이 나오기 전에 다 읽었어요.','I finished it before the first loaf was out.','最初のパンが焼ける前に読めました。','第一炉面包还没出炉，我就读完了。')
 },
 shortcut:{
  who:jun,Icon:Link2,
  title:copy('한 번에 찾는 책갈피','A shortcut','ページのしおり','页内书签'),
  ask:copy('좋아하는 부분을 매번 스크롤해서 찾아요. 한 번에 갈 수 있을까요?',
   'I keep scrolling to my favorite part. Could you add a way to jump there?',
   'お気に入りの場所まで毎回スクロールしています。一度で飛べませんか？','每次都要一直往下翻才能找到喜欢的部分。能直接跳过去吗？'),
  tip:copy('제목이나 section에 고유한 영문 id를 정하고 a 태그의 href를 #과 그 id로 연결하세요. 링크에 이름을 쓰고 미리보기에서 눌러 보세요.',
   'Give a heading or section a unique id. Point an a tag at it with href, starting with #. Name the link and try it in preview.',
   '見出しか section に固有の半角英字の id を付け、a の href を # とその id でつなごう。リンクに名前を付けてプレビューで押してみて。',
   '给标题或 section 一个唯一的英文 id。把 a 标签的 href 设成 # 加这个 id。写好链接文字，在预览中试着点击。'),
  reply:copy('이제 책갈피처럼 바로 펼칠 수 있어요.','Now I can turn straight to it.','しおりみたいにすぐ開けますね。','像翻到书签那样，一点就到了。')
 },
 listing:{
  who:hana,Icon:Search,
  title:copy('새 검색어','A new find','新しい検索結果','新发现'),
  ask:copy('지난번 목록은 다 봤어요. 오늘은 뭘 검색해 볼까요?',
   'I went through the whole list last time. What should I look up today?',
   '前のリストは全部見ました。今日は何を検索しましょう？','上次的清单全看完了。今天有什么新鲜事可以搜？'),
  tip:copy('items에 1.0에 없던 이름(name)과 설명(detail)을 담으세요. 12개가 차면 하나를 바꿔도 돼요. 미리보기에서 새 이름을 검색해 보세요.',
   'Give an item a new name and a detail of its own. At 12 items, replace one. Try searching for the new name in preview.',
   'items に 1.0 になかった名前（name）と説明（detail）を。12 件なら一つ入れ替えても大丈夫。プレビューで新しい名前を検索してみよう。',
   '在 items 中写一个 1.0 没有的名字（name）和说明（detail）。满 12 项可以替换一项。在预览中搜搜这个名字。'),
  reply:copy('찾았어요! 오늘은 이걸로 할게요.','Found it! That’s my pick for today.','見つかりました！今日はこれにします。','找到了！今天就选它。')
 },
 filters:{
  who:jun,Icon:Filter,
  title:copy('두 갈래 책장','Two shelves','二つの本棚','两个书架'),
  ask:copy('책장처럼 나눠 놓고 원하는 종류만 볼 수 있을까요?',
   'Can we sort these like library shelves and browse just one at a time?',
   '本棚みたいに分けて、好きな種類だけ見られませんか？','能像书架那样分好类，每次只看想看的那一类吗？'),
  tip:copy('모든 항목의 category를 채우고 두 종류 이상으로 나누세요. 새 항목을 분류하거나 기존 항목을 옮긴 뒤 미리보기에서 골라 보세요.',
   'Fill every category and use at least two groups. Assign a new item or move an existing one, then try the filter in preview.',
   'すべての category を埋め、2 種類以上に分けよう。新しい項目を分類するか、今ある項目を移して、プレビューで絞ってみて。',
   '填好所有条目的 category，至少分为两类。给新条目分类或调整已有条目，再到预览里筛选一下。'),
  reply:copy('두 책장을 오가며 고를 수 있겠어요.','I can browse one shelf at a time now.','棚ごとに選べるようになりましたね。','现在可以一个书架一个书架地看了。')
 },
 faq:{
  who:jiwoo,Icon:MessageCircle,
  title:copy('첫 방문자의 질문','A first question','初めての質問','初次来访'),
  ask:copy('카페 손님들이 같은 걸 자꾸 물어봐요. 답을 접어 뒀다가 누르면 보이게 해 줄래요?',
   'People at the café keep asking the same thing. Could we tuck an answer under a question they can open?',
   'お客さんによく聞かれることがあるんです。質問を押すと答えが開くようにできますか？','咖啡馆的客人总在问同一个问题。能让大家点开问题就看到答案吗？'),
  tip:copy('details의 첫 요소인 summary에 질문을 쓰고, 그 아래에 답을 적으세요. 미리보기에서 직접 펼쳐 보세요.',
   'Start a details element with a summary for the question. Write the answer below it. Open it in preview.',
   'details の先頭に summary で質問、その下に答えを書こう。プレビューで開いてみて。','在 details 的第一个元素 summary 里写问题，再在下面写答案。在预览中展开看看。'),
  reply:copy('손님이 직접 펼쳐 보고 고개를 끄덕였어요.','A customer opened it and nodded.','お客さんが開いて、うなずいていました。','客人点开看了看，笑着点了点头。')
 }
};

const status={
 open:copy('새 요청','Open','未対応','待处理'),
 draft:copy('초안 · 검사 필요','Draft · check files','下書き · 要検査','草稿 · 待检查'),
 checked:copy('검사 통과 · 기록 필요','Passed · save a snapshot','合格 · 要記録','已通过 · 待保存版本'),
 saved:copy('답장 도착','Reply received','返信あり','收到回复')
};

export function StudioRequests({entries,onEdit,onNext}:{entries:StudioRequest[];onEdit:(entry:StudioRequest)=>void;onNext:(checked:boolean)=>void}){
 const lang=useLanguage();
 const [chosen,choose]=useState<RequestId|null>(null);
 const active=entries.find(entry=>entry.id===chosen)??entries[0];
 if(!active)return null;
 const note=notes[active.id];
 const saved=entries.filter(entry=>entry.stage==='saved').length;
 return <section className="studio-requests" data-testid="studio-requests" data-count={saved}>
  <header>
   <MailOpen size={17} aria-hidden/><strong>{copy('1.1을 위한 이웃의 부탁','Requests for 1.1','1.1 へのお願い','1.1 版的邻里来信')[lang]}</strong>
   <span>{copy('선택 도전 · 이 버전','Optional · this version','自由課題 · この版','可选挑战 · 当前版本')[lang]} {saved}/3</span>
  </header>
  <div role="group" aria-label={copy('이웃의 부탁','Requests','お願い','来信')[lang]} className="studio-inbox">
   {entries.map(entry=>{
    const {who,title,Icon}=notes[entry.id];
    return <button key={entry.id} type="button" aria-pressed={entry===active} data-stage={entry.stage}
     data-testid={'studio-request-'+entry.id} onClick={()=>choose(entry.id)}>
     {entry.stage==='saved'?<BookmarkCheck size={18} aria-hidden/>:<Icon size={18} aria-hidden/>}
     <span>{who[lang]}<strong>{title[lang]}</strong></span>
    </button>;
   })}
  </div>
  <div className="studio-postcard" data-stage={active.stage} data-testid="studio-postcard">
   <span role="status">{status[active.stage][lang]}</span>
   <p>{active.stage==='saved'?note.reply[lang]:note.ask[lang]}</p>
   {active.example&&<bdi>“{active.example}”</bdi>}
   {active.stage!=='saved'&&<>
    <p className="studio-tip">{note.tip[lang]}</p>
    <div className="project-actions">
     <button type="button" className="outline-button" onClick={()=>onEdit(active)} data-testid="studio-request-edit">
      {active.file}<ChevronRight size={15} aria-hidden/>
     </button>
     {active.stage!=='open'&&<button className="primary-button" type="button" data-testid="studio-request-next" onClick={()=>onNext(active.stage==='checked')}>
      {active.stage==='checked'?copy('버전 기록으로','Go to snapshots','版の記録へ','前往保存版本')[lang]:copy('검사로 이동','Go to checks','検査へ','前往检查')[lang]}
     </button>}
    </div>
   </>}
  </div>
 </section>;
}

export function StudioStamp({entries,id}:{entries:StudioRequest[];id?:number}){
 const lang=useLanguage();
 const saved=entries.filter(e=>e.stage==='saved');
 if(!saved.length||!id)return null;
 return <div className="studio-stamp" role="status" data-testid="studio-stamp">
  <strong><BookmarkCheck size={19} aria-hidden/> #{id} · {copy('이웃의 답장','Neighborhood replies','まちの返信','邻里回复')[lang]} {saved.length}/3</strong>
  {saved.map(({id,example})=><p key={id}><strong>{notes[id].who[lang]}</strong> · <bdi>“{example}”</bdi> {notes[id].reply[lang]}</p>)}
 </div>;
}
