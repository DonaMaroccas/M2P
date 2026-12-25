let replenishmentMode = 'manual';
let replenishmentCatalog = [];
let selectedReplenishmentProductIds = [];
let expandedCatalogCategories = new Set();


let activeCatalogAnimalFilter = 'all';
const REPLENISHMENT_CATEGORIES = [
    { id: 'racaoCachorro', name: 'Ra\u00e7\u00e3o Cachorro', icon: '\u{1F436}' },
    { id: 'racaoGato', name: 'Ra\u00e7\u00e3o Gato', icon: '\u{1F431}' },
    { id: 'areia', name: 'Areia', icon: '\u{1F573}\uFE0F' },
    { id: 'passarinho', name: 'Passarinho', icon: '\u{1F99C}' },
    { id: 'avulsa', name: 'Avulsa', icon: '\u{1F4E6}' },
    { id: 'sache', name: 'Sach\u00ea', icon: '\u{1F969}' },
    { id: 'remedio', name: 'Rem\u00e9dio', icon: '\u{1F48A}' },
    { id: 'shampoo', name: 'Shampoo', icon: '\u{1F9FC}' },
    { id: 'canaletado', name: 'Canaletado', icon: '\u{1F4CC}' },
    { id: 'prateleira', name: 'Prateleira', icon: '\u{1F4DA}' },
    { id: 'sacoFechado', name: 'Saco Fechado', icon: '\u2696\uFE0F' },
    { id: 'produtosLoja', name: 'Produtos para Loja', icon: '\u{1F9F9}' }
];

// ========================================
// LocalStorage Functions
// ========================================

function saveReplenishment() {
    const getActive = (id) => {
        const el = document.getElementById(id);
        return el ? el.classList.contains('active') : false;
    };

    const replenishment = {
        store: document.getElementById('store-select').value,
        racaoCachorroAtivo: getActive('racaoCachorroAtivo'),
        racaoCachorro: document.getElementById('racaoCachorro').value,
        racaoGatoAtivo: getActive('racaoGatoAtivo'),
        racaoGato: document.getElementById('racaoGato').value,
        areiaAtivo: getActive('areiaAtivo'),
        areia: document.getElementById('areia').value,
        passarinhoAtivo: getActive('passarinhoAtivo'),
        passarinho: document.getElementById('passarinho').value,
        avulsaAtivo: getActive('avulsaAtivo'),
        avulsa: document.getElementById('avulsa').value,
        sacheAtivo: getActive('sacheAtivo'),
        sache: document.getElementById('sache').value,
        remedioAtivo: getActive('remedioAtivo'),
        remedio: document.getElementById('remedio').value,
        shampooAtivo: getActive('shampooAtivo'),
        shampoo: document.getElementById('shampoo').value,
        canaletadoAtivo: getActive('canaletadoAtivo'),
        canaletado: document.getElementById('canaletado').value,
        prateleiraAtivo: getActive('prateleiraAtivo'),
        prateleira: document.getElementById('prateleira').value,
        sacoFechadoAtivo: getActive('sacoFechadoAtivo'),
        saco15kg: document.getElementById('saco15kg').value,
        saco10kg: document.getElementById('saco10kg').value,
        produtosLojaAtivo: getActive('produtosLojaAtivo'),
        produtosLoja: document.getElementById('produtosLoja').value
    };

    localStorage.setItem(storeKey('replenishment'), JSON.stringify(replenishment));
}
function storeKey(name) {
    return 'deliveryPets_' + name + '_' + (document.getElementById('store-select').value || 'rascunho');
}
function recoverLastReplenishmentList() {
    const select = document.getElementById('store-select');
    if (!select.value) select.value = localStorage.getItem('deliveryPets_lastStore') || '';
    loadStoreData();
}
function loadStoreData() {
        historyList();
        const replenishment = JSON.parse(localStorage.getItem(storeKey('replenishment')) || '{}');
        selectedReplenishmentProductIds = JSON.parse(localStorage.getItem(storeKey('replenishmentSelected')) || '[]');
        const fields = [
            { active: 'racaoCachorroAtivo', value: 'racaoCachorro' },
            { active: 'racaoGatoAtivo', value: 'racaoGato' },
            { active: 'areiaAtivo', value: 'areia' },
            { active: 'passarinhoAtivo', value: 'passarinho' },
            { active: 'avulsaAtivo', value: 'avulsa' },
            { active: 'sacheAtivo', value: 'sache' },
            { active: 'remedioAtivo', value: 'remedio' },
            { active: 'shampooAtivo', value: 'shampoo' },
            { active: 'canaletadoAtivo', value: 'canaletado' },
            { active: 'prateleiraAtivo', value: 'prateleira' },
            { active: 'sacoFechadoAtivo', value: 'saco15kg' },
            { active: 'sacoFechadoAtivo', value: 'saco10kg' },
            { active: 'produtosLojaAtivo', value: 'produtosLoja' }
        ];

        fields.forEach(field => {
            const activeEl = document.getElementById(field.active);
            const valueEl = document.getElementById(field.value);

            if (activeEl && replenishment[field.active]) {
                activeEl.classList.add('active');
            } else if (activeEl) {
                activeEl.classList.remove('active');
            }

            valueEl.value = replenishment[field.value] || '';
            const panel = field.active === 'sacoFechadoAtivo' ? document.getElementById('sacoFechado-content') : valueEl;
            panel.classList.toggle('hidden', !replenishment[field.active]);
        });
        renderCatalogProducts();
        updateReplenishmentMessage(false);
}

