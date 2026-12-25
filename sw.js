// Não armazenar páginas ou respostas privadas do servidor em cache.
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{
    if(event.request.mode==='navigate')event.respondWith(fetch(event.request).catch(()=>new Response('Sem conexão. Reconecte e abra o Delivery Pets novamente.',{headers:{'Content-Type':'text/plain;charset=utf-8'}})));
});
