'use client';

import Image from 'next/image';
import {preload} from 'react-dom';
import {useId,useState} from 'react';
import {Check,Monitor,Smartphone,Tablet,TriangleAlert} from 'lucide-react';
import {GALLERY_SCREENS,galleryRule,measureGallery} from '@/lib/game/career-gallery';
import './museum-exhibit.css';

type Props = {
  css: string;
  initialCss: string;
  index: number;
  onSelect: (index:number) => void;
  tr: (ko:string,en:string,ja:string,zh?:string) => string;
};

const works = ['/game-art/wallpaper-coast.png','/game-art/mono-cafe.png','/game-art/wallpaper-garden.png'];
export function preloadMuseumArt() {
  for (const url of works) preload(url,{as:'image'});
}

const devices = [Smartphone,Tablet,Monitor];
const px = (value:number) => value > 0 && value < 0.0001 ? '<0.0001px' : Number(value.toFixed(4)) + 'px';

// The player can stretch a virtual window between client cases. Only a preset
// fires onSelect, so moving the slider never supplies evidence for a delivery.
export function MuseumExhibit({css,initialCss,index,onSelect,tr}:Props) {
  const field = useId();
  const [preview,setPreview] = useState<number | null>(null);
  const selected = GALLERY_SCREENS[index] ?? GALLERY_SCREENS[0];
  const view = preview ?? selected;
  const exploring = view !== selected;
  const rule = galleryRule(css);
  const {total,expected,spill,content} = measureGallery(rule,view);
  const original = measureGallery(galleryRule(initialCss),view);
  const fits = total === expected;
  // The numbers remain exact. Only the drawing is clipped to keep extreme drafts inexpensive.
  const ratio = (amount:number) => Math.min(amount,1240) / view * 100 + '%';
  const recovered = original.spill - spill;
  const columns = content >= 800 ? 3 : content >= 480 ? 2 : 1;
  const names = [tr('휴대폰','Phone','スマホ','手机'),tr('태블릿','Tablet','タブレット','平板'),tr('데스크톱','Desktop','デスクトップ','电脑')];
  const status = spill > 0
    ? tr(`오른쪽 ${px(spill)}가 잘려요. 손님이 옆으로 밀어야 전부 볼 수 있어요.`,
         `The last ${px(spill)} are off screen. Visitors have to scroll sideways.`,
         `右側が${px(spill)}切れています。全部見るには横にスクロールが必要です。`,
         `右边有 ${px(spill)} 超出屏幕。参观者需要横向滚动才能看全。`)
    : fits
      ? tr('세 작품이 모두 보이고 요청한 너비와 같아요.','All three works fit at the requested width.','3作品が収まり、依頼どおりの幅です。','三幅作品都能看全，且宽度符合要求。')
      : tr(`화면 안에 들어왔어요. 요청한 너비는 ${px(expected)}예요.`,
           `Everything fits. The requested width is ${px(expected)}.`,
           `画面には収まりました。依頼された幅は${px(expected)}です。`,
           `内容已放进屏幕。客户要求的宽度是 ${px(expected)}。`);
  return <div className="museum-exhibit" data-testid="museum-exhibit" data-preview={exploring} data-fit={fits}>
    <div className="museum-toolbar">
      <div className="museum-toggles" role="group" aria-label={tr('손님 화면 선택','Choose a visitor screen','来場者の画面を選ぶ','选择参观者的屏幕')}>
        {GALLERY_SCREENS.map((size,i)=>{
          const Device = devices[i];
          return <button type="button" key={size} aria-pressed={!exploring && i === index}
            data-testid={'museum-viewport-'+size} onClick={()=>{setPreview(null);onSelect(i);}}>
            <Device size={15} aria-hidden="true"/>{names[i]}<b>{size}px</b>
          </button>;
        })}
      </div>
      <div className="museum-scrub">
        <label htmlFor={field}>{tr('폭 바꿔 보기','Try a width','幅を試す','试调宽度')}</label>
        <input id={field} type="range" data-testid="museum-slider" min={320} max={1200} step={1}
          value={view} aria-valuetext={px(view)} onChange={e=>setPreview(Number(e.currentTarget.value))}/>
        <output htmlFor={field}>{px(view)}</output>
      </div>
    </div>
    <div className="museum-canvas" aria-hidden="true">
      <div className="museum-device" style={{width:view/12.4+'%'}}>
        <span className="museum-device-bar"/>
        <div className="museum-gallery" style={{width:ratio(total),paddingInline:ratio(rule.pad)}}>
          <div className="museum-cards" data-columns={columns} style={{gridTemplateColumns:`repeat(${columns},minmax(0,1fr))`}}>
            {works.map(url=><i key={url}><Image unoptimized src={url} loading="eager" alt="" width={320} height={152}/></i>)}
          </div>
        </div>
        {spill>0&&<span className="museum-spill" style={{width:ratio(spill)}}/>}
      </div>
      {fits&&recovered>=360&&<span className="museum-before" data-testid="museum-before" style={{left:`calc(10px + (100% - 10px) * ${original.total/1240})`}}>
        {tr('수정 전','Before','修正前','修改前')}<b>{px(original.total)}</b><em>−{px(recovered)}</em>
      </span>}
      {spill>0&&<span className="museum-overflow" data-testid="museum-spill">+{px(spill)}</span>}
    </div>
    <dl className="museum-measure">
      <div><dt>{tr('목표 너비','Target','目標幅','目标宽度')}</dt><dd>{px(expected)}</dd></div>
      <div><dt>{tr('전시 전체','Gallery','展示全幅','展览总宽度')}</dt><dd className="museum-total" data-testid="museum-total">{px(total)}</dd></div>
      <div><dt>{tr('내용 + 여백','Content + padding','内容と余白','内容与内边距')}</dt><dd>{px(content)} + {px(rule.pad)} × 2</dd></div>
    </dl>
    <div className="stage-code">
      <code>width: {rule.width}</code><code>max-width: {rule.max}</code><code>box-sizing: {rule.model}</code>
      <small>{rule.model==='border-box'
        ? tr('안쪽 여백이 너비에 포함돼요.','Padding is inside the width.','幅に内側の余白が含まれます。','宽度已包含内边距。')
        : tr('안쪽 여백이 너비에 더해져요.','Padding adds to the width.','幅に内側の余白を足します。','宽度还要加上内边距。')}</small>
    </div>
    <p className={'stage-status '+(fits?'ok':'warn')} role="status">
      {fits?<Check size={15} aria-hidden="true"/>:<TriangleAlert size={15} aria-hidden="true"/>}
      <span>{status}{fits&&recovered>0&&<span className="museum-impact-text">{tr(` 넘침이 ${px(recovered)} 줄었어요.`,` Overflow reduced by ${px(recovered)}.`,` はみ出しが${px(recovered)}減りました。`,` 溢出部分减少了 ${px(recovered)}。`)}</span>}</span>
    </p>
    {exploring&&<button type="button" className="museum-restore" data-testid="museum-restore" onClick={()=>setPreview(null)}>
      {tr(`시험 중 · 고른 화면 ${selected}px로 돌아가기`,`Preview · Back to the ${selected}px case`,`お試し中 · 選んだ${selected}pxに戻る`,`预览中 · 返回已选的 ${selected}px 屏幕`)}
    </button>}
  </div>;
}
