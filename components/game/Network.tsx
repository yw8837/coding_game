'use client';
import {localizedCopy as copy,useLanguage,type Language} from '@/lib/game/i18n';
import {useRef,useState} from 'react';
import {MENU_ADDRESS,ORDER_ADDRESS,apiEndpoint} from '@/lib/game/api-address';
import {apiReceipt,apiStatusLabels,exampleOrder,isPreviousRequest,serviceLog,type ApiExchange} from '@/lib/game/api-feedback';
import {kitchenPreview} from '@/lib/game/cafe-backend';
import styles from './Network.module.css';
import {Send,Server,TerminalSquare,HardDrive,MemoryStick,Activity,CheckCircle2,Power,LockKeyhole,BookOpen,Database,Globe,Code2,ReceiptText,AlertTriangle,Check} from 'lucide-react';
import {Select,SelectContent,SelectItem,SelectTrigger,SelectValue} from '@/components/ui/select';
import {Tabs,TabsList,TabsTrigger,TabsContent} from '@/components/ui/tabs';
import {Table,TableBody,TableCell,TableHead,TableHeader,TableRow} from '@/components/ui/table';
import type {GameProps} from './types';

function RequestResult({state,exchange,lang,previous,order}:{
 state:GameProps['state'];exchange:ApiExchange|null;lang:Language;previous:boolean;order:boolean;
}){
 if(!exchange)return <div className={styles.start}>
  <Send size={17}/>
  <p>{order?copy('주문 수량을 바꿔 보고 주방에 같은 주문이 남는지 확인하세요.',
   'Try changing the quantity. Does the same ticket reach the kitchen?',
   '注文数を変えて、厨房にも同じ注文が残るか確かめよう。',
   '试着修改数量，再看厨房是否收到相同的订单。')[lang]:copy('손님이 메뉴를 볼 수 있을까요? 전송해서 확인해 보세요.',
   'Can customers see the menu? Send a request to find out.',
   'お客さんにメニューは見えるかな？送信して確かめよう。',
   '顾客能看到菜单吗？发送请求试试看。')[lang]}</p>
 </div>;
 const {status,method,url,data}=exchange;
 const ticket=apiReceipt(state,exchange,lang);
 const ok=ticket.kind==='menu'||ticket.kind==='stored';
 const endpoint=apiEndpoint(url);
 const label=status?status+' '+apiStatusLabels[status]:copy('연결 실패','No connection','接続失敗','连接失败')[lang];
 const Icon=ok?(ticket.kind==='stored'?ReceiptText:CheckCircle2):AlertTriangle;
 return <div className="response-box" data-testid="api-response" data-status={status} data-previous={previous}>
  <header>
   <b>{previous?copy('이전 응답','Previous response','前の応答','上次响应')[lang]:method}</b>
   <span title={url}>{previous?method+' ':''}{'error' in endpoint?url:(endpoint.machine==='server'?'mono-server':'localhost')+endpoint.path}</span>
   <strong>{label}</strong>
  </header>
  <div className={styles.receipt} data-kind={ticket.kind} data-pass={ok} data-testid="api-outcome" role="status">
   <Icon size={20}/>
   <div>
    {previous&&<b>{copy('수정한 요청은 아직 보내지 않았어요.','Your edited request has not been sent.','変更したリクエストは未送信です。','修改后的请求尚未发送。')[lang]}</b>}
    {ticket.item!==undefined&&<div className={styles.line} data-testid="api-ticket">
     <b>#{ticket.id}</b><bdi title={ticket.item} data-no-translate>{ticket.item}</bdi><b>× {ticket.quantity}</b>
    </div>}
    <p>{ticket.text}</p>
   </div>
  </div>
  <pre tabIndex={0} aria-label={copy('응답 원문','Raw response','応答の原文','原始响应')[lang]}>{JSON.stringify(data,null,2)}</pre>
 </div>;
}

function OrderRecords({orders,lang}:{orders:GameProps['state']['orders'];lang:Language}){
 return <div className="order-records" data-testid="api-orders">
  <p>{copy('mono-server의 주문만 보여요. Python 서버를 다시 시작하면 비워져요.',
   'Only orders on mono-server appear here. Restarting Python clears this list.',
   'mono-server の注文だけを表示します。Python サーバーを再起動すると消えます。',
   '这里只显示 mono-server 的订单。重启 Python 服务器后列表会清空。')[lang]}</p>
  {orders.length?<Table>
   <TableHeader><TableRow>
    <TableHead>ID</TableHead>
    <TableHead>{copy('메뉴','Drink','商品','饮品')[lang]}</TableHead>
    <TableHead>{copy('수량','Qty','数量','数量')[lang]}</TableHead>
   </TableRow></TableHeader>
   <TableBody>{orders.slice().reverse().map(o=><TableRow key={o.id}>
    <TableCell>{o.id}</TableCell>
    <TableCell data-no-translate><bdi>{o.item}</bdi></TableCell>
    <TableCell>{o.quantity}</TableCell>
   </TableRow>)}</TableBody>
  </Table>:<div className={styles.start}><ReceiptText size={22}/><p>{
   copy('아직 주방에 남은 주문이 없어요.','No tickets in the kitchen yet.','厨房に残っている注文はありません。','厨房还没有订单。')[lang]
  }</p></div>}
 </div>;
}

