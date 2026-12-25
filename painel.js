function day(offset = 0, date = new Date()) {
    date.setDate(date.getDate() + offset);
    return [date.getFullYear(), String(date.getMonth()+1).padStart(2,'0'), String(date.getDate()).padStart(2,'0')].join('-');
}
function isTomorrow(order) {
    return order.due === day(1);
}
const el = id => document.getElementById(id);
const stages = ['Pendente','Em preparação','Saiu para entrega','Entregue','Cancelado'];
const reais = n => (n/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const centsOf = value => Math.round(parseCurrency(value)*100);
function stageField(order){
    return '<select aria-label="Status do pedido" class="input-field stage" onclick="event.stopPropagation()" onchange="setStage(this)" data-id="'+escapeHtml(order.id)+'">'+stages.map(s=>'<option '+(s===order.status?'selected':'')+'>'+s+'</option>').join('')+'</select>';
}
function setStage(select){
    const order=deliveries.find(d=>d.id===select.dataset.id);
    if(!order)return;
    order.status=select.value;
    order.completed=order.status==='Entregue' ? day() : null;
    saveData();
    renderDeliveries();
}
function registerTotals(date){
    const totals={Dinheiro:0,PIX:0,'Cartão':0};
    let count=0, change=0, sales=0;
    for(const d of deliveries){
        if(d.status!=='Entregue'||(d.completed||d.due)!==date)continue;
        const value=centsOf(d.valor);
        count++;
        sales+=value;
        totals[d.pagamento]=(totals[d.pagamento]||0)+value;
        if(d.pagamento==='Dinheiro' && d.precisaTroco && d.pagarNaEntrega)
            change+=Math.max(0,centsOf(d.valorTroco)-value);
    }
    return {count,sales,change,totals};
}
function dashboard(){
    const today=day(), now=registerTotals(today);
    const orders=deliveries.filter(d=>d.due===today);
    const open=orders.filter(d=>!['Cancelado','Entregue'].includes(d.status));
    el('metrics').innerHTML=[['Vendas de hoje',reais(now.sales)],['Em aberto',open.length],['Entregues',now.count],['Cancelados',orders.filter(d=>d.status==='Cancelado').length]].map(([k,v])=>'<div><small>'+k+'</small><strong>'+v+'</strong></div>').join('');
    const date=el('cash-day').value||today;
    const {count,sales,change,totals}=registerTotals(date);
    const rows=[['Entregues',count],...Object.entries(totals).map(([name,n])=>[name,reais(n)]),['Total vendido',reais(sales)],['Dinheiro antes do troco',reais(totals.Dinheiro+change)],['Troco devolvido',reais(change)]];
    el('ledger').innerHTML=rows.map(([k,v])=>'<div><span>'+escapeHtml(k)+'</span><b>'+v+'</b></div>').join('');
    el('copy-ledger').onclick=()=>copyToClipboard(['Fechamento • '+date.split('-').reverse().join('/'),...rows.map(row=>row.join(': '))].join('\n'));
}
function theme(light){
    document.documentElement.classList.toggle('light',light);
    el('theme').textContent=light?'☾  Escuro':'☀  Claro';
    localStorage.petsTheme=light?'light':'dark';
}
theme(localStorage.petsTheme==='light');
el('cash-day').value=day();
el('cash-day').oninput=dashboard;

el('due-filter').value=day();
let dashboardDay=day();
setInterval(()=>{
    if(dashboardDay===day())return;
    for(const field of ['due-filter','cash-day']){
        if(el(field).value===dashboardDay)el(field).value=day();
    }
    dashboardDay=day();
    renderDeliveries();
},15000);
