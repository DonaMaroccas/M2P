function showDeliveriesList() {
    navigateTo('deliveries');
    renderDeliveries();
}

function showNewDeliveryForm() {
    resetMarketOrder();
    // Reset form
    document.getElementById('delivery-form').reset();
    currentDeliveryId = null;
    selectedClientId = null;
    orderItems = [];

    // Reset loja unica
    document.getElementById('loja-unica').checked = false;
    document.getElementById('loja-unica-section').classList.add('hidden');

    // Clear client dropdown
    document.getElementById('client-dropdown').classList.add('hidden');

    // Clear order items
    document.getElementById('order-items-container').innerHTML = '';

    // Reset payment options
    togglePaymentOptions();

    // Show form
    document.getElementById('deliveries-screen').classList.remove('active');
    document.getElementById('new-delivery-screen').classList.add('active');

    // Update message preview
    updateMessagePreview();

    // Focus on client search
    setTimeout(() => {
        if(!importedOrder)document.getElementById('client-search').focus();
    }, 100);
}

function editDelivery(deliveryId) {
    resetMarketOrder();
    const delivery = deliveries.find(d => d.id === deliveryId);
    if (!delivery) return;

    // Set current delivery ID for updating
    currentDeliveryId = deliveryId;
    selectedClientId = delivery.clienteId || null;

    // Fill client fields
    document.getElementById('client-search').value = delivery.nome || '';
    document.getElementById('client-name').value = delivery.nome || '';
    document.getElementById('client-phone').value = delivery.telefone || '';
    document.getElementById('client-address').value = delivery.endereco || '';
    document.getElementById('client-reference').value = delivery.referencia || '';

    // Fill order description
    document.getElementById('order-description').value = delivery.pedido || '';

    // Load order items with store selections
    if (delivery.itensPedido && delivery.itensPedido.length > 0) {
        orderItems = [...delivery.itensPedido];
    } else {
        // Parse from plain text if no structured items
        orderItems = [];
        if (delivery.pedido) {
            const lines = delivery.pedido.split('\n');
            let currentOrder = 1;
            lines.forEach(line => {
                const trimmed = line.trim();
                if (trimmed) {
                    const match = trimmed.match(/^(\d+)[.)\-:]\s*(.+)/);
                    if (match) {
                        orderItems.push({
                            order: parseInt(match[1]),
                            text: match[2].trim(),
                            store: ''
                        });
                        currentOrder = parseInt(match[1]) + 1;
                    } else {
                        orderItems.push({
                            order: currentOrder,
                            text: trimmed,
                            store: ''
                        });
                        currentOrder++;
                    }
                }
            });
        }
    }

    // Render order items with store selections
    renderOrderItemsForEditing();

    // Handle loja unica
    const hasStore = orderItems.some(item => item.store);
    if (delivery.retirada && !hasStore) {
        document.getElementById('loja-unica').checked = true;
        document.getElementById('loja-unica-section').classList.remove('hidden');
        document.getElementById('pickup-location').value = delivery.retirada || '';
    } else {
        document.getElementById('loja-unica').checked = false;
        document.getElementById('loja-unica-section').classList.add('hidden');
    }

    // Fill payment fields
    document.getElementById('total-value').value = delivery.valor || '';
    document.getElementById('payment-method').value = delivery.pagamento || 'PIX';
    document.getElementById('already-paid').checked = delivery.pagarNaEntrega || false;
    document.getElementById('needs-change').checked = delivery.precisaTroco || false;
    document.getElementById('change-value').value = delivery.valorTroco || '';

    // Fill schedule fields
    document.getElementById('delivery-time').value = delivery.horario || '';
    document.getElementById('deliver-tomorrow').checked = isTomorrow(delivery);

    // Fill notes
    document.getElementById('notes').value = delivery.observacoes || '';

    // Update payment options visibility
    togglePaymentOptions();
    toggleChangeField();

    // Show form
    document.getElementById('deliveries-screen').classList.remove('active');
    document.getElementById('new-delivery-screen').classList.add('active');

    // Update message preview
    updateMessagePreview();
}

function renderOrderItemsForEditing() {
    const container = document.getElementById('order-items-container');
    const lojaUnica = document.getElementById('loja-unica').checked;
    const pickupLocation = document.getElementById('pickup-location').value;

    if (lojaUnica) {
        // Single store for all items
        container.innerHTML = orderItems.map((item, index) => `
            <div class="order-item">
                <span class="order-item-number">${item.order || index + 1}.</span>
                <input type="text" class="order-item-input" data-index="${index}" value="${escapeHtml(item.text)}" placeholder="Descrição">
                <span class="order-item-store">${pickupLocation || 'Sem loja'}</span>
            </div>
        `).join('');
    } else {
        // Each item has its own store dropdown
        const storeNames = STORE_CONFIG.getStoreNamesObject();
        container.innerHTML = orderItems.map((item, index) => `
            <div class="order-item">
                <span class="order-item-number">${index + 1}.</span>
                <input type="text" class="order-item-input" data-index="${index}" value="${escapeHtml(item.text)}" placeholder="Descrição">
                <select class="item-store-select" data-index="${index}">
                    <option value="">Loja...</option>
                    ${stores.map(store => `<option value="${store}" ${item.store === store ? 'selected' : ''}>${storeNames[store] || store}</option>`).join('')}
                </select>
            </div>
        `).join('');
    }
}

