import {test} from 'node:test';
import assert from 'node:assert/strict';
import {handle} from '../netlify/functions/catalogo.mjs';

export function mockStore(){
 const data=new Map();
 return {
  async getWithMetadata(k){return structuredClone(data.get(k))},
  async get(k){return data.get(k)},
  async set(k,v){data.set(k,v)},
  async delete(k){data.delete(k)},
  async setJSON(k,v,o){
   if(o.onlyIfNew?data.has(k):data.get(k)?.etag!==o.onlyIfMatch)return {modified:false};
   const etag=crypto.randomUUID();
   data.set(k,{etag,data:v});
   return {modified:true,etag};
  }
 };
}
test('somente o proprietário altera o catálogo',async()=>{
 const store=mockStore(),user='tester',password=crypto.randomUUID();
 const call=(body,cookie='',pwd=password)=>handle(new Request('https://example.org/',{
  method:body?'POST':'GET',body:JSON.stringify(body),
  headers:{origin:'https://example.org','content-type':'application/json',cookie}
 }),store,user,pwd);
 const product={action:'save',name:'Areia',category:'areia',version:''};
 assert.equal((await call(product)).status,401);
 assert.equal((await call({action:'login',user,password:'errada'})).status,401);
 const login=await call({action:'login',user,password});
 assert.equal(login.status,200);
 const cookie=login.headers.get('set-cookie').split(';')[0];
 assert.equal((await call(product,cookie,'outra-senha-nova')).status,401);
 assert.equal((await call(product,cookie)).status,200);
 assert.equal((await call(product,cookie)).status,409);
 const {items,version}=await (await call()).json();
 assert.equal(items[0].name,'Areia');
 const del={action:'delete',version,id:items[0].id};
 assert.equal((await call(del)).status,401);
 assert.equal((await call(del,cookie)).status,200);
 assert.equal((await (await call()).json()).items.length,0);
});