function toggleCategory(category) {
    const toggle = document.getElementById(`${category}Ativo`);
    const content = document.getElementById(category);

    if (toggle && content) {
        toggle.classList.toggle('active');
        content.classList.toggle('hidden', !toggle.classList.contains('active'));
    }

    updateReplenishmentMessage();
}

function toggleSacoFechado() {
    const toggle = document.getElementById('sacoFechadoAtivo');
    const content = document.getElementById('sacoFechado-content');

    if (toggle && content) {
        toggle.classList.toggle('active');
        content.classList.toggle('hidden', !toggle.classList.contains('active'));
    }

    updateReplenishmentMessage();
}

function generateReplenishmentMessage() {
    const store = document.getElementById('store-select').value;

    if (!store) {
        return 'Selecione uma loja...';
    }

    let message = `📋 REPOSIÇÃO: ${store}\n\n`;

    const categories = [
        { id: 'racaoCachorro', icon: '🐶', label: 'Ração Cachorro' },
        { id: 'racaoGato', icon: '🐱', label: 'Ração Gato' },
        { id: 'areia', icon: '🕳️', label: 'Areia' },
        { id: 'passarinho', icon: '🦜', label: 'Passarinho' },
        { id: 'avulsa', icon: '📦', label: 'Avulsa' },
        { id: 'sache', icon: '🥩', label: 'Sachê' },
        { id: 'remedio', icon: '💊', label: 'Remédio' },
        { id: 'shampoo', icon: '🧼', label: 'Shampoo' },
        { id: 'canaletado', icon: '📌', label: 'Canaletado' },
        { id: 'prateleira', icon: '📚', label: 'Prateleira' },
        { id: 'sacoFechado', icon: '⚖️', label: 'Saco Fechado' },
        { id: 'produtosLoja', icon: '🧹', label: 'Produtos para Loja' }
    ];

    let hasItems = false;

    categories.forEach(cat => {
        const toggle = document.getElementById(`${cat.id}Ativo`);
        const active = toggle ? toggle.classList.contains('active') : false;

        if (active) {
            hasItems = true;
            message += `${cat.icon} ${cat.label}\n`;

            if (cat.id === 'sacoFechado') {
                const peso15 = document.getElementById('saco15kg').value;
                const peso10 = document.getElementById('saco10kg').value;

                if (peso15) {
                    const linhas15 = peso15.split('\n');
                    linhas15.forEach(linha => {
                        if (linha.trim()) {
                            message += `• 15kg: ${linha.trim()}\n`;
                        }
                    });
                }
                if (peso10) {
                    const linhas10 = peso10.split('\n');
                    linhas10.forEach(linha => {
                        if (linha.trim()) {
                            message += `• 10kg: ${linha.trim()}\n`;
                        }
                    });
                }
            } else {
                const value = document.getElementById(cat.id).value;
                if (value) {
                    const lines = value.split('\n');
                    lines.forEach(line => {
                        if (line.trim()) {
                            message += `• ${line.trim()}\n`;
                        }
                    });
                }
            }

            message += '\n';
        }
    });

    if (!hasItems) {
        message += 'Nenhum item adicionado...';
    }

    return message;
}

