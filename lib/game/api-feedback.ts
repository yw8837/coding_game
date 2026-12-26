import {localizedCopy as copy} from './zh.ts';
import type {Language} from './translations.ts';
import type {GameState} from './engine.ts';
import {apiEndpoint} from './api-address.ts';

export type ApiExchange={method:string;url:string;body:string;status:number;data:unknown};

export function exampleOrder(lang:Language){
 const item=copy('아메리카노','Americano','アメリカーノ','美式咖啡')[lang];
 return JSON.stringify({item,quantity:2},null,2);
}

/** Preserve learner text and URLs. Translate only known notices from the virtual OS. */
export function serviceLog(line:string,lang:Language):string{
 if(lang==='ko')return line;
 if(line==='[system] 워크스테이션이 시작되었습니다.')return '[system] '+copy('','Workstation started','ワークステーションを起動','工作站已启动')[lang];
 if(line==='[mono-server] Ubuntu 24.04 설치 완료 · 가상 서버')return '[mono-server] Ubuntu 24.04 '+copy('','installed · virtual server','インストール完了・仮想サーバー','安装完成 · 虚拟服务器')[lang];
 if(line==='[local:5173] Vite 개발 서버 시작')return '[local:5173] Vite '+copy('','development server started','開発サーバーを起動','开发服务器已启动')[lang];
 if(/^\[(?:server|local):8000\] Python API 시작$/.test(line))return line.replace(/시작$/,copy('','started','起動','已启动')[lang]);
 if(/^\[release\] v1\.\d+\.0 · [^\n]+ 배포 완료$/.test(line))return line.replace(/배포 완료$/,copy('','deployed','公開完了','部署完成')[lang]);
 return line;
}

function details(result:ApiExchange){
 return result.data&&typeof result.data==='object'&&!Array.isArray(result.data)
  ?result.data as Record<string,unknown>:{};
}

export function apiErrorHint(result:ApiExchange,lang:Language){
 const tr=(ko:string,en:string,ja:string,zh:string)=>copy(ko,en,ja,zh)[lang];
 switch(result.status){
  case 0:{
   switch(details(result).error){
    case 'INVALID_URL':return tr('주소의 호스트와 포트 번호를 확인하세요.','Check the host and port in the address.','アドレスのホスト名とポート番号を確認しよう。','请检查地址中的主机名和端口。');
    case 'INVALID_HOST':return tr('카페 서버의 이름은 mono-server예요. localhost는 내 PC예요.','The café server is mono-server. localhost is your PC.','カフェのサーバー名は mono-server。localhost は自分の PC です。','咖啡馆的服务器名为 mono-server。localhost 代表自己的电脑。');
    case 'INVALID_PORT':return tr('카페 API는 8000번 포트에서 요청을 받아요.','The café API listens on port 8000.','カフェの API はポート 8000 で待ち受けます。','咖啡馆 API 监听 8000 端口。');
    case 'INVALID_SCHEME':return tr('이 연습 서버 주소는 http://로 시작해요.','This practice server uses http://.','この練習用サーバーのアドレスは http:// から始まります。','这台练习服务器使用 http://。');
    default:return tr('해당 컴퓨터의 터미널에서 Python 서버가 실행 중인지 확인하세요.','Check the terminal on that machine. Is the Python server running?','接続先のターミナルで Python サーバーが動いているか確認しよう。','请在目标计算机的终端中检查 Python 服务器是否正在运行。');
   }
  }
  case 400:return tr('JSON을 읽을 수 없어요. 큰따옴표, 쉼표와 중괄호를 확인하세요.','Invalid JSON. Check double quotes, commas and braces.','JSONを読み込めません。ダブルクォート、カンマ、波かっこを確認しよう。','JSON 无法解析。请检查双引号、逗号和大括号。');
  case 404:return tr('이 경로를 찾지 못했어요. 보낸 주소와 서버의 경로를 비교해 보세요.','Path not found. Compare your address with the route in the server file.','このパスは見つかりません。送信先とサーバーのルートを見比べよう。','找不到路径。请对比请求地址和服务器文件中的路由。');
  case 405:return tr('주소는 맞지만 동작이 달라요. 메뉴 조회와 주문 전송은 메서드가 달라요.','Right path, wrong method. Reading the menu and placing an order use different methods.','パスは合っています。メニューの取得と注文の送信ではメソッドが違います。','路径正确，但方法不对。获取菜单与提交订单使用不同的方法。');
  case 422:return details(result).field==='item'
   ?tr('item에 메뉴 이름을 큰따옴표로 감싸서 적어 보세요. 빈칸은 주문할 수 없어요.','Give item a drink name in double quotes. A blank name cannot be ordered.','item にドリンク名をダブルクォートで囲んで入力しよう。空欄では注文できません。','请在 item 中用双引号填写饮品名称，不能留空。')
   :tr('quantity에 1~99 사이의 정수를 적어 보세요. 숫자에는 따옴표를 붙이지 않아요.','Use a whole number from 1 to 99 for quantity. Leave the number unquoted.','quantity には 1〜99 の整数を使おう。数値には引用符を付けません。','quantity 需要使用 1 到 99 的整数。数字不用加引号。');
  case 507:return tr('저장 공간이 부족해서 주문을 넣지 못했어요. 주문을 짧게 하거나 작업실의 이미지를 줄여 보세요.','Not enough save space. Try a shorter order or a smaller project image.','保存容量が足りません。注文を短くするか作品の画像を小さくしよう。','存档空间不足。请缩短订单内容或压缩项目图片。');
  default:return tr('서버 코드와 서비스를 확인하세요.','Check the server code and service.','サーバーのコードと稼働状況を確認しよう。','请检查服务器代码和服务状态。');
 }
}

