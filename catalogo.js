(()=>{
 const api='/.netlify/functions/catalogo';
 const $=id=>document.getElementById(id);
 const groups={racaoCachorro:'Ração cachorro',racaoGato:'Ração gato',areia:'Areia',passarinho:'Passarinho',avulsa:'Avulsa',sache:'Sachê',remedio:'Remédio',shampoo:'Shampoo',canaletado:'Canaletado',prateleira:'Prateleira',saco15kg:'Saco fechado 15 kg',saco10kg:'Saco fechado 10 kg',produtosLoja:'Produtos para loja'};
 const dialog=document.createElement('dialog');
 dialog.id='catalog-panel';
 dialog.innerHTML=`
 <div class="panel-heading"><h2>Administrar catálogo</h2><button type="button" id="leave-catalog">Fechar</button></div>
 <p id="catalog-alert" role="alert"></p>
 <form id="catalog-login">
 <label>Login<input class="input-field" name="user" autocomplete="username" required autofocus></label>
 <label>Senha<input class="input-field" name="password" type="password" autocomplete="current-password" required></label>
 <button class="btn btn-primary">Entrar</button></form>
 <section id="catalog-editor" hidden>
 <form id="catalog-create">
 <label>Produto<input class="input-field" name="product" required maxlength="100"></label>
 <label>Categoria<select name="category" class="input-field"></select></label>
 <label>Animal<select name="animal" class="input-field"><option value="">Automático</option><option value="cachorro">Cachorro</option><option value="gato">Gato</option><option value="outro">Outro</option></select></label>
 <label>Foto<input name="photo" type="file" accept="image/*" class="input-field"></label>
 <label><input type="checkbox" name="clearPhoto"> Remover foto atual</label>
 <button class="btn btn-primary">Salvar produto</button><button type="reset">Limpar</button>
 </form><div id="admin-products" class="products"></div></section>`;
 document.body.append(dialog);
 const login=$('catalog-login'), form=$('catalog-create'), editor=$('catalog-editor');
 for(const [id,label] of Object.entries(groups))form.elements.category.add(new Option(label,id));
 let items=[],version='',editId='',timer,busy=false;
 async function request(body){
   const response=await fetch(api,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{cache:'no-store'});
   const data=await response.json().catch(()=>null);
   if(!data)throw Error('Catálogo indisponível. Verifique o deploy das funções no Netlify.');
   if(!response.ok){
     if(response.status===401)lock();
     if(response.status===409){form.reset();await refresh()}
     throw Error(data.message||'Não foi possível concluir a operação.');
   }
   return data;
 }
 function lock(){
   clearTimeout(timer);
   login.reset();form.reset();editor.hidden=true;login.hidden=false;
   $('leave-catalog').textContent='Fechar';
   $('admin-products').replaceChildren();
 }
 dialog.onclose=()=>{lock();request({action:'logout'}).catch(()=>{})};
 $('leave-catalog').onclick=()=>dialog.close();
 $('manage-products').onclick=()=>{
   lock();$('catalog-alert').textContent='';dialog.showModal();
 };
 async function run(fn){
   if(busy)return;
   busy=true;$('catalog-alert').textContent='';
   try{await fn()}catch(error){$('catalog-alert').textContent=error.message;dialog.scrollTop=0}
   finally{busy=false}
 }
 login.onsubmit=event=>{
   event.preventDefault();
   run(async()=>{
     await request({action:'login',user:login.elements.user.value.trim(),password:login.elements.password.value});
     login.reset();
     if(!dialog.open)return;
     login.hidden=true;editor.hidden=false;$('leave-catalog').textContent='Sair';
     timer=setTimeout(()=>{lock();$('catalog-alert').textContent='Sessão encerrada. Entre novamente.'},900000);
     await refresh();
   });
 };
 form.onreset=()=>{editId=''};
 async function compress(file){
   if(!file)return '';
   if(file.size>12000000)throw Error('Use uma imagem de até 12 MB.');
   const img=await createImageBitmap(file);
   const scale=Math.min(1,800/Math.max(img.width,img.height));
   const canvas=document.createElement('canvas');
   canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));
   const ctx=canvas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);
   ctx.drawImage(img,0,0,canvas.width,canvas.height);img.close();
   return canvas.toDataURL('image/jpeg',0.8);
 }
 async function write(body){
   const next=await request({...body,version});
   form.reset();render(next);
   $('catalog-alert').textContent='Catálogo atualizado.';dialog.scrollTop=0;
 }
 form.onsubmit=event=>{
   event.preventDefault();
   run(async()=>write({action:'save',id:editId,name:form.elements.product.value,category:form.elements.category.value,animal:form.elements.animal.value,clear:form.elements.clearPhoto.checked,image:await compress(form.elements.photo.files[0])}));
 };
 function card(p){
   const box=document.createElement('article');
   if(p.photo){
     const img=new Image();img.loading='lazy';img.alt='';img.src=api+'?foto='+encodeURIComponent(p.photo);box.append(img);
   }
   const name=document.createElement('strong'),group=document.createElement('small');
   name.textContent=p.name;group.textContent=groups[p.category];box.append(name,group);
   function button(label,click){
     const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=click;box.append(b);
   }

     button('Editar',()=>{form.reset();editId=p.id;form.elements.product.value=p.name;form.elements.category.value=p.category;form.elements.animal.value=p.animal||'';dialog.scrollTop=0;form.elements.product.focus()});
     button('Excluir',()=>{if(confirm('Excluir '+p.name+'?'))run(()=>write({action:'delete',id:p.id}))});

   return box;
 }
 function render(data){
   const firstLoad=!version && !replenishmentCatalog.length;
   items=data.items;version=data.version;
   replenishmentCatalog=items.map(p=>{
     const sack=['saco10kg','saco15kg'].includes(p.category);
     const category=sack?'sacoFechado':p.category;
     return {...p,category,weight:sack?p.category.slice(4):'',animal:p.animal||inferredCatalogAnimal(category),
       image:p.photo?api+'?foto='+encodeURIComponent(p.photo):''};
   });
   if(firstLoad && replenishmentCatalog.length)expandedCatalogCategories.add(replenishmentCatalog[0].category);
   $('catalog-state').textContent='';
   renderCatalogProducts();
   updateReplenishmentMessage(false);
   if(!editor.hidden)$('admin-products').replaceChildren(...items.map(card));
 }
 async function refresh(){
   const before=version;
   try{
     const data=await request();
     if(version===before && (data.version!==before || !editor.hidden || $('catalog-state').textContent || !items.length))render(data);
   }catch(e){$('catalog-state').textContent=e.message;if(dialog.open)throw e}
 }

 const visible=()=>!document.hidden && !dialog.open && $('replenishment-screen').classList.contains('active');
 function check(){if(visible()&&!busy)refresh().catch(()=>{})}
 new MutationObserver(check).observe($('replenishment-screen'),{attributes:true,attributeFilter:['class']});
 document.addEventListener('visibilitychange',check);
 setInterval(check,15000);
 check();
})();