function updateReplenishmentMessage(save = true) {
    const preview = document.getElementById('replenishment-preview');
    const message = replenishmentMode === 'catalog' ? generateCatalogReplenishmentMessage() : generateReplenishmentMessage();
    preview.textContent = message;

    if (!save) return;
    localStorage.setItem('deliveryPets_lastStore', document.getElementById('store-select').value);

    if (replenishmentMode === 'catalog') saveCatalogSelection();
    else saveReplenishment();
}

function copyReplenishmentMessage() {
    const message = document.getElementById('replenishment-preview').textContent;
    archiveList(true);
    copyToClipboard(message);
    showToast('Mensagem copiada!', 'success');
}

function sendReplenishmentWhatsApp() {
    const store = document.getElementById('store-select').value;

    if (!store) {
        showToast('Selecione uma loja primeiro', 'error');
        return;
    }

    const message = document.getElementById('replenishment-preview').textContent;
    archiveList(true);
    const encodedMessage = encodeURIComponent(message);
    window.open(`https://wa.me/?text=${encodedMessage}`, '_blank');
}

function catalogCategoryId(value) {
    const normalized = String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
    const direct = REPLENISHMENT_CATEGORIES.find(category => category.id.toLowerCase() === normalized || category.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase() === normalized);
    if (direct) return direct.id;
    if (normalized.includes('cachorro') || normalized.includes('cao') || normalized.includes('dog')) return 'racaoCachorro';
    if (normalized.includes('gato') || normalized.includes('cat')) return 'racaoGato';
    if (normalized.includes('sache')) return 'sache';
    if (normalized.includes('remedio') || normalized.includes('medicamento')) return 'remedio';
    if (normalized.includes('passaro') || normalized.includes('passarinho')) return 'passarinho';
    if (normalized.includes('areia')) return 'areia';
    if (normalized.includes('shampoo')) return 'shampoo';
    if (normalized.includes('canaletado')) return 'canaletado';
    if (normalized.includes('prateleira')) return 'prateleira';
    if (normalized.includes('saco')) return 'sacoFechado';
    if (normalized.includes('loja')) return 'produtosLoja';
    return 'avulsa';
}

function getCatalogCategory(categoryId) {
    return REPLENISHMENT_CATEGORIES.find(category => category.id === categoryId) || REPLENISHMENT_CATEGORIES.find(category => category.id === 'avulsa');
}

function inferredCatalogAnimal(categoryId) {
    if (categoryId === 'racaoCachorro') return 'cachorro';
    if (categoryId === 'racaoGato') return 'gato';
    return 'outro';
}

function setCatalogAnimalFilter(animal) {
    activeCatalogAnimalFilter = ['cachorro', 'gato'].includes(animal) ? animal : 'all';
    document.querySelectorAll('.catalog-animal-filter').forEach(button => {
        const active = button.dataset.animalFilter === activeCatalogAnimalFilter;
        button.classList.toggle('active', active);
        button.setAttribute('aria-pressed', String(active));
    });
    expandedCatalogCategories.clear();
    renderCatalogProducts();
}