// ========================================
// Client Functions
// ========================================

function searchClients(query) {
    const dropdown = document.getElementById('client-dropdown');

    if (!query || query.length < 1) {
        dropdown.classList.add('hidden');
        return;
    }

    const results = clients.filter(client =>
        client.nome.toLowerCase().includes(query.toLowerCase()) ||
        client.telefone.includes(query)
    );

    if (results.length === 0) {
        dropdown.classList.add('hidden');
        return;
    }

    dropdown.innerHTML = results.map(client => `
        <div class="dropdown-item" onclick="selectClient(decodeURIComponent('${encodeURIComponent(client.id)}'))">
            <div class="client-name">${escapeHtml(client.nome)}</div>
            <div class="client-phone">${escapeHtml(client.telefone || '')}</div>
        </div>
    `).join('');

    dropdown.classList.remove('hidden');
}

function selectClient(clientId) {
    const client = clients.find(c => c.id === clientId);
    if (!client) return;

    selectedClientId = clientId;
    document.getElementById('client-search').value = client.nome;
    document.getElementById('client-name').value = client.nome;
    document.getElementById('client-phone').value = client.telefone;
    document.getElementById('client-address').value = client.endereco || '';
    document.getElementById('client-reference').value = client.pontoReferencia || '';

    document.getElementById('client-dropdown').classList.add('hidden');

    updateMessagePreview();
}

function showClientDropdown() {
    const dropdown = document.getElementById('client-dropdown');

    // Always search when focused - shows all or filtered results
    const query = document.getElementById('client-search').value;

    if (!query) {
        // Show all clients
        if (clients.length === 0) {
            dropdown.innerHTML = '<div class="dropdown-item">Nenhum cliente cadastrado</div>';
        } else {
            dropdown.innerHTML = clients.map(client => `
                <div class="dropdown-item" onclick="selectClient(decodeURIComponent('${encodeURIComponent(client.id)}'))">
                    <div class="client-name">${escapeHtml(client.nome)}</div>
                    <div class="client-phone">${escapeHtml(client.telefone || '')}</div>
                </div>
            `).join('');
        }
        dropdown.classList.remove('hidden');
    } else {
        searchClients(query);
    }
}

// ========================================
// Phone Formatting
// ========================================

function formatPhone(input) {
    let value = input.value.replace(/\D/g, '');

    // Format: (XX) 9XXXX-XXXX
    if (value.length > 0) {
        value = value.replace(/^(\d{2})(\d{5})(\d{4})$/, '($1) $2-$3');
        // If not 11 digits yet, try partial format
        if (value.length <= 14) {
            value = input.value.replace(/\D/g, '');
            if (value.length >= 2) {
                value = '(' + value;
                if (value.length > 3) {
                    value = value.substring(0, 3) + ') ' + value.substring(3);
                }
                if (value.length > 10) {
                    value = value.substring(0, 10) + '-' + value.substring(10);
                }
            }
        }
    }

    input.value = value.substring(0, 15);

    // Update preview
    updateMessagePreview();
}

// ========================================
// Report Bug
// ========================================

function reportBug() {
    const phoneNumber = '5521971593565'; // WhatsApp number
    const message = 'Olá MrsNesbitt, encontrei um erro no sistema e preciso de ajuda. O bug que está acontecendo é:';
    const encodedMessage = encodeURIComponent(message);
    window.open(`https://wa.me/${phoneNumber}?text=${encodedMessage}`, '_blank');
}

// ========================================
// Currency Formatting
// ========================================

function formatCurrency(input) {
    let value = input.value.replace(/\D/g, '');

    if (value.length > 0) {
        value = (parseInt(value) / 100).toFixed(2);
        value = value.replace('.', ',');
    }

    input.value = value;

    // Update preview
    updateMessagePreview();
}

function parseCurrency(value) {
    if (!value) return 0;
    return parseFloat(value.replace(',', '.')) || 0;
}

// ========================================
// Time Formatting
// ========================================

function formatTime(input) {
    let value = input.value.replace(/\D/g, '');

    if (value.length > 2) {
        value = value.substring(0, 2) + ':' + value.substring(2);
    }

    input.value = value.substring(0, 5);

    // Update preview
    updateMessagePreview();
}

// ========================================
// Order Item Parser
// ========================================

function toggleLojaUnica() {
    const lojaUnica = document.getElementById('loja-unica').checked;
    const lojaUnicaSection = document.getElementById('loja-unica-section');

    if (lojaUnica) {
        lojaUnicaSection.classList.remove('hidden');
        // Limpar a loja selecionada de todos os itens
        orderItems.forEach(item => { item.store = ''; });
    } else {
        lojaUnicaSection.classList.add('hidden');
    }

    parseOrderItems();
}

