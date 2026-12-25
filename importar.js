let importedOrder=null;
function parseMarketOrder(text){
    const lines=text.replace(/\\/g,'').replace(/\*/g,'').split(/\r?\n/).map(l=>l.trim()).filter(Boolean);
    const data={products:[]};
    const labels={'nome':'name','telefone':'phone','celular':'phone','endereco':'address','ponto de referencia':'reference','referencia':'reference','produtos solicitados':'products','produtos':'products','resumo do pedido':'summary','subtotal':'subtotal','total estimado':'estimate','total':'total','entrega':'fee','frete':'fee','forma de pagamento':'payment','pagamento':'payment','forma de recebimento':'receipt','horario':'time','dados do cliente':'client'};
    let section='';
    for(const line of lines){
        const clean=line.replace(/^[^\p{L}\d]+/u,'');
        const label=clean.split(':')[0].normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
        if(/^atencao\b/.test(label))break;
        let value=line;
        if(Object.hasOwn(labels,label)){
            section=labels[label];
            value=clean.slice(clean.indexOf(':')+1).trim();
            if(!clean.includes(':')||!value)continue;
        }
        if(section==='products')data.products.push(value.replace(/^[-•]+\s*/,''));
        else if(section==='address')data.address=[data.address,value].filter(Boolean).join(', ');
        else if(section && !data[section])data[section]=value;
    }
    return data;
}
function priceInCents(text){
    const raw=(text||'').replace(/^R\$\s*/i,'').trim();
    if(!/^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d{1,2})?$/.test(raw))return null;
    const n=Math.round(Number(raw.replaceAll('.','').replace(',','.'))*100);
    return Number.isSafeInteger(n)?n:null;
}
function decimal(n){return (n/100).toFixed(2).replace('.',',')}
function resetMarketOrder(){
    importedOrder=null;
    el('market-original').textContent='';
    el('payment-method').options[0].hidden=true;
    el('market-review').hidden=true;
    el('market-payment').hidden=true;
    el('already-paid').parentElement.classList.remove('hidden');
    el('client-phone').required=true;
    el('delivery-form').querySelectorAll('.pending').forEach(n=>n.classList.remove('pending'));
}
function importMarketOrder(){
    const raw=el('market-text').value;
    const d=parseMarketOrder(raw);
    const error=el('market-error');
    if((raw.match(/NOVO PEDIDO/gi)||[]).length>1){error.textContent='Cole apenas um pedido por vez.';return}
    if(!d.products.length && !d.name && !d.phone && !d.address){error.textContent='Não encontrei os dados do pedido. Cole a mensagem completa.';return}
    error.textContent='';
    showNewDeliveryForm();
    importedOrder=d;
    el('payment-method').options[0].hidden=false;
    el('market-review').hidden=false;
    el('market-payment').hidden=false;
    el('already-paid').parentElement.classList.add('hidden');
    el('market-original').textContent=raw;
    el('market-text').value='';
    el('market-box').open=false;
    const phone=(d.phone||'').replace(/\D/g,'').replace(/^55(?=\d{10,11}$)/,'');
    el('client-name').value=d.name||'';
    el('client-phone').value=formatPhoneNumber(phone);
    el('client-address').value=d.address||'';
    el('client-reference').value=d.reference||'';
    const existing=clients.find(c=>phone && (c.telefone||'').replace(/\D/g,'')===phone && c.nome.trim().toLowerCase()===el('client-name').value.trim().toLowerCase());
    if(existing){selectedClientId=existing.id;el('save-client').checked=false}
    el('order-description').value=d.products.join('\n');
    el('loja-unica').checked=d.products.length===1;
    el('delivery-time').value=/^([01]\d|2[0-3]):[0-5]\d$/.test(d.time)?d.time:'';
    el('notes').value=d.receipt?'Recebimento: '+d.receipt:'';
    const method=d.payment||'';
    el('payment-method').value=/^pix\b/i.test(method)?'PIX':/^dinheiro\b/i.test(method)?'Dinheiro':/^(cart[aã]o|cr[eé]dito|d[eé]bito)\b/i.test(method)?'Cartão':'';
    const fee=/^(gr[aá]tis|gratuita|sem custo)$/i.test(d.fee)?0:priceInCents(d.fee);
    const total=priceInCents(d.total||d.estimate);
    const base=priceInCents(d.subtotal)??(total!==null?total-(fee||0):null);
    el('market-base').value=base!==null && base>=0?decimal(base):'';
    el('market-fee').value=fee===null?'':decimal(fee);
    el('market-info').textContent=[d.receipt,d.payment && 'Pagamento: '+d.payment,total!==null && 'Total informado: '+reais(total)].filter(Boolean).join(' • ');
    toggleLojaUnica();
    togglePaymentOptions();
    refreshMarketTotal();
    window.scrollTo(0,0);
}
function refreshMarketTotal(){
    const subtotal=priceInCents(el('market-base').value);
    const fee=priceInCents(el('market-fee').value);
    el('total-value').value=subtotal===null?'':decimal(subtotal+(fee||0));
    el('market-sum').textContent=subtotal===null?'Informe o subtotal':(fee===null?'Estimativa sem frete: ':'Total com frete: ')+reais(subtotal+(fee||0));
    updateMessagePreview();
    marketChecklist();
}
function marketChecklist(){
    if(!importedOrder)return true;
    const missing=[];
    function check(node,label,ok=node.value.trim()){
        node.classList.toggle('pending',!ok);
        if(!ok)missing.push([node,label]);
    }
    check(el('market-base'),'Subtotal',priceInCents(el('market-base').value)>0);
    check(el('market-fee'),'Frete',priceInCents(el('market-fee').value)!==null);
    check(el('client-name'),'Nome');
    check(el('client-phone'),'Telefone',el('no-phone').checked || /^\d{10,11}$/.test(el('client-phone').value.replace(/\D/g,'')));
    check(el('client-address'),'Endereço');
    check(el('client-reference'),'Referência');
    check(el('order-description'),'Produtos');
    if(el('loja-unica').checked)check(el('pickup-location'),'Loja de retirada');
    else document.querySelectorAll('.item-store-select').forEach((node,i)=>check(node,'Loja do item '+(i+1)));
    check(el('payment-method'),'Pagamento');
    check(el('market-when'),'Quando pagar');
    check(el('total-value'),'Total final',priceInCents(el('total-value').value)>0);
    const box=el('market-todo');
    box.textContent=missing.length?'Falta confirmar':'Dados preenchidos. Confira antes de salvar.';
    missing.forEach(([node,label])=>{
        const b=document.createElement('button');
        b.type='button';b.className='mini';b.textContent=label;
        b.onclick=()=>{node.focus();node.scrollIntoView({block:'center'})};
        box.append(b);
    });
    return !missing.length;
}
el('delivery-form').addEventListener('input',()=>{
    if(importedOrder){updateMessagePreview();marketChecklist()}
});
el('delivery-form').addEventListener('change',()=>{
    el('client-phone').required=!el('no-phone').checked;
    if(importedOrder){updateMessagePreview();marketChecklist()}
});