function initReplenishmentCatalog(){
    const previous=localStorage.getItem('deliveryPets_replenishment') || localStorage.getItem('ultima_lista_reposicao');
    if(previous){
        try{
            const id=JSON.parse(previous).store;
            if(stores.includes(id) && !localStorage.getItem('deliveryPets_replenishment_'+id)){
                localStorage.setItem('deliveryPets_replenishment_'+id,previous);
                if(!localStorage.getItem('deliveryPets_lastStore'))localStorage.setItem('deliveryPets_lastStore',id);
            }
        }catch{showToast('Não foi possível recuperar a lista antiga.', 'error')}
    }
    loadStoreData();
    const productsList = document.getElementById('catalog-products-list');
    if (!productsList.dataset.catalogBound) {
        productsList.addEventListener('click', event => {
            const categoryButton = event.target.closest('[data-catalog-category]');
            if (!categoryButton) return;
            const category = decodeURIComponent(categoryButton.dataset.catalogCategory);
            if (expandedCatalogCategories.has(category)) expandedCatalogCategories.delete(category);
            else expandedCatalogCategories.add(category);
            renderCatalogProducts();
        });
        productsList.addEventListener('change', event => {
            const checkbox = event.target.closest('[data-catalog-product-id]');
            if (checkbox) toggleCatalogProduct(checkbox.dataset.catalogProductId, checkbox.checked);
        });
        productsList.dataset.catalogBound = 'true';
    }
}
function setReplenishmentMode(mode) {
    replenishmentMode = mode === 'catalog' ? 'catalog' : 'manual';
    const manual = replenishmentMode === 'manual';
    document.getElementById('manual-mode-tab').classList.toggle('active', manual);
    document.getElementById('catalog-mode-tab').classList.toggle('active', !manual);
    document.getElementById('manual-mode-tab').setAttribute('aria-selected', String(manual));
    document.getElementById('catalog-mode-tab').setAttribute('aria-selected', String(!manual));
    document.getElementById('manual-replenishment-mode').classList.toggle('hidden', !manual);
    document.getElementById('catalog-replenishment-mode').classList.toggle('hidden', manual);
    document.getElementById('replenishment-mode-description').textContent = manual
        ? 'Escreva os itens do jeito que preferir, um por linha.'
        : 'Marque os produtos que deseja incluir na lista.';
    if (!manual) renderCatalogProducts();
    updateReplenishmentMessage();
}

function saveCatalogSelection() {
    localStorage.setItem(storeKey('replenishmentSelected'), JSON.stringify(selectedReplenishmentProductIds));
}

function renderCatalogProducts() {
    const list = document.getElementById('catalog-products-list');
    const empty = document.getElementById('catalog-empty');
    if (!list || !empty) return;
    const query = (document.getElementById('catalog-product-search')?.value || '').trim().toLowerCase();
    const products = replenishmentCatalog.filter(product => {
        const category = getCatalogCategory(product.category);
        const matchesText = !query || product.name.toLowerCase().includes(query) || category.name.toLowerCase().includes(query);
        const matchesAnimal = activeCatalogAnimalFilter === 'all' || product.animal === activeCatalogAnimalFilter;
        return matchesText && matchesAnimal && (!el('only-stars').checked || starred(product.id));
    });
    if (replenishmentCatalog.length === 0) {
        list.innerHTML = '';
        empty.textContent = 'Nenhum produto cadastrado. Use Administrar catálogo para adicionar.';
        empty.classList.remove('hidden');
        return;
    }
    if (products.length === 0) {
        list.innerHTML = '';
        empty.textContent = 'Nenhum produto encontrado.';
        empty.classList.remove('hidden');
        return;
    }
    empty.classList.add('hidden');
    if (query || el("only-stars").checked) products.forEach(product => expandedCatalogCategories.add(catalogCategoryId(product.category)));
    const visibleCategories = products.length
        ? REPLENISHMENT_CATEGORIES.filter(category => products.some(product => catalogCategoryId(product.category) === category.id))
        : REPLENISHMENT_CATEGORIES;
    list.innerHTML = visibleCategories.map(category => {
        const items = products.filter(product => catalogCategoryId(product.category) === category.id);
        const expanded = expandedCatalogCategories.has(category.id);
        let content = '';
        if (category.id === 'sacoFechado') {
            const weights = [
                { id: '15kg', label: '15 kg' },
                { id: '10kg', label: '10 kg' }
            ];
            content = weights.map(weight => {
                const weightItems = items.filter(product => product.weight === weight.id);
                return '<section class="catalog-weight-section"><h4>' + weight.label + '</h4>' +
                    (weightItems.length ? '<div class="catalog-weight-products">' + renderCatalogProductCards(weightItems) + '</div>' : '<p class="catalog-category-empty">Nenhum produto de ' + weight.label + ' cadastrado.</p>') +
                    '</section>';
            }).join('');
            const unknownWeight = items.filter(product => !['15kg', '10kg'].includes(product.weight));
            if (unknownWeight.length) content += '<section class="catalog-weight-section"><h4>Peso nao definido</h4><div class="catalog-weight-products">' + renderCatalogProductCards(unknownWeight) + '</div></section>';
        } else {
            content = items.length ? renderCatalogProductCards(items) : '<p class="catalog-category-empty">Nenhum produto cadastrado nesta categoria.</p>';
        }
        return '<section class="category-group catalog-category-group">' +
            '<button type="button" class="category-header catalog-category-toggle" data-catalog-category="' + category.id + '" aria-expanded="' + String(expanded) + '">' +
            '<span class="category-icon">' + category.icon + '</span><span class="category-label">' + escapeHtml(category.name) + '</span>' +
            '<span class="catalog-category-count">' + items.length + '</span>' +
            '<svg class="catalog-category-chevron ' + (expanded ? 'expanded' : '') + '" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>' +
            '<div class="category-content catalog-category-products ' + (category.id === 'sacoFechado' ? 'weighted ' : '') + (expanded ? '' : 'hidden') + '">' + content + '</div></section>';
    }).join('');
}

