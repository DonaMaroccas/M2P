// A cópia local não tem autorização para gravar no catálogo compartilhado.
(()=>{
 const allowed=/^deliveryPets_(clients|deliveries|bathgroom|stars|lastStore|(?:replenishment(?:Selected)?|qty|history)_[a-zA-Z0-9_-]+)$/;
 const snapshot=()=>({app:'Delivery Pets',version:1,exportedAt:new Date().toISOString(),
   data:Object.fromEntries(Object.keys(localStorage).filter(k=>allowed.test(k)).map(k=>[k,localStorage.getItem(k)]))});
 function download(copy){
   const a=document.createElement('a');
   a.href=URL.createObjectURL(new Blob([JSON.stringify(copy)],{type:'application/json'}));
   a.download='delivery-pets-'+copy.exportedAt.slice(0,10)+'.json';
   a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
 }
 const db=new Promise((resolve,reject)=>{
   const req=indexedDB.open('DeliveryPetsBackup',1);
   req.onupgradeneeded=()=>req.result.createObjectStore('copies');
   req.onsuccess=()=>resolve(req.result);
   req.onerror=()=>reject(req.error);
 });
 async function daily(){
   const store=(await db).transaction('copies','readwrite').objectStore('copies');
   const req=store.get('last');
   req.onsuccess=()=>{
     const copy=snapshot();
     if(Object.keys(copy.data).length && (!req.result || day(0,new Date(req.result.exportedAt))!==day()))store.put(copy,'last');
   };
 }
 const warn=()=>el('backup-note').textContent='Cópia automática indisponível. Exporte um arquivo manualmente.';
 daily().catch(warn);
 setInterval(()=>daily().catch(warn),60000);
 el('backup-now').onclick=()=>download(snapshot());
 el('backup-last').onclick=async()=>{
   try{
     const req=(await db).transaction('copies').objectStore('copies').get('last');
     req.onsuccess=()=>req.result?download(req.result):showToast('Ainda não há cópia automática.','error');
   }catch{warn()}
 };
 el('restore-data').onchange=async event=>{
   const input=event.target,file=input.files[0];
   if(!file)return;
   try{
     const copy=JSON.parse(await file.text());
     if(copy.app!=='Delivery Pets'||copy.version!==1||!copy.data)throw Error();
     const before=snapshot().data, changes={};
     for(const [key,value] of Object.entries(copy.data)){
       if(!allowed.test(key) || typeof value!=='string')continue;
       if(key==='deliveryPets_lastStore'){if(stores.includes(value))changes[key]=value;continue}
       const list=JSON.parse(value);
       if(!list||typeof list!=='object'||/[<>]/.test(value))throw Error();
       if(/^deliveryPets_(clients|deliveries|bathgroom)$/.test(key)){
         if(!Array.isArray(list)||list.some(r=>!r || typeof r.id!=='string'||!/^[\w-]+$/.test(r.id)))throw Error();
         if(key==='deliveryPets_deliveries'&&list.some(r=>typeof r.valor!=='string'||(r.due && !/^\d{4}-\d{2}-\d{2}$/.test(r.due))))throw Error();
         if(key==='deliveryPets_clients'&&list.some(r=>typeof r.nome!=='string'))throw Error();
         const merged=new Map(JSON.parse(before[key]||'[]').map(item=>[item.id,item]));
         list.forEach(item=>merged.set(item.id,item));
         changes[key]=JSON.stringify([...merged.values()]);
       }else{
         if(/^deliveryPets_(stars|history_|replenishmentSelected_)/.test(key)!==Array.isArray(list))throw Error();
         changes[key]=value;
       }
     }
     if(!Object.keys(changes).length)throw Error();
     if(!confirm('Mesclar cadastros e substituir listas e registros de mesmo ID? O catálogo do Netlify não será alterado.'))return;
     const written=[];
     try{for(const [key,value] of Object.entries(changes)){localStorage.setItem(key,value);written.push(key)}}
     catch(error){for(const key of written.reverse())before[key]===undefined?localStorage.removeItem(key):localStorage.setItem(key,before[key]);throw error}
     location.reload();
   }catch{showToast('Confira o arquivo de backup e o espaço disponível.','error')}
   finally{input.value=''}
 };
})();