function parseOrderItems() {
    const description = document.getElementById('order-description').value;
    const container = document.getElementById('order-items-container');
    const lojaUnica = document.getElementById('loja-unica').checked;
    const pickupLocation = document.getElementById('pickup-location').value;

    // Parse items - each line is a new item
    const lines = description.split('\n');
    let currentOrder = 1;

    // Rebuild orderItems array while preserving existing store selections
    const newOrderItems = [];

    lines.forEach(line => {
        const trimmed = line.trim();
        if (trimmed) {
            // Each line is a new item
            // Check if line starts with a number
            const match = trimmed.match(/^(\d+)[.)\-:]\s*(.+)/);
            let itemText;
            let itemOrder;

            if (match) {
                itemOrder = parseInt(match[1]);
                itemText = match[2].trim();
                currentOrder = itemOrder + 1;
            } else {
                // New item with automatic numbering
                itemOrder = currentOrder;
                itemText = trimmed;
                currentOrder++;
            }

            // Preserve existing store selection if available (from original orderItems array)
            const preservedStore = orderItems[newOrderItems.length] ? orderItems[newOrderItems.length].store : '';

            newOrderItems.push({
                order: itemOrder,
                text: itemText,
                store: preservedStore
            });
        }
    });

    // Update the global orderItems while preserving stores for existing indices
    orderItems = newOrderItems;

    // Always show each item with store selection (when not using Loja Única)
    // Each line = new item with automatic numbering
    if (lojaUnica) {
        // Single store for all items
        container.innerHTML = orderItems.map((item, index) => `
            <div class="order-item">
                <span class="order-item-number">${item.order}.</span>
                <span class="order-item-text">${escapeHtml(item.text).replace(/\n/g, '<br>')}</span>
                <span class="order-item-store">${pickupLocation || 'Sem loja'}</span>
            </div>
        `).join('');
    } else {
        // Each item has its own store dropdown - independent selection per item
        const storeNames = STORE_CONFIG.getStoreNamesObject();
        container.innerHTML = orderItems.map((item, index) => `
            <div class="order-item">
                <span class="order-item-number">${index + 1}.</span>
                <input type="text" class="order-item-input" data-index="${index}" value="${escapeHtml(item.text)}" placeholder="Descrição">
                <select class="item-store-select" data-index="${index}">
                    <option value="">Loja...</option>
                    ${stores.map(store => `<option value="${store}" ${item.store === store ? 'selected' : ''}>${storeNames[store] || store}</option>`).join('')}
                </select>
            </div>
        `).join('');
    }

    updateMessagePreview();
}