function renderCatalogProductCards(items) {
    return items.map(product => {
        const image = product.image
            ? '<img src="' + escapeHtml(product.image) + '" alt="" loading="lazy">'
            : '<span class="catalog-image-placeholder" aria-hidden="true"><svg viewBox="0 0 48 48"><path d="M8 36 19 24l7 7 6-6 8 11H8Z"/><circle cx="17" cy="15" r="4"/></svg></span>';
        const animalLabel = product.category === 'racaoCachorro' || product.category === 'racaoGato' || product.animal === 'outro' ? '' : product.animal === 'gato' ? 'Gato' : product.animal === 'cachorro' ? 'Cachorro' : '';
        return '<div class="product-tile"><label class="catalog-product-option">' +
            '<input type="checkbox" data-catalog-product-id="' + escapeHtml(product.id) + '" ' + (selectedReplenishmentProductIds.includes(product.id) ? 'checked' : '') + '>' +
            '<span class="catalog-product-photo">' + image + '</span>' +
            '<span class="catalog-product-info"><strong>' + escapeHtml(product.name) + '</strong>' + (animalLabel ? '<small>' + animalLabel + '</small>' : '') + '</span>' +
            '</label>'+(product.image ? '<button type="button" class="mini zoom-photo">Ampliar foto</button>':'')+controls(product)+'</div>';
    }).join('');
}

function toggleCatalogProduct(productId, checked) {
    pick(productId,checked?1:0);
}

function generateCatalogReplenishmentMessage() {
    const storeId = document.getElementById('store-select').value;
    if (!storeId) return 'Selecione uma loja...';
    const storeName = STORE_CONFIG.getStoreName(storeId);
    let message = 'LISTA DE REPOSIÇÃO - ' + storeName + '\n\n';
    let hasProducts = false;
    REPLENISHMENT_CATEGORIES.forEach(category => {
        const items = replenishmentCatalog.filter(product => product.category === category.id && selectedReplenishmentProductIds.includes(product.id));
        if (items.length === 0) return;
        hasProducts = true;
        message += category.name + '\n';
        items.forEach(product => {
            const weightLabel = category.id === 'sacoFechado' && product.weight ? ' (' + (product.weight === '15kg' ? '15 kg' : '10 kg') + ')' : '';
            message += '- ' + quantity(product.id) + ' × ' + product.name + weightLabel + '\n';
        });
        message += '\n';
    });
    return hasProducts ? message.trim() : message + 'Nenhum produto selecionado.';
}