export const apiStatusLabels:Record<number,string>={
 200:'OK',201:'Created',400:'Bad Request',404:'Not Found',405:'Method Not Allowed',
 422:'Unprocessable Content',500:'Internal Server Error',507:'Insufficient Storage',
};

type Outcome='error'|'local-menu'|'wrong-path'|'menu'|'unsaved'|'local-order'|'stored'|'cleared';
type ApiReceipt={kind:Outcome;text:string;item?:string;quantity?:number;id?:number};
type Ledger=Pick<GameState,'orders'|'localOrders'|'apiEvidence'>;

export function apiReceipt(state:Ledger,exchange:ApiExchange,lang:Language):ApiReceipt{
 const tr=(ko:string,en:string,ja:string,zh:string)=>copy(ko,en,ja,zh)[lang];
 const endpoint=apiEndpoint(exchange.url);
 if('error' in endpoint||exchange.status>=400||!exchange.status){
  return {kind:'error',text:apiErrorHint(exchange,lang)};
 }
 const local=endpoint.machine==='local';
 if(exchange.status===200){
  if(local)return {kind:'local-menu',text:tr(
   '내 PC의 메뉴예요. 손님이 접속할 mono-server에도 요청해 보세요.',
   'That menu came from your PC. Try mono-server, where customers connect.',
   '自分の PC からの応答です。お客さんが使う mono-server にも送ってみよう。',
   '这是自己电脑上的菜单。试着向顾客使用的 mono-server 发送请求。')};
  if(endpoint.path!=='/api/menu')return {kind:'wrong-path',text:tr(
   '이 주소에서는 메뉴가 열리네요. 손님이 쓰는 경로와 같은가요?',
   'The menu opens here. Is this the path customers use?',
   'ここではメニューが開きます。お客さんが使うパスと同じかな？',
   '这里可以打开菜单。这是顾客访问的路径吗？')};
  if(!state.apiEvidence.menu)return {kind:'cleared',text:tr(
   '이전 서버의 응답이에요. 지금 실행 중인 서버에서 다시 확인하세요.',
   'This was the previous server’s response. Check the running server again.',
   '以前のサーバーの応答です。今のサーバーでもう一度確認しよう。',
   '这是之前服务器的响应。请重新检查当前正在运行的服务器。')};
  return {kind:'menu',text:state.apiEvidence.order
   ?tr('메뉴와 주문 기록을 모두 확인했어요.','The menu and the saved order both check out.','メニュー取得と注文の記録を確認できました。','菜单和订单记录都已确认。')
   :tr('손님이 메뉴를 볼 수 있어요. 이제 주문도 주방에 남는지 확인해 보세요.','Customers can see the menu. Does the kitchen keep their orders?','お客さんにメニューが届きました。注文も厨房に残るかな？','顾客能看到菜单了。再看看厨房能否保留订单。')};
 }
 const record=details(exchange);
 if(!record.stored)return {kind:'unsaved',text:tr(
  '응답은 왔지만 주문은 남지 않았어요. server.py에서 주문을 보관하는 조건을 확인하세요.',
  'The server replied, but the ticket was lost. Check when server.py saves an order.',
  '応答はありましたが、注文は残っていません。server.py で注文を保存する条件を調べよう。',
  '收到了响应，但订单没有保存。检查 server.py 中保存订单的条件。')};
 const saved=(local?state.localOrders:state.orders)
  .find(row=>row.id===record.id&&row.item===record.item&&row.quantity===record.quantity);
 if(!saved)return {kind:'cleared',text:tr(
  '이전 응답이에요. 지금 주문 목록에는 없어요. 서버를 다시 켰다면 주문도 다시 보내세요.',
  'This is an earlier response. The ticket is gone. Send it again after a restart.',
  'これは前の応答です。今の注文一覧にはありません。再起動後は注文を送り直そう。',
  '这是之前的响应，当前列表中没有这笔订单。服务器重启后，请重新下单。')};
 if(local)return {...saved,kind:'local-order',text:tr(
  '내 PC에만 저장했어요. 카페 주방으로 보내려면 mono-server를 선택하세요.',
  'Saved on your PC only. Send it to mono-server for the café kitchen.',
  '保存先は自分の PC です。カフェの厨房に送るには mono-server を使おう。',
  '只保存在自己的电脑上。要发给咖啡馆厨房，请使用 mono-server。')};
 return {...saved,kind:'stored',text:state.apiEvidence.menu
  ?tr('주방에서 주문을 받았어요. 메뉴와 주문 기록을 모두 확인했어요.','Ticket in the kitchen. Both checks passed.','厨房に注文が届きました。メニューと注文、両方とも確認できました。','厨房已收到订单。菜单和订单均已确认。')
  :tr('주방에서 주문을 받았어요. 손님에게 메뉴도 보이는지 확인해 보세요.','Ticket in the kitchen. Can customers see the menu too?','厨房に注文が届きました。お客さんにメニューが見えるかも確認しよう。','厨房已收到订单。再确认顾客能否看到菜单。')};
}

export function isPreviousRequest(exchange:ApiExchange,method:string,url:string,body:string){
 return exchange.method!==method||exchange.url!==url||(method==='POST'&&exchange.body!==body);
}
