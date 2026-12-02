import {inflateSync} from 'node:zlib';
import type {Page} from '@playwright/test';
/** Chromium's 1×1 PNG screenshot. The first pixel has no filter neighbours. */
export async function pixel(page:Page,x:number,y:number){
  const bytes=await page.screenshot({type:'png',scale:'css',clip:{x:Math.floor(x),y:Math.floor(y),width:1,height:1}});
  const data:Buffer[]=[];for(let i=8;i<bytes.length;){const n=bytes.readUInt32BE(i);if(bytes.toString('ascii',i+4,i+8)==='IDAT')data.push(bytes.subarray(i+8,i+8+n));i+=n+12;}
  const line=inflateSync(Buffer.concat(data));return [line[1],line[2],line[3]];
}
