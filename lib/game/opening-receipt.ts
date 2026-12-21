import {calculateTotal, type Files} from './engine.ts';
import {kitchenPreview} from './cafe-backend.ts';
import {CAFE_TICKET} from './coach-display.ts';

/** The scripted first guest orders two drinks after the three-cup test.
 * Read only the deployed snapshot. Opening a recap must not add orders or XP. */
export function openingReceipt(files:Files|null){
 if(!files?.['app.js']||!files['server.py'])return null;
 const kitchen=kitchenPreview(files['server.py']);
 if(kitchen.kind!=='ready'||kitchen.get!==200||!kitchen.stored)return null;
 const quantity=2, price=CAFE_TICKET.price;
 try{
  const total=calculateTotal(files['app.js'],price,quantity);
  return total===price*quantity?{drink:kitchen.drink,quantity,total}:null;
 }catch{return null;}
}
