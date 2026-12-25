import {getStore} from '@netlify/blobs';
import {randomUUID, createHmac, timingSafeEqual, createHash} from 'node:crypto';

const groups = new Set('racaoCachorro racaoGato areia passarinho avulsa sache remedio shampoo canaletado prateleira saco15kg saco10kg produtosLoja'.split(' '));
const cookie='__Host-m2p_catalogo';
const ttl=900;
const digest=value=>createHash('sha256').update(value).digest();
const same=(a,b)=>typeof a==='string' && timingSafeEqual(digest(a),digest(b));
const result=(body,status=200,headers={})=>Response.json(body,{status,headers:{'Cache-Control':'no-store',...headers}});
const error=(message,status)=>result({message},status);
const setCookie=value=>({'Set-Cookie':cookie+'='+value+'; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age='+(value?ttl:0)});

export async function handle(req,store,user,password){
  const url=new URL(req.url);
  if(req.method==='GET'){
    const photo=url.searchParams.get('foto');
    if(photo){
      if(!/^[a-f0-9-]{36}$/.test(photo))return new Response(null,{status:404});
      const data=await store.get('foto/'+photo,{type:'arrayBuffer'});
      return new Response(data,{status:data?200:404,headers:{'Content-Type':'image/jpeg','X-Content-Type-Options':'nosniff','Cache-Control':data?'public,max-age=86400':'no-store'}});
    }
    const record=await store.getWithMetadata('products',{type:'json'});
    return result({items:record?.data||[],version:record?.etag||''});
  }
  if(req.method!=='POST')return error('Método inválido.',405);
  if(req.headers.get('origin')!==url.origin || req.headers.get('content-type')!=='application/json')return error('Origem inválida.',403);
  const body=await req.json().catch(()=>null);
  if(!body)return error('Dados inválidos.',400);
  if(body.action==='logout')return result({},200,setCookie(''));
  if(!user || !password || password.length<12)return error('Configure ADMIN_USER e ADMIN_PASSWORD (mínimo 12 caracteres) nas variáveis do Netlify e faça um novo deploy.',503);
  const sign=expiry=>createHmac('sha256',password).update(JSON.stringify([user,expiry])).digest('base64url');
  if(body.action==='login'){
    if(!same(body.user,user)||!same(body.password,password))return error('Login ou senha incorretos.',401);
    const expiry=String(Date.now()+ttl*1000);
    return result({},200,setCookie(expiry+'.'+sign(expiry)));
  }
  const [expiry,signature]=(req.headers.get('cookie')||'').match(/(?:^|;\s*)__Host-m2p_catalogo=([^;]+)/)?.[1]?.split('.')||[];
  if(!(Number(expiry)>Date.now())||!same(signature,sign(expiry)))return error('Entre novamente para administrar o catálogo.',401);
  const current=await store.getWithMetadata('products',{type:'json'});
  if(body.version!==(current?.etag||''))return error('Outro dispositivo alterou o catálogo. Confira os dados e tente novamente.',409);
  const items=current?.data||[];
  const index=items.findIndex(p=>p.id===body.id);
  if(body.id && index<0)return error('Produto não encontrado.',404);
  const old=items[index];
  let newPhoto;
  if(body.action==='delete' && old)items.splice(index,1);
  else if(body.action==='save'){
    const name=typeof body.name==='string'?body.name.trim():'';
    if(!name || name.length>100 || !groups.has(body.category))return error('Confira nome e categoria.',400);
    let photo=body.clear?'':old?.photo||'';
    if(body.image){
      if(typeof body.image!=='string'||body.image.length>1500000||!body.image.startsWith('data:image/jpeg;base64,'))return error('Foto inválida ou grande demais.',400);
      const bytes=Buffer.from(body.image.split(',')[1],'base64');
      if(bytes[0]!==255||bytes[1]!==216||bytes[2]!==255)return error('Foto inválida.',400);
      newPhoto=photo=randomUUID();
      await store.set('foto/'+photo,new Uint8Array(bytes));
    }
    const animal=['cachorro','gato','outro'].includes(body.animal)?body.animal:'';
    const item={id:old?.id||randomUUID(),name,category:body.category,photo,animal};
    if(old)items[index]=item;
    else items.push(item);
  }else return error('Ação inválida.',400);
  const write=await store.setJSON('products',items,current?{onlyIfMatch:current.etag}:{onlyIfNew:true});
  if(!write.modified){
    if(newPhoto)await store.delete('foto/'+newPhoto);
    return error('Catálogo atualizado em outro dispositivo. Confira e tente novamente.',409);
  }
  if(old?.photo && !items.some(p=>p.photo===old.photo))await store.delete('foto/'+old.photo).catch(()=>{});
  return result({items,version:write.etag});
}
export default async req=>{
  try{
    return await handle(req,getStore({name:'m2p-catalogo',consistency:'strong'}),process.env.ADMIN_USER,process.env.ADMIN_PASSWORD);
  }catch{return error('Não foi possível acessar o catálogo no Netlify.',500)}
};
export const config={rateLimit:{windowSize:60,windowLimit:90,aggregateBy:['ip']}};
