import type {CoachStage} from './coach.ts';
import {localizedCopy as c} from './zh.ts';

// The task title names the problem. The next line tells the player what to
// touch and which change to look for, even when the repair window is hidden.
const cues={
 prepare:c('민서와 파일을 열거나 터미널에서 직접 준비해요. 수리는 내가 맡아요.',
  'Open the files with Minseo or set up in Terminal. You make the repairs.',
  'ミンソとファイルを開くか、ターミナルで準備しよう。修理は自分の出番。',
  '让敏瑞帮忙打开文件，或在终端里自己准备。修复要靠你动手。'),
 inspect:c('손님 휴대폰에서 잘못된 간판이나 잘린 메뉴를 누르면 관련 코드가 열려요.',
  'On the phone, pick the wrong sign or the cut-off menu to open its code.',
  'スマホの店名か、見切れたメニューを選ぶと、直すコードが開くよ。',
  '点手机上写错的店名或被切掉的菜单，看看对应的代码。'),
 sign:c('제목 글자를 고치면 손님 화면의 간판도 바뀌어요. 확인하고 저장해요.',
  'Edit the heading. Watch the shop sign change on the phone, then save.',
  '見出しを書き換えて、スマホの看板が変わるのを確かめたら保存しよう。',
  '修改标题，看看手机上的招牌有没有变，再保存。'),
 size:c('메뉴 너비를 바꾸고 휴대폰 크기를 바꿔 봐요. 세 음료 모두 주문할 수 있나요?',
  'Edit the menu width and try another phone size. Can you order all three drinks?',
  'メニューの幅を変え、別の画面サイズでも3品すべて注文できるか試そう。',
  '改一下菜单宽度，再换个屏幕尺寸。三种饮品都能下单吗？'),
 rule:c('계산식을 바꾼 뒤 음료나 잔 수를 바꿔 보세요. 두 금액이 계속 맞나요?',
  'Edit the rule, then switch drinks or change the cup count. Do both prices still match?',
  '式を直したら、飲み物や杯数を変えよう。2つの金額は同じになるかな？',
  '改完算式，再换种饮品或改变杯数。两边的金额还一致吗？'),
 serve:c('첫 손님의 주문서와 잔 수를 맞춰 음료를 건네세요.',
  'Match the number of cups on the first ticket, then serve the drinks.',
  '最初の注文票と同じ杯数を用意して、飲み物を渡そう。',
  '按第一张订单上的杯数备好饮品，再递给顾客。'),
 route:c('손님이 보낸 요청과 서버가 찾는 주소를 비교해요. 어디서 길이 갈라졌나요?',
  'Compare the address on the request with the one the server listens for.',
  'お客さんが頼んだ宛先と、サーバーが待ち受けている宛先を見比べよう。',
  '对比顾客请求的地址和服务器等候请求的地址，哪里不一样？'),
 keep:c('주방의 주문이 사라져요. 저장 단계를 골라 어떤 조건에서 기록이 남는지 찾아요.',
  'Select the storage step in the kitchen. When does an order actually get recorded?',
  '厨房で保存の段階を選んで、どんな条件で注文票が残るのか調べよう。',
  '在后厨选择保存这一步。满足什么条件，订单才会留下记录？'),
 connect:c('수정한 서버를 켜고 가게 밖에서 접속할 준비를 해요.',
  'Start the updated café server so customers outside the shop can reach it.',
  '直したサーバーを起動して、店の外からも注文できるようにしよう。',
  '启动修好的服务器，让店外的顾客也能访问。'),
 menu:c('손님에게 메뉴를 보내고 어떤 음료 목록이 돌아오는지 확인해요.',
  'Send the menu and see which drinks come back in the response.',
  'メニューを送って、応答にどの飲み物が入っているか確かめよう。',
  '发送菜单，检查响应里返回了哪些饮品。'),
 order:c('세 잔을 다시 주문해요. 성공 응답 뒤에 실제 주문서가 남는지 확인해요.',
  'Order three cups again. After the reply, look for the ticket in the kitchen.',
  '3杯注文し直して、応答の後も厨房に注文票が残るか確かめよう。',
  '重新下单三杯。收到回复后，看看后厨有没有留下订单。'),
 trial:c('결과 검사로 휴대폰과 PC에서 메뉴가 모두 보이는지 확인해요.',
  'Run the checks to test both phone and desktop menus.',
  '検査を実行して、スマホとPCの両方でメニューが見えるか確かめよう。',
  '运行检查，确认手机和电脑上都能看清菜单。'),
 deliver:c('검사를 통과했어요. 지우에게 전달해야 손님도 고친 화면을 써요.',
  'Checks passed. Send the repair to Jiwoo so customers can use it.',
  '検査に合格！ ジウに届けると、お客さんも修正版を使えるよ。',
  '检查通过！交给智友，顾客就能用上修好的版本了。'),
 complete:c('메시지에서 지우의 답장을 확인해요.',
  'Open Messages to see Jiwoo’s reply.',
  'メッセージでジウの返事を読もう。',
  '打开消息，看看智友的回信。'),
} satisfies Record<CoachStage,ReturnType<typeof c>>;

export function coachCue(stage:CoachStage,mission:number,served:number) {
 if(stage==='inspect'&&mission===1)return c(
  '계산대에서 세 잔을 담아 주문해요. 영수증의 금액이 얼마씩 올라가나요?',
  'Add three cups at the till and send the order. How much does each cup add?',
  'レジで3杯にして注文しよう。1杯増やすごとにいくら増えるかな？',
  '在收银台加到三杯再下单。每多一杯，总价增加多少？');
 if(stage==='serve'&&served>0)return c(
  '다른 손님의 영수증 두 장을 비교한 뒤 전체 검사로 넘어가요.',
  'Compare the two new receipts, then continue to the full checks.',
  '別のお客さんのレシート2枚を見比べて、全体の検査へ進もう。',
  '对照另外两张小票，然后进入完整检查。');
 if(stage==='trial'&&mission===1)return c(
  '전체 검사를 실행해요. 마지막 한 잔을 취소한 손님도 확인해야 해요.',
  'Run all checkout tests, including an order where the last cup was removed.',
  '最後の1杯も取り消した注文を含めて、レジを検査しよう。',
  '运行完整检查，别漏了取消最后一杯的订单。');
 if(stage==='trial'&&mission===2)return c(
  '메뉴 응답과 주방 주문서를 함께 검사해요.',
  'Check the returned menu and the order saved in the kitchen.',
  '返ってきたメニューと厨房に残った注文票を一緒に検査しよう。',
  '一起检查返回的菜单和保存在后厨的订单。');
 return cues[stage];
}
