import type {MachineId} from './engine.ts';

export const API_HOST='mono-server';
export const API_ORIGIN='http://'+API_HOST+':8000';
export const MENU_ADDRESS=API_ORIGIN+'/api/menu';
export const ORDER_ADDRESS=API_ORIGIN+'/api/orders';

type Endpoint={machine:MachineId;path:string}|{error:'INVALID_URL'|'INVALID_HOST'|'INVALID_PORT'|'INVALID_SCHEME'};

/** Resolve addresses only inside the simulated workspace. No network I/O. */
export function apiEndpoint(address:string):Endpoint{
 let url:URL;
 const raw=address.trim();
 try{
  url=new URL(raw.startsWith('/')?API_ORIGIN+raw:raw);
 }catch{
  return {error:'INVALID_URL'};
 }
 if(url.protocol!=='http:')return {error:'INVALID_SCHEME'};
 if(![API_HOST,'localhost','127.0.0.1'].includes(url.hostname))return {error:'INVALID_HOST'};
 if(url.port!=='8000')return {error:'INVALID_PORT'};
 return {machine:url.hostname===API_HOST?'server':'local',path:url.pathname};
}