function escapeHtml(text) {
    if (text === null || text === undefined) return '';
    return String(text)
        .replace(/&/g, '&amp;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}

// Store selected items
let orderItems = [];

function updateItemStore(index, store) {
    if (!orderItems[index]) {
        orderItems[index] = { store: store };
    } else {
        orderItems[index].store = store;
    }
    updateMessagePreview();
}

function updateItemText(index, text) {
    if (orderItems[index]) {
        orderItems[index].text = text;
    }
    // Sync orderItems back to description textarea
    syncDescriptionFromOrderItems();
    updateMessagePreview();
}

function syncDescriptionFromOrderItems() {
    const descriptionField = document.getElementById('order-description');
    if (descriptionField && orderItems.length > 0) {
        const text = orderItems.map((item, index) => {
            return `${index + 1}. ${item.text || ''}`;
        }).join('\n');
        descriptionField.value = text;
    }
}

// ========================================
// Store Dropdown
// ========================================

function populateStoreDropdown() {
    const select = document.getElementById('pickup-location');
    const storeNames = STORE_CONFIG.getStoreNamesObject();
    select.innerHTML = '<option value="">Selecione...</option>' +
        stores.map(store => `<option value="${store}">${storeNames[store] || store}</option>`).join('');
}

// ========================================
// Payment Options
// ========================================

function togglePaymentOptions() {
    const paymentMethod = document.getElementById('payment-method').value;
    const changeOptions = document.getElementById('change-options');
    const needsChange = document.getElementById('needs-change');
    const changeValueGroup = document.getElementById('change-value-group');
    const alreadyPaid = document.getElementById('already-paid').checked;

    // Show change options only for Dinheiro when paying on delivery
    if (paymentMethod === 'Dinheiro' && alreadyPaid) {
        changeOptions.classList.remove('hidden');
    } else {
        changeOptions.classList.add('hidden');
        needsChange.checked = false;
        changeValueGroup.classList.add('hidden');
    }

    updateMessagePreview();
}

function toggleChangeField() {
    const needsChange = document.getElementById('needs-change');
    const changeValueGroup = document.getElementById('change-value-group');

    if (needsChange.checked) {
        changeValueGroup.classList.remove('hidden');
    } else {
        changeValueGroup.classList.add('hidden');
    }

    updateMessagePreview();
}

function chooseCash(amount) {
    document.getElementById('change-value').value = amount + ',00';
    updateMessagePreview();
}

function cashDetails(total, paid) {
    const cents = value => Math.round(parseCurrency(value) * 100);
    const price = cents(total), received = cents(paid);
    const money = n => 'R$ ' + (n / 100).toFixed(2).replace('.', ',');
    if (!Number.isSafeInteger(price) || price <= 0) return {error:'Informe o total do pedido.'};
    if (!Number.isSafeInteger(received) || received <= 0) return {error:'Informe quanto o cliente vai entregar.'};
    if (received < price) return {error:'Faltam ' + money(price - received) + '.'};
    const result = received === price ? 'Pagamento exato • sem troco' : 'Troco a devolver: ' + money(received - price);
    return {result, message:'💵 Cliente paga com: ' + money(received) + '\n' + result + '\n'};
}

function validateChange() {
    const active = document.getElementById('needs-change').checked;
    const input = document.getElementById('change-value');
    const details = active ? cashDetails(document.getElementById('total-value').value, input.value) : {};
    const error = document.getElementById('change-error');
    error.textContent = details.error || '';
    error.classList.toggle('hidden', !details.error);
    input.setAttribute('aria-invalid', String(!!details.error));
    document.getElementById('cash-result').textContent = details.result || '';
    document.getElementById('bills').textContent = active && !details.error ? bills(centsOf(input.value)-centsOf(document.getElementById('total-value').value)) : '';
    return !details.error;
}

function generateDeliveryMessage() {
    const name = document.getElementById('client-name').value;
    const phone = document.getElementById('client-phone').value;
    const noPhone = document.getElementById('no-phone').checked;
    const address = document.getElementById('client-address').value;
    const reference = document.getElementById('client-reference').value;
    const description = document.getElementById('order-description').value;
    const pickupLocation = document.getElementById('pickup-location').value;
    const totalValue = document.getElementById('total-value').value;
    const paymentMethod = document.getElementById('payment-method').value;
    const alreadyPaid = document.getElementById('already-paid').checked;
    const needsChange = document.getElementById('needs-change').checked;
    const changeValue = document.getElementById('change-value').value;
    const deliveryTime = document.getElementById('delivery-time').value;
    const deliverTomorrow = document.getElementById('deliver-tomorrow').checked;
    const notes = document.getElementById('notes').value;

    let message = '';

    // Client info - Cliente, Telefone, Endereço, Referência
    message += `👤 Cliente: ${name || '[nome]'}\n`;
    message += `📞 Telefone: ${noPhone ? 'Sem telefone' : (phone || '[telefone]')}\n`;
    message += `🏠 Endereço: ${address || '[endereço]'}\n`;
    message += `📍 Referência: ${reference || '[referência]'}\n`;

    // Google Maps link
    const includeMapsLink = document.getElementById('include-maps-link')?.checked ?? true;
    if (includeMapsLink && address) {
        const mapQuery = encodeURIComponent(address + ', Rio de Janeiro - RJ');
        const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${mapQuery}`;
        message += `📍 Localização: ${mapsUrl}\n`;
    }

    // Order - com lógica de loja por item
    const lojaUnica = document.getElementById('loja-unica').checked;
    message += '\n📦 Pedido:\n';

    if (description) {
        const lines = description.split('\n').filter(line => line.trim());

        if (lojaUnica) {
            // Loja única: itens sem loja, mostrar only no campo Retirada
            lines.forEach((line, index) => {
                if (line.trim()) {
                    message += `${line.trim()}\n`;
                }
            });
        } else {
            // Loja por item - mostrar a loja ao lado de cada item
            // Se nenhuma loja foi selecionada, usa DEPOSITO por padrão
            lines.forEach((line, index) => {
                if (line.trim()) {
                    const store = (orderItems[index] && orderItems[index].store) ? orderItems[index].store : 'DEPOSITO';
                    message += `${line.trim()} - ${store}\n`;
                }
            });
        }
    } else {
        message += '[itens do pedido]\n';
    }

    // Pickup location (only show if Loja Única is enabled)
    if (lojaUnica) {
        message += `\n📍 Retirada: ${pickupLocation || (importedOrder?'A confirmar':'DEPOSITO')}\n`;
    }

    // Payment - Lógica de status para PIX e Cartão
    // alreadyPaid=true means "Pagar na entrega" checkbox is checked
    let paymentText = paymentMethod;
    if(importedOrder && (!paymentMethod || !el('market-when').value)){
        paymentText=(paymentMethod||'Pagamento')+' (A CONFIRMAR)';
    } else if (alreadyPaid) {
        paymentText = `${paymentMethod} (PAGAR NA ENTREGA)`;
    } else {
        paymentText = `${paymentMethod} (JÁ PAGO)`;
    }

    message += importedOrder && priceInCents(el('market-fee').value)===null
        ? `\n💰 Estimativa: R$ ${totalValue || '0,00'} (frete a confirmar)\n`
        : `\n💰 Valor: R$ ${totalValue || '0,00'}\n`;
    message += `💳 Pagamento: ${paymentText}\n`;

    if (paymentMethod === 'Dinheiro' && alreadyPaid && needsChange) {
        message += cashDetails(totalValue, changeValue).message || '';
    }

    // Schedule
    let schedule = '';
    if (deliveryTime) {
        schedule = deliveryTime;
    }
    if (deliverTomorrow) {
        schedule += schedule ? ' - ' : '';
        schedule += 'Amanhã';
    }

    message += `\n⏰ Horário: ${schedule || '[horário]'}\n`;

    // Notes
    if (notes) {
        message += `\n📝 Observações: ${notes}\n`;
    }

    return message;
}

function updateMessagePreview() {
    validateChange();
    const preview = document.getElementById('message-preview');
    const message = generateDeliveryMessage();
    preview.textContent = message;
}

function getCurrentDeliveryMessage() {
    return generateDeliveryMessage();
}

// ========================================
// Save Delivery
// ========================================

function saveDelivery(event) {
    event.preventDefault();

    if(!marketChecklist()){
        el('market-todo').querySelector('button').click();
        showToast('Confira os campos destacados antes de salvar.','error');
        return;
    }
    // Validate change if needed
    if (!validateChange()) {
        showToast(document.getElementById('change-error').textContent, 'error');
        document.getElementById('change-value').focus();
        return;
    }

    const name = document.getElementById('client-name').value;
    const phone = document.getElementById('client-phone').value;
    const noPhone = document.getElementById('no-phone').checked;
    const address = document.getElementById('client-address').value;
    const reference = document.getElementById('client-reference').value;
    const description = document.getElementById('order-description').value;
    const pickupLocation = document.getElementById('pickup-location').value;
    const totalValue = document.getElementById('total-value').value;
    const paymentMethod = document.getElementById('payment-method').value;
    const alreadyPaid = document.getElementById('already-paid').checked;
    const needsChange = document.getElementById('needs-change').checked;
    const changeValue = document.getElementById('change-value').value;
    const deliveryTime = document.getElementById('delivery-time').value;
    const deliverTomorrow = document.getElementById('deliver-tomorrow').checked;
    const notes = document.getElementById('notes').value;
    const saveClient = document.getElementById('save-client').checked;

    // Save client if needed
    if (saveClient && !selectedClientId) {
        // Check if client already exists with same name and phone
        const existingClient = clients.find(c =>
            c.nome.toLowerCase() === name.toLowerCase() &&
            c.telefone === phone
        );

        if (existingClient) {
            showToast('⚠️ CLIENTE JÁ CADASTRADO: ' + existingClient.nome, 'error');
            return;
        }

        const newClient = {
            id: generateId(),
            nome: name,
            telefone: noPhone ? '' : formatPhoneNumber(phone),
            endereco: address,
            pontoReferencia: reference,
            dataCadastro: new Date().toISOString()
        };
        clients.push(newClient);
        selectedClientId = newClient.id;
    }

    const previous = deliveries.find(d=>d.id === currentDeliveryId);
    const due = previous && isTomorrow(previous) === deliverTomorrow ? previous.due : day(deliverTomorrow ? 1 : 0);
    document.getElementById('due-filter').value = due;
    // Create delivery object
    const delivery = {
        id: currentDeliveryId || generateId(),
        status: previous?.status || 'Pendente', completed: previous?.completed || null,
        clienteId: selectedClientId,
        nome: name,
        telefone: noPhone ? '' : formatPhoneNumber(phone),
        pedido: description,
        itensPedido: orderItems, // Save the structured order items with store info
        retirada: pickupLocation,
        valor: totalValue,
        frete: importedOrder ? decimal(priceInCents(el('market-fee').value)) : previous?.frete,
        pagamento: paymentMethod,
        pagarNaEntrega: alreadyPaid,
        precisaTroco: needsChange,
        valorTroco: needsChange ? changeValue : '',
        endereco: address,
        referencia: reference,
        horario: deliveryTime,
        entregarAmanha: deliverTomorrow,
        observacoes: notes,
        due, data: previous?.data || new Date().toISOString()
    };

    // Update or add delivery
    if (currentDeliveryId) {
        const index = deliveries.findIndex(d => d.id === currentDeliveryId);
        if (index !== -1) {
            deliveries[index] = delivery;
        }
    } else {
        deliveries.push(delivery);
    }

    // Save to storage
    saveData();

    // Show success message
    showToast('Entrega salva com sucesso!', 'success');

    if(importedOrder)resetMarketOrder();
    showDeliveriesList();
}

// ========================================
// Order Type Toggle Functions
// ========================================

function copySalesSummary() {
    // Open the summary modal instead of directly copying
    showSummaryModal();
}

function showSummaryModal() {
    const modal = document.getElementById('summary-modal');
    const resultContainer = document.getElementById('summary-result-container');
    const summaryStore = document.getElementById('summary-store');
    const summaryObservation = document.getElementById('summary-observation');

    // Reset fields
    summaryStore.value = 'Marcão';
    summaryObservation.value = '';
    resultContainer.classList.add('hidden');

    modal.classList.remove('hidden');
}

function closeSummaryModal() {
    document.getElementById('summary-modal').classList.add('hidden');
}

function generateSalesSummary() {
    const totals = window._currentTotals;
    if (!totals) {
        showToast('Erro ao gerar resumo', 'error');
        return;
    }

    const store = document.getElementById('summary-store').value;
    const observation = document.getElementById('summary-observation').value.trim();

    // Build sales section
    let salesData = '';
    if (totals.totalDelivery > 0) {
        const parts = [];
        if (totals.totalCartao > 0) {
            parts.push(`Crédito R$ ${totals.totalCartao.toFixed(2)}`);
            parts.push(`Débito R$ ${totals.totalCartao.toFixed(2)}`);
        }
        if (totals.totalPix > 0) {
            parts.push(`Pix R$ ${totals.totalPix.toFixed(2)}`);
        }
        if (parts.length > 0) {
            salesData = parts.join(' • ');
        }
    }

    // Build final message
    let message;
    if (observation) {
        message = `Fechamento ${store}: ${observation} (${salesData})`;
    } else {
        message = `Fechamento ${store}: (${salesData})`;
    }

    // Display the message
    const resultContainer = document.getElementById('summary-result-container');
    const summaryMessage = document.getElementById('summary-message');
    summaryMessage.textContent = message;
    resultContainer.classList.remove('hidden');

    // Store message for copying
    window._currentSummaryMessage = message;
}

function copySummaryMessage() {
    const message = window._currentSummaryMessage;
    if (message) {
        copyToClipboard(message);
        showToast('Mensagem copiada!', 'success');
    }
}

function renderDeliveries() {
    dashboard();
    const container = document.getElementById('deliveries-list');
    const emptyState = document.getElementById('empty-state');

    // Sort by date (most recent first)
    const filter = document.getElementById('due-filter').value;
    const sortedDeliveries = deliveries.filter(d=>!filter || d.due === filter).sort((a, b) =>
        new Date(b.data) - new Date(a.data)
    );

    if (sortedDeliveries.length === 0) {
        container.innerHTML = '';
        emptyState.classList.remove('hidden');
        return;
    }

    emptyState.classList.add('hidden');

    // Calculate totals by payment method
    let totalDinheiro = 0;
    let totalCartao = 0;
    let totalPix = 0;

    sortedDeliveries.forEach(d => {
        const valor = parseCurrency(d.valor) || 0;

        if (d.pagamento === 'Dinheiro') {
            totalDinheiro += valor;
        } else if (d.pagamento === 'Cartão') {
            totalCartao += valor;
        } else if (d.pagamento === 'PIX') {
            totalPix += valor;
        }
    });

    container.innerHTML = sortedDeliveries.map(delivery => {
        let schedule = [delivery.due.split('-').reverse().join('/'), delivery.horario].filter(Boolean).join(' - ');
        if (isTomorrow(delivery)) {
            schedule += schedule ? ' - ' : '';
            schedule += 'Amanhã';
        }

        return `
            <div class="delivery-card" onclick="showDeliveryMessage(decodeURIComponent('${encodeURIComponent(delivery.id)}'))">
                <div class="card-header">
                    <div class="card-header-left">
                        <span class="card-client">${escapeHtml(delivery.nome)}</span>
                    </div>
                    <span class="card-value">R$ ${escapeHtml(delivery.valor)}</span>
                </div>
                <div class="card-address">
                    📍 ${escapeHtml(delivery.endereco)}
                </div>
                ${renderDeliveryItems(delivery)}
                <div class="card-time">
                    ⏰ ${escapeHtml(schedule || 'Sem horário')}
                </div>
                ${delivery.pagamento === 'Dinheiro' && delivery.pagarNaEntrega && delivery.precisaTroco ? '<div class="card-time">💵 ' + (cashDetails(delivery.valor, delivery.valorTroco).result || 'Conferir troco') + '</div>' : ''}
                ${stageField(delivery)}
                <div class="card-actions" onclick="event.stopPropagation()">
                    <button class="card-action-btn edit" onclick="editDelivery(decodeURIComponent('${encodeURIComponent(delivery.id)}'))">
                        ✏️ Editar
                    </button>
                    <button class="card-action-btn" onclick="copyDeliveryMessage(decodeURIComponent('${encodeURIComponent(delivery.id)}'))">
                        📋 Copiar
                    </button>
                    <button class="card-action-btn" onclick="shareDeliveryWhatsApp(decodeURIComponent('${encodeURIComponent(delivery.id)}'))">
                        📱 WhatsApp
                    </button>
                    <button class="card-action-btn delete" onclick="confirmDeleteDelivery(decodeURIComponent('${encodeURIComponent(delivery.id)}'))">
                        🗑️
                    </button>
                </div>
            </div>
        `;
    }).join('');
}

// ========================================
// Render Delivery Items for Card
// ========================================

function renderDeliveryItems(delivery) {
    // Try to use structured items first, then fallback to plain text
    const itens = delivery.itensPedido;
    const pedido = delivery.pedido;

    if (itens && itens.length > 0) {
        // Use structured items with store info
        return `<div class="card-items">` +
            itens.map((item, index) =>
                `<div class="card-item">` +
                    `<span class="card-item-number">${index + 1}.</span>` +
                    `<span class="card-item-text">${escapeHtml(item.text)}</span>` +
                    `${item.store ? `<span class="card-item-store">${escapeHtml(item.store)}</span>` : ''}` +
                `</div>`
            ).join('') +
            `</div>`;
    } else if (pedido) {
        // Fallback: parse plain text
        const lines = pedido.split('\n').filter(line => line.trim());
        if (lines.length > 0) {
            return `<div class="card-items">` +
                lines.map((line, index) => {
                    // Remove existing numbering if present
                    const cleanLine = line.replace(/^\d+[.)\-:]\s*/, '');
                    return `<div class="card-item">` +
                        `<span class="card-item-number">${index + 1}.</span>` +
                        `<span class="card-item-text">${escapeHtml(cleanLine)}</span>` +
                    `</div>`;
                }).join('') +
                `</div>`;
        }
    }

    return '';
}

// ========================================
// Modal Functions
// ========================================

function showDeliveryMessage(deliveryId) {
    const delivery = deliveries.find(d => d.id === deliveryId);
    if (!delivery) return;

    const modal = document.getElementById('message-modal');
    const modalMessage = document.getElementById('modal-message');

    // Generate message from delivery data
let message = '';
    message += `👤 Cliente: ${delivery.nome}\n`;
    message += `📞 Telefone: ${delivery.telefone || 'Sem telefone'}\n`;
    message += `🏠 Endereço: ${delivery.endereco || '[endereço]'}\n`;
    message += `📍 Referência: ${delivery.referencia || '[referência]'}\n`;

    // Google Maps link
    if (delivery.endereco) {
        const mapQuery = encodeURIComponent(delivery.endereco + ', Rio de Janeiro - RJ');
        const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${mapQuery}`;
        message += `📍 Localização: ${mapsUrl}\n`;
    }

    // Generate formatted order items - com lógica de loja por item
    if (delivery.itensPedido && delivery.itensPedido.length > 0) {
        message += `\n📦 Pedido:\n`;

        // Se for loja unica, nao mostrar loja ao lado dos itens
        if (delivery.retirada) {
            delivery.itensPedido.forEach((item) => {
                message += `${item.text}\n`;
            });
        } else {
            delivery.itensPedido.forEach((item) => {
                const storeText = item.store ? ` - ${item.store}` : ' - DEPOSITO';
                message += `${item.text}${storeText}\n`;
            });
        }
    } else if (delivery.pedido) {
        message += `\n📦 Pedido:\n`;
        const lines = delivery.pedido.split('\n').filter(line => line.trim());
        lines.forEach((line, index) => {
            const cleanLine = line.replace(/^\d+[.)\-:]\s*/, '');
            message += `${cleanLine}\n`;
        });
    }

    // Pickup location (only show if exists)
    if (delivery.retirada || !delivery.itensPedido || delivery.itensPedido.length === 0) {
        message += `\n📍 Retirada: ${delivery.retirada || 'DEPOSITO'}\n`;
    }

    // Payment logic
    let paymentText = delivery.pagamento;
    if (delivery.pagarNaEntrega) {
        paymentText = `${delivery.pagamento} (PAGAR NA ENTREGA)`;
    } else {
        paymentText = `${delivery.pagamento} (JÁ PAGO)`;
    }

    message += `\n💰 Valor: R$ ${delivery.valor}\n`;
    message += `💳 Pagamento: ${paymentText}\n`;

    if (delivery.pagamento === 'Dinheiro' && delivery.pagarNaEntrega && delivery.precisaTroco) {
        message += cashDetails(delivery.valor, delivery.valorTroco).message || 'Conferir troco com o cliente.\n';
    }

    if (delivery.horario || isTomorrow(delivery)) {
        let schedule = delivery.horario || '';
        if (isTomorrow(delivery)) {
            schedule += (schedule ? ' - ' : '') + 'Amanhã';
        }
        message += `\n⏰ Horário: ${schedule}\n`;
    }

    if (delivery.observacoes) {
        message += `\n📝 Observações: ${delivery.observacoes}\n`;
    }

    currentDeliveryId = deliveryId;
    modalMessage.textContent = message;
    modal.classList.remove('hidden');
}

function closeModal() {
    document.getElementById('message-modal').classList.add('hidden');
}

function copyMessage() {
    const message = document.getElementById('modal-message').textContent;
    copyToClipboard(message);
    showToast('Mensagem copiada!', 'success');
}

function shareWhatsApp() {
    const message = document.getElementById('modal-message').textContent;
    const encodedMessage = encodeURIComponent(message);
    window.open(`https://wa.me/?text=${encodedMessage}`, '_blank');
}

function shareSMS() {
    const delivery = deliveries.find(d => d.id === currentDeliveryId);
    if (!delivery || !delivery.telefone) {
        showToast('Cliente sem telefone', 'error');
        return;
    }

    const message = document.getElementById('modal-message').textContent;
    const encodedMessage = encodeURIComponent(message);
    const phone = delivery.telefone.replace(/\D/g, '');
    window.open(`sms:${phone}?body=${encodedMessage}`, '_blank');
}

function copyDeliveryMessage(deliveryId) {
    const delivery = deliveries.find(d => d.id === deliveryId);
    if (!delivery) return;

    let message = '';
    message += `👤 Cliente: ${delivery.nome}\n`;
    message += `📞 Telefone: ${delivery.telefone || 'Sem telefone'}\n`;
    message += `🏠 Endereço: ${delivery.endereco || '[endereço]'}\n`;
    message += `📍 Referência: ${delivery.referencia || '[referência]'}\n`;

// Google Maps link
    const includeMapsLink = document.getElementById('include-maps-link')?.checked ?? true;
    if (includeMapsLink && delivery.endereco) {
        const mapQuery = encodeURIComponent(delivery.endereco + ', Rio de Janeiro - RJ');
        const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${mapQuery}`;
        message += `📍 Localização: ${mapsUrl}\n`;
    }

    // Generate formatted order items - com lógica de loja por item
    if (delivery.itensPedido && delivery.itensPedido.length > 0) {
        message += `\n📦 Pedido:\n`;

        // Se for loja unica, nao mostrar loja ao lado dos itens
        if (delivery.retirada) {
            delivery.itensPedido.forEach((item) => {
                message += `${item.text}\n`;
            });
        } else {
            delivery.itensPedido.forEach((item) => {
                const storeText = item.store ? ` - ${item.store}` : ' - DEPOSITO';
                message += `${item.text}${storeText}\n`;
            });
        }
    } else if (delivery.pedido) {
        message += `\n📦 Pedido:\n`;
        const lines = delivery.pedido.split('\n').filter(line => line.trim());
        lines.forEach((line, index) => {
            const cleanLine = line.replace(/^\d+[.)\-:]\s*/, '');
            message += `${cleanLine}\n`;
        });
    }

    if (delivery.retirada || !delivery.itensPedido || delivery.itensPedido.length === 0) {
        message += `\n📍 Retirada: ${delivery.retirada || 'DEPOSITO'}\n`;
    }

    // Payment logic
    let paymentText = delivery.pagamento;
    if (delivery.pagarNaEntrega) {
        paymentText = `${delivery.pagamento} (PAGAR NA ENTREGA)`;
    } else {
        paymentText = `${delivery.pagamento} (JÁ PAGO)`;
    }

    message += `\n💰 Valor: R$ ${delivery.valor}\n`;
    message += `💳 Pagamento: ${paymentText}\n`;

    if (delivery.pagamento === 'Dinheiro' && delivery.pagarNaEntrega && delivery.precisaTroco) {
        message += cashDetails(delivery.valor, delivery.valorTroco).message || 'Conferir troco com o cliente.\n';
    }

    if (delivery.horario || isTomorrow(delivery)) {
        let schedule = delivery.horario || '';
        if (isTomorrow(delivery)) {
            schedule += (schedule ? ' - ' : '') + 'Amanhã';
        }
        message += `\n⏰ Horário: ${schedule}\n`;
    }

    if (delivery.observacoes) {
        message += `\n📝 Observações: ${delivery.observacoes}\n`;
    }

    copyToClipboard(message);
    showToast('Mensagem copiada!', 'success');
}

function shareDeliveryWhatsApp(deliveryId) {
    const delivery = deliveries.find(d => d.id === deliveryId);
    if (!delivery) return;

    let message = '';
    message += `👤 Cliente: ${delivery.nome}\n`;
    message += `📞 Telefone: ${delivery.telefone || 'Sem telefone'}\n`;
    message += `🏠 Endereço: ${delivery.endereco || '[endereço]'}\n`;
    message += `📍 Referência: ${delivery.referencia || '[referência]'}\n`;

    // Google Maps link
    const includeMapsLink = document.getElementById('include-maps-link')?.checked ?? true;
    if (includeMapsLink && delivery.endereco) {
        const mapQuery = encodeURIComponent(delivery.endereco + ', Rio de Janeiro - RJ');
        const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${mapQuery}`;
        message += `📍 Localização: ${mapsUrl}\n`;
    }

    // Generate formatted order items - com lógica de loja por item
    if (delivery.itensPedido && delivery.itensPedido.length > 0) {
        message += `\n📦 Pedido:\n`;

        // Se for loja unica, nao mostrar loja ao lado dos itens
        if (delivery.retirada) {
            delivery.itensPedido.forEach((item) => {
                message += `${item.text}\n`;
            });
        } else {
            delivery.itensPedido.forEach((item) => {
                const storeText = item.store ? ` - ${item.store}` : ' - DEPOSITO';
                message += `${item.text}${storeText}\n`;
            });
        }
    } else if (delivery.pedido) {
        message += `\n📦 Pedido:\n${delivery.pedido}\n`;
    }

    if (delivery.retirada || !delivery.itensPedido || delivery.itensPedido.length === 0) {
        message += `\n📍 Retirada: ${delivery.retirada || 'DEPOSITO'}\n`;
    }

    // Payment logic
    let paymentText = delivery.pagamento;
    if (delivery.pagarNaEntrega) {
        paymentText = `${delivery.pagamento} (PAGAR NA ENTREGA)`;
    } else {
        paymentText = `${delivery.pagamento} (JÁ PAGO)`;
    }

    message += `\n💰 Valor: R$ ${delivery.valor}\n`;
    message += `💳 Pagamento: ${paymentText}\n`;

    if (delivery.pagamento === 'Dinheiro' && delivery.pagarNaEntrega && delivery.precisaTroco) {
        message += cashDetails(delivery.valor, delivery.valorTroco).message || 'Conferir troco com o cliente.\n';
    }

    if (delivery.horario || isTomorrow(delivery)) {
        let schedule = delivery.horario || '';
        if (isTomorrow(delivery)) {
            schedule += (schedule ? ' - ' : '') + 'Amanhã';
        }
        message += `\n⏰ Horário: ${schedule}\n`;
    }

    if (delivery.observacoes) {
        message += `\n📝 Observações: ${delivery.observacoes}\n`;
    }

    // Send via WhatsApp
    const phone = delivery.telefone.replace(/\D/g, '');
    const encodedMessage = encodeURIComponent(message);
    window.open(`https://wa.me/${phone}?text=${encodedMessage}`, '_blank');
}

// ========================================
// Delete Functions
// ========================================

function bills(n){
    const parts=[];
    for(const v of [20000,10000,5000,2000,1000,500,200,100,50,25,10,5,1]){
        const qty=Math.floor(n/v);
        if(qty)parts.push(qty+' × '+reais(v));
        n%=v;
    }
    return parts.length?'Sugestão de notas e moedas\n'+parts.join('  ·  '):'';
}