function readList(key){return JSON.parse(localStorage.getItem(key)||'[]')}
function quantity(id){
    if(!selectedReplenishmentProductIds.includes(id))return 0;
    return Number(JSON.parse(localStorage.getItem(storeKey('qty'))||'{}')[id])||1;
}
function pick(id,n){
    const key=storeKey('qty');
    const map=JSON.parse(localStorage.getItem(key)||'{}');
    if(n>0)map[id]=n;else delete map[id];
    localStorage.setItem(key,JSON.stringify(map));
    selectedReplenishmentProductIds=selectedReplenishmentProductIds.filter(x=>x!==id);
    if(n>0)selectedReplenishmentProductIds.push(id);
    updateReplenishmentMessage();
    renderCatalogProducts();
}
function starred(id){return readList('deliveryPets_stars').includes(id)}
function controls(product){
    const id=product.id;
    return '<div class="stepper" data-item="'+escapeHtml(id)+'"><button type="button" aria-label="Favorito" aria-pressed="'+starred(id)+'" data-step="star">'+(starred(id)?'★':'☆')+'</button><button type="button" aria-label="Diminuir" data-step="-1">−</button><b>'+quantity(id)+'</b><button type="button" aria-label="Aumentar" data-step="1">+</button></div>';
}
document.addEventListener('click',event=>{
    const button=event.target.closest('[data-step]');
    if(!button)return;
    event.preventDefault();
    const id=button.parentElement.dataset.item;
    if(button.dataset.step==='star'){
        const list=readList('deliveryPets_stars');
        localStorage.setItem('deliveryPets_stars',JSON.stringify(starred(id)?list.filter(x=>x!==id):[...list,id]));
        renderCatalogProducts();
    }else pick(id,Math.max(0,quantity(id)+Number(button.dataset.step)));
});
function historyList(){
    const store=el('store-select').value;
    const rows=readList(storeKey('history'));
    el('past').innerHTML=store?(rows.length?'':'Ainda não há listas salvas.'):'Selecione uma loja.';
    rows.forEach((row,i)=>{
        const block=document.createElement('details');
        const title=document.createElement('summary');
        title.textContent=new Date(row.time).toLocaleString('pt-BR')+' • '+(row.mode==='manual'?'Manual':'Catálogo');
        const text=document.createElement('pre');
        text.textContent=row.message;
        const btn=document.createElement('button');
        btn.className='mini';
        btn.type='button';
        btn.textContent='Repetir e editar';
        btn.onclick=()=>repeatList(i);
        block.append(title,text,btn);
        el('past').append(block);
    });
}
function archiveList(silent=false){
    if(!el('store-select').value)return showToast('Selecione uma loja','error');
    const key=storeKey('history'), rows=readList(key);
    const message=el('replenishment-preview').textContent;
    const mode=replenishmentMode;
    if(mode==='catalog' && !replenishmentCatalog.some(p=>selectedReplenishmentProductIds.includes(p.id)))return showToast('Selecione produtos','error');
    if(mode==='manual' && ![...document.querySelectorAll('#manual-replenishment-mode textarea')].some(t=>t.offsetWidth && t.value.trim()))return showToast('Preencha uma categoria','error');
    if(rows[0]?.message!==message){
        rows.unshift({time:Date.now(),message,mode,manual:localStorage.getItem(storeKey('replenishment')),ids:[...selectedReplenishmentProductIds],qty:localStorage.getItem(storeKey('qty'))});
        localStorage.setItem(key,JSON.stringify(rows));
    }
    historyList();
    if(!silent)showToast('Lista salva no histórico','success');
}
function repeatList(index=0){
    const row=readList(storeKey('history'))[index];
    if(!row)return showToast('Nenhuma lista salva nesta loja','error');
    if(!confirm('Substituir o rascunho desta modalidade pela lista salva?'))return;
    if(row.mode==='manual')localStorage.setItem(storeKey('replenishment'),row.manual||'{}');
    else{
        const ids=row.ids.filter(id=>replenishmentCatalog.some(p=>p.id===id));
        localStorage.setItem(storeKey('replenishmentSelected'),JSON.stringify(ids));
        localStorage.setItem(storeKey('qty'),row.qty||'{}');
        if(ids.length!==row.ids.length)showToast('Produtos excluídos foram ignorados','error');
        setCatalogAnimalFilter('all');
        replenishmentCatalog.filter(p=>ids.includes(p.id)).forEach(p=>expandedCatalogCategories.add(p.category));
        el('only-stars').checked=false;
        el('catalog-product-search').value='';
    }
    loadStoreData();
    setReplenishmentMode(row.mode);
}
if('serviceWorker' in navigator && window.isSecureContext && location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(()=>{});
window.addEventListener('beforeinstallprompt',event=>{
    event.preventDefault();
    el('install').hidden=false;
    el('install').onclick=()=>{event.prompt();el('install').hidden=true};
});
document.addEventListener('click',event=>{
    const button=event.target.closest('.zoom-photo');
    if(!button)return;
    const tile=button.closest('.product-tile');
    const image=el('zoom').querySelector('img');
    image.src=tile.querySelector('img').src;
    image.alt=tile.querySelector('strong').textContent;
    el('zoom').showModal();
});
