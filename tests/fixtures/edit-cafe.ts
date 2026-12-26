import {act,projectFiles,type GameState} from '../../lib/game/engine.ts';
import type {GameEdition} from '../../lib/game/edition.ts';

/** Build test states through real edit actions. No assisted path in the game writes these answers. */
type FixtureEdit='title-cafe'|'title-bakery'|'width-fit'|'width-wide'|'multiply'|'add'|'route-menu'|'keep-orders'|'discard-orders';
export function editCafeFixture(state:GameState,action:FixtureEdit,edition:GameEdition='full'):GameState {
 if(!state.repo||state.completed.includes(state.mission))throw new Error('No editable café chapter');
 const fs=projectFiles(state);
 const edit=(path:string,content:string)=>act(state,{type:'edit',path,content},edition);
 switch(action){
  case 'title-cafe':case 'title-bakery':return edit('index.html',fs['index.html'].replace(/(<h1\b[^>]*>)[\s\S]*?(<\/h1>)/i,'$1'+(action==='title-cafe'?'모노 카페':'달빛 빵집')+'$2'));
  case 'width-fit':case 'width-wide':return edit('style.css',fs['style.css'].replace(/(\.menu-grid\s*\{[^}]*?\bwidth\s*:)\s*[^;]+;/,'$1 '+(action==='width-fit'?'100%':'960px')+';'));
  case 'multiply':case 'add':return edit('app.js',fs['app.js'].replace(/(return\s+price\s*)[+*\/-](\s*quantity)/,'$1'+(action==='multiply'?'*':'+')+'$2'));
  case 'route-menu':return edit('server.py',fs['server.py'].replace(/^MENU_PATH\s*=.*$/m,'MENU_PATH = "/api/menu"'));
  case 'keep-orders':case 'discard-orders':return edit('server.py',fs['server.py'].replace(/^SAVE_ORDERS\s*=.*$/m,'SAVE_ORDERS = '+(action==='keep-orders'?'True':'False')));
 }
}