export function ApiView({state,onRequest,onNavigate}:GameProps){
 const lang=useLanguage();
 const tr=(ko:string,en:string,ja:string,zh:string)=>copy(ko,en,ja,zh)[lang];
 const [method,setMethod]=useState('GET');
 const [url,setUrl]=useState(MENU_ADDRESS);
 const [draft,setDraft]=useState<string|null>(null);
 const [exchange,setExchange]=useState<ApiExchange|null>(null);
 const [tab,setTab]=useState('response');
 const main=useRef<HTMLDivElement>(null);
 const body=draft??exampleOrder(lang);
 const previous=!!exchange&&isPreviousRequest(exchange,method,url,body);
 const requestBody=method==='POST';
 const choices=[
  {method:'GET',url:MENU_ADDRESS,label:tr('메뉴 가져오기','Get menu','メニューを取得','获取菜单'),done:state.apiEvidence.menu},
  {method:'POST',url:ORDER_ADDRESS,label:tr('주문 보내기','Send order','注文を送る','提交订单'),done:state.apiEvidence.order&&state.orders.length>0}
 ];
 function send(){
  const sentBody=requestBody?body:'';
  const response=onRequest(method,url,sentBody);
  setExchange({method,url,body:sentBody,...response});
  setTab('response');
  // Bring the new receipt into a small game window without moving the desktop or focus.
  requestAnimationFrame(()=>{
   const host=main.current,summary=host?.querySelector('[role="status"]');
   if(!host||!summary)return;
   const bounds=host.getBoundingClientRect(),box=summary.getBoundingClientRect();
   if(box.bottom>bounds.bottom)host.scrollTop+=box.bottom-bounds.bottom+8;
   else if(box.top<bounds.top)host.scrollTop-=bounds.top-box.top+42;
  });
 }
 return <div className={'api-app '+styles.app} data-no-translate>
  <aside className="api-collections">
   <div className="api-collection-title"><Globe size={16}/>Mono Cafe API</div>
   {choices.map(row=><button key={row.method} type="button" data-testid={'api-choose-'+row.method.toLowerCase()}
    aria-pressed={method===row.method&&url===row.url} data-complete={row.done}
    className={method===row.method&&url===row.url?'selected':''}
    onClick={()=>{setMethod(row.method);setUrl(row.url);setTab('response');}}>
    <b className={'method-'+row.method.toLowerCase()}>{row.method}</b>{' '}<span>{row.label}</span>
    {row.done&&<Check aria-hidden size={16}/>}
   </button>)}
   <button type="button" className={styles.docs} onClick={()=>onNavigate('https://docs.coocle.game/server')}>
    <BookOpen size={15}/>{tr('API 문서 읽기','API docs','API ガイド','API 文档')}
   </button>
  </aside>
  <div className="api-main" ref={main}>
   <div className={styles.heading}><h2>{tr('카페 주방 테스트','Test the café kitchen','カフェの厨房テスト','测试咖啡馆厨房')}</h2>
    <span data-online={state.machines.server.processes.backend}>
     mono-server · {state.machines.server.processes.backend?tr('실행 중','Running','稼働中','运行中'):tr('중지됨','Stopped','停止中','已停止')}
    </span>
   </div>
   <form className="request-bar" onSubmit={e=>{e.preventDefault();send();}}>
    <Select value={method} onValueChange={setMethod}>
     <SelectTrigger className="method-select" aria-label={tr('HTTP 메서드','HTTP method','HTTP メソッド','HTTP 方法')}><SelectValue/></SelectTrigger>
     <SelectContent>{['GET','POST','DELETE'].map(m=><SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent>
    </Select>
    <input data-testid="api-address" aria-label={tr('API 요청 주소','API request URL','API リクエスト先','API 请求地址')}
     value={url} onChange={e=>setUrl(e.target.value)} spellCheck={false}/>
    <button className="primary-button" data-testid="api-send" type="submit"><Send size={16}/>{tr('전송','Send','送信','发送')}</button>
   </form>
   {requestBody&&<div className="request-body">
    <header><Code2 size={16}/><b>{tr('요청 본문','Request body','リクエスト本文','请求正文')}</b><span>application/json</span></header>
    <textarea aria-label={tr('JSON 요청 본문','JSON request body','JSON リクエスト本文','JSON 请求正文')}
     data-testid="api-body" value={body} onChange={e=>setDraft(e.target.value)} spellCheck={false} rows={4}/>
   </div>}
   <Tabs value={tab} onValueChange={setTab} className="api-result-tabs">
    <TabsList variant="line">
     <TabsTrigger value="response" data-testid="api-response-tab">{tr('응답','Response','応答','响应')}</TabsTrigger>
     <TabsTrigger value="orders" data-testid="api-orders-tab"><Database size={15}/>{tr('서버 주문 기록','Server orders','サーバーの注文','服务器订单')} <span className="count">{state.orders.length}</span></TabsTrigger>
    </TabsList>
    <TabsContent value="response"><RequestResult state={state} exchange={exchange} lang={lang} previous={previous} order={requestBody}/></TabsContent>
    <TabsContent value="orders"><OrderRecords orders={state.orders} lang={lang}/></TabsContent>
   </Tabs>
  </div>
 </div>;
}

export function ServerView({state,onAction,queueCommand,onNavigate}:GameProps){
 const lang=useLanguage();
 const tr=(ko:string,en:string,ja:string,zh:string)=>copy(ko,en,ja,zh)[lang];
 const ready=state.serverReady,m=state.machines.server;
 const running=m.processes.backend;
 const kitchen=running&&m.backendSource?kitchenPreview(m.backendSource):null;
 return <div className={'server-app '+styles.server} data-no-translate>
  <header className="section-heading">
   <span className="eyebrow-text">{tr('가상 컴퓨터','Virtual machine','仮想マシン','虚拟机')}</span>
   <h1>{tr('카페 서버','Café server','カフェのサーバー','咖啡馆服务器')}</h1>
   <p>{tr('내 PC와 다른 컴퓨터입니다. 필요한 도구도 따로 준비해야 해요.',
    'This is a separate computer. Install the tools it needs here, too.',
    '自分の PC とは別のマシンです。必要なツールはこちらにも入れましょう。',
    '这是另一台计算机，需要在这里单独安装所需工具。')}</p>
  </header>
  <div className="server-grid">
   <section className="server-machine">
    <div className="server-symbol"><Server size={42}/><span className={'status-dot '+(ready?'mint':'')}/></div>
    <div className="server-machine-title">
     <h2>mono-server</h2><span>{ready?'Ubuntu 24.04 LTS':tr('운영체제 없음','No OS','OS 未導入','未安装操作系统')}</span>
    </div>
    <div className="server-badge">{ready?tr('가상 서버 준비됨','Server ready','サーバー準備完了','服务器已就绪')
     :state.mission<2?tr('세 번째 의뢰에서 지급','Available in chapter 3','第3章で入手','第 3 章开放')
      :tr('설치 준비','Ready to install','インストール可能','可以安装')}</div>
    <div className="machine-specs">
     <div><MemoryStick size={17}/><span>{tr('메모리','Memory','メモリ','内存')}</span><b>2 GB</b></div>
     <div><HardDrive size={17}/><span>{tr('스토리지','Storage','ストレージ','存储')}</span><b>20 GB</b></div>
     <div><Globe size={17}/><span>{tr('호스트','Host','ホスト','主机')}</span><b>mono-server</b></div>
    </div>
    {!ready?<button className="primary-button" data-testid="server-install" disabled={state.mission<2} onClick={()=>onAction({type:'install-server'})}>
     {state.mission<2?<LockKeyhole size={16}/>:<Power size={16}/>}{tr('Ubuntu 설치','Install Ubuntu','Ubuntu をインストール','安装 Ubuntu')}
    </button>:<button className="primary-button" data-testid="server-connect" onClick={()=>queueCommand('ssh dev@mono-server')}>
     <TerminalSquare size={16}/>{tr('터미널 접속','Open terminal','ターミナルで接続','通过终端连接')}
    </button>}
   </section>
   <section className="server-services">
    <h3><Activity size={19}/>{tr('서비스 상태','Service status','サービスの状態','服务状态')}</h3>
    <div className="service-row" data-testid="server-status">
     <span className={'status-dot '+(running?'mint':'')}/>
     <div><b>Python / Flask API</b><small>Port 8000{kitchen?.kind==='ready'&&' · '+kitchen.route}</small></div>
     <span className={running?'mint-text':'subtle'}>{running?tr('실행 중','Running','稼働中','运行中'):tr('중지됨','Stopped','停止中','已停止')}</span>
    </div>
    <h3>{tr('설치된 도구','Server tools','ツール','服务器工具')}</h3>
    <div className="installed-tools">{['git','python3','python3-pip'].map(tool=>
     <div key={tool}>
      {m.tools.includes(tool)?<CheckCircle2 size={16}/>:<span className="tool-uninstalled"/>}<span>{tool}</span>
      <small>{m.tools.includes(tool)?tr('설치됨','Installed','導入済み','已安装'):tr('미설치','Not installed','未導入','未安装')}</small>
     </div>)}</div>
    <button className="text-button" onClick={()=>onNavigate('https://docs.coocle.game/server')}>
     <BookOpen size={16}/>{tr('설치부터 실행까지 문서 읽기','Read the setup guide','セットアップガイドを読む','查看安装与启动指南')}
    </button>
   </section>
  </div>
  <section className="server-logs">
   <header><TerminalSquare size={17}/><b>{tr('서비스 로그','Service log','サービスログ','服务日志')}</b>
    <span>{tr('가상 컴퓨터의 실행과 요청 기록','Starts and requests','起動とリクエストの記録','启动与请求记录')}</span>
   </header>
   <pre data-testid="server-logs" tabIndex={0}>{state.logs.map(line=>serviceLog(line,lang)).join('\n')}</pre>
  </section>
 </div>;
}
