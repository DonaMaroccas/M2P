/* ========================================
   Delivery Pets - JavaScript
   ======================================== */

// ========================================
// Data Structures
// ========================================

let deliveries = [];
let clients = [];
let stores = STORE_CONFIG.getStoreIds();
let currentDeliveryId = null;
let selectedClientId = null;
let bathgroomSchedules = [];

// ========================================
// LocalStorage Functions
// ========================================

function loadData() {
    // Clear old localStorage store cache and use config.js instead
    clearOldStoreCache();

    const savedDeliveries = localStorage.getItem('deliveryPets_deliveries');
    const savedClients = localStorage.getItem('deliveryPets_clients');
    deliveries = JSON.parse(savedDeliveries || '[]');
    for(const order of deliveries){
        order.due ||= day(order.entregarAmanha ? 1 : 0, new Date(order.data || Date.now()));
    }

    if (savedClients) {
        clients = JSON.parse(savedClients);
    }

    // Load bathgroom schedules
    const savedBathgroom = localStorage.getItem('deliveryPets_bathgroom');
    if (savedBathgroom) {
        bathgroomSchedules = JSON.parse(savedBathgroom);
    }

    populateStoreDropdown();
}

function saveData() {
    localStorage.setItem('deliveryPets_deliveries', JSON.stringify(deliveries));
    localStorage.setItem('deliveryPets_clients', JSON.stringify(clients));
}

function navigateTo(screen) {
    window.scrollTo(0,0);
    if(screen==="home")dashboard();
    const navBtns = document.querySelectorAll('.nav-btn');
    const fab = document.querySelector('.fab');

    // Update nav buttons
    navBtns.forEach(b => {
        b.classList.remove('active');
        if (b.dataset.screen === screen) {
            b.classList.add('active');
        }
    });

    // Show/hide screens
    document.querySelectorAll('.screen').forEach(s => {
        s.classList.remove('active');
    });

    // Show/hide FAB (only on deliveries screen)
    if (fab) {
        fab.style.display = screen === 'deliveries' ? 'flex' : 'none';
    }

    if (screen === 'deliveries') {
        document.getElementById('deliveries-screen').classList.add('active');
        renderDeliveries();
    } else if (screen === 'replenishment') {
        document.getElementById('replenishment-screen').classList.add('active');
    } else if (screen === 'home') {
        document.getElementById('home-screen').classList.add('active');
    } else if (screen === 'bathgroom') {
        document.getElementById('bathgroom-screen').classList.add('active');
        renderBathgroomList();
    } else if (screen === 'faq') {
        document.getElementById('faq-screen').classList.add('active');
    } else if (screen === 'chat') {
        document.getElementById('chat-screen').classList.add('active');
        if (typeof ChatAI !== 'undefined' && ChatAI.history.length === 0) {
            ChatAI.init();
        }
    }
}

function initNavigation() {
    const navBtns = document.querySelectorAll('.nav-btn');

    navBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const screen = btn.dataset.screen;
            navigateTo(screen);
        });
    });

    // Event delegation for per-item store selects and description inputs
    const itemsContainer = document.getElementById('order-items-container');
    if (itemsContainer) {
        itemsContainer.addEventListener('change', (e) => {
            const select = e.target.closest('.item-store-select');
            if (select) {
                const index = parseInt(select.dataset.index, 10);
                updateItemStore(index, select.value);
            }
        });
        itemsContainer.addEventListener('input', (e) => {
            const input = e.target.closest('.order-item-input');
            if (input) {
                const index = parseInt(input.dataset.index, 10);
                updateItemText(index, input.value);
            }
        });
    }
}

function toggleFaq(button) {
    const item = button.parentElement;
    const answer = item.querySelector('.faq-answer');
    const toggle = button.querySelector('.faq-toggle');
    const isOpen = item.classList.contains('open');

    if (isOpen) {
        item.classList.remove('open');
        answer.style.maxHeight = null;
        toggle.textContent = '+';
    } else {
        item.classList.add('open');
        answer.style.maxHeight = answer.scrollHeight + 'px';
        toggle.textContent = '−';
    }
}

function confirmDeleteDelivery(deliveryId) {
    currentDeliveryId = deliveryId;
    document.getElementById('confirm-dialog').classList.remove('hidden');
}

function closeConfirmDialog() {
    document.getElementById('confirm-dialog').classList.add('hidden');
    currentDeliveryId = null;
}

function confirmDelete() {
    if (currentDeliveryId) {
        // Check if it's a bathgroom schedule or delivery
        const isBathgroom = bathgroomSchedules.some(s => s.id === currentDeliveryId);

        if (isBathgroom) {
            bathgroomSchedules = bathgroomSchedules.filter(s => s.id !== currentDeliveryId);
            localStorage.setItem('deliveryPets_bathgroom', JSON.stringify(bathgroomSchedules));
            renderBathgroomList();
            showToast('Agendamento excluído!', 'success');
        } else {
            deliveries = deliveries.filter(d => d.id !== currentDeliveryId);
            saveData();
            renderDeliveries();
            showToast('Entrega excluída', 'success');
        }
        currentDeliveryId = null;
    }
    closeConfirmDialog();
}

// ========================================
// Replenishment Functions
// ========================================

function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

function copyToClipboard(text) {
    navigator.clipboard.writeText(text).catch(() => {
        // Fallback for older browsers
        const textarea = document.createElement('textarea');
        textarea.value = text;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
    });
}

function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = `toast ${type}`;

    setTimeout(() => {
        toast.classList.add('hidden');
    }, 3000);
}

// ========================================
// Clients Modal Functions
// ========================================

function showClientsModal() {
    const modal = document.getElementById('clients-modal');
    const listContainer = document.getElementById('clients-list');
    const noClients = document.getElementById('no-clients');

    // Reset filter
    document.getElementById('client-filter').value = '';

    renderClientsList(clients);

    modal.classList.remove('hidden');
}

function renderClientsList(clientsToRender) {
    const listContainer = document.getElementById('clients-list');
    const noClients = document.getElementById('no-clients');

    if (clientsToRender.length === 0) {
        listContainer.innerHTML = '';
        noClients.classList.remove('hidden');
    } else {
        noClients.classList.add('hidden');
        listContainer.innerHTML = clientsToRender.map(client => `
            <div class="client-item" onclick="selectClientFromList('${client.id}')">
                <div class="client-info">
                    <div class="client-name">${escapeHtml(client.nome)}</div>
                    <div class="client-phone">${escapeHtml(client.telefone || 'Sem telefone')}</div>
                </div>
                <div class="client-actions">
                    <button class="client-action-btn" onclick="event.stopPropagation(); editClient('${client.id}')">✏️</button>
                    <button class="client-action-btn delete" onclick="event.stopPropagation(); confirmDeleteClient('${client.id}')">🗑️</button>
                </div>
            </div>
        `).join('');
    }
}

function filterClients(query) {
    if (!query) {
        renderClientsList(clients);
        return;
    }

    const filtered = clients.filter(client =>
        client.nome.toLowerCase().includes(query.toLowerCase()) ||
        (client.telefone && client.telefone.includes(query))
    );

    renderClientsList(filtered);
}

function closeClientsModal() {
    document.getElementById('clients-modal').classList.add('hidden');
}

function selectClientFromList(clientId) {
    const client = clients.find(c => c.id === clientId);
    if (!client) return;

    closeClientsModal();

    // Navigate to new delivery with client data
    showNewDeliveryForm();

    // Fill client data
    selectedClientId = client.id;
    document.getElementById('client-search').value = client.nome;
    document.getElementById('client-name').value = client.nome;
    document.getElementById('client-phone').value = client.telefone || '';
    document.getElementById('client-address').value = client.endereco || '';
    document.getElementById('client-reference').value = client.pontoReferencia || '';

    // Uncheck "save client" since it's already saved
    document.getElementById('save-client').checked = false;

    updateMessagePreview();
}

let editingClientId = null;

function editClient(clientId) {
    const client = clients.find(c => c.id === clientId);
    if (!client) return;

    editingClientId = clientId;
    document.getElementById('edit-client-id').value = client.id;
    document.getElementById('edit-client-name').value = client.nome;
    document.getElementById('edit-client-phone').value = client.telefone || '';
    document.getElementById('edit-client-address').value = client.endereco || '';
    document.getElementById('edit-client-reference').value = client.pontoReferencia || '';

    document.getElementById('edit-client-modal').classList.remove('hidden');
}

function closeEditClientModal() {
    document.getElementById('edit-client-modal').classList.add('hidden');
    editingClientId = null;
}

function formatPhoneEdit() {
    const input = document.getElementById('edit-client-phone');
    formatPhone(input);
}

document.getElementById('edit-client-form').addEventListener('submit', function(e) {
    e.preventDefault();

    const clientId = document.getElementById('edit-client-id').value;
    const clientIndex = clients.findIndex(c => c.id === clientId);

    if (clientIndex !== -1) {
        clients[clientIndex] = {
            ...clients[clientIndex],
            nome: document.getElementById('edit-client-name').value,
            telefone: formatPhoneNumber(document.getElementById('edit-client-phone').value),
            endereco: document.getElementById('edit-client-address').value,
            pontoReferencia: document.getElementById('edit-client-reference').value
        };

        saveData();
        closeEditClientModal();
        showClientsModal();
        showToast('Cliente atualizado!', 'success');
    }
});

function confirmDeleteClient(clientId) {
    if (confirm('Tem certeza que deseja excluir este cliente?')) {
        clients = clients.filter(c => c.id !== clientId);
        saveData();
        showClientsModal();
        showToast('Cliente excluído!', 'success');
    }
}

function deleteClient() {
    if (editingClientId) {
        confirmDeleteClient(editingClientId);
        closeEditClientModal();
    }
}

// ========================================
// Initialization
// ========================================

document.addEventListener('DOMContentLoaded', () => {
    loadData();
    initNavigation();
    initReplenishmentCatalog();

    // Listen for changes in the description textarea to sync with orderItems
    const descriptionField = document.getElementById('order-description');
    if (descriptionField) {
        descriptionField.addEventListener('input', () => {
            // Parse items when user types in description textarea
            parseOrderItems();
        });
    }

    // Close clients modal when clicking outside
    document.getElementById('clients-modal').addEventListener('click', (e) => {
        if (e.target === document.getElementById('clients-modal')) {
            closeClientsModal();
        }
    });

    // Close edit client modal when clicking outside
    document.getElementById('edit-client-modal').addEventListener('click', (e) => {
        if (e.target === document.getElementById('edit-client-modal')) {
            closeEditClientModal();
        }
    });

    // Show FAB on deliveries screen by default
    const fab = document.querySelector('.fab');
    if (fab) {
        fab.style.display = 'flex';
    }

    renderDeliveries();

    // Close dropdown when clicking outside
    document.addEventListener('click', (e) => {
        const dropdown = document.getElementById('client-dropdown');
        const searchInput = document.getElementById('client-search');

        if (!searchInput.contains(e.target) && !dropdown.contains(e.target)) {
            dropdown.classList.add('hidden');
        }

        // Close BT client dropdown when clicking outside
        const btDropdown = document.getElementById('bt-client-dropdown');
        const btSearchInput = document.getElementById('bt-cliente-search');

        if (btSearchInput && btDropdown) {
            if (!btSearchInput.contains(e.target) && !btDropdown.contains(e.target)) {
                btDropdown.classList.add('hidden');
                btDropdown.style.display = 'none';
            }
        }
    });

    // Close modal when clicking outside
    document.getElementById('message-modal').addEventListener('click', (e) => {
        if (e.target === document.getElementById('message-modal')) {
            closeModal();
        }
    });

    document.getElementById('confirm-dialog').addEventListener('click', (e) => {
        if (e.target === document.getElementById('confirm-dialog')) {
            closeConfirmDialog();
        }
    });
});


// ========================================
   // Banho e Tosa Functions
   // ========================================

   function formatBTPhone(input) {
       let value = input.value.replace(/\D/g, '');

       if (value.length > 0) {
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

       input.value = value.substring(0, 15);
   }

   function formatBTCurrency(input) {
       let value = input.value.replace(/\D/g, '');

       if (value.length > 0) {
           value = (parseInt(value) / 100).toFixed(2);
           value = value.replace('.', ',');
       }

       input.value = value;
   }

   function formatBTTime(input) {
       let value = input.value.replace(/\D/g, '');

       if (value.length > 2) {
           value = value.substring(0, 2) + ':' + value.substring(2);
       }

       input.value = value.substring(0, 5);
   }

function toggleBTAddress() {
        const taxidog = document.getElementById('bt-taxidog').checked;
        const addressSection = document.getElementById('bt-address-section');

        if (taxidog) {
            addressSection.classList.remove('hidden');
        } else {
            addressSection.classList.add('hidden');
        }
    }

    // ========================================
    // Banho e Tosa - Busca de Clientes
    // ========================================

    function searchBTClient(query) {
        const dropdown = document.getElementById('bt-client-dropdown');

        // Typing a search clears the new-client name field
        const clienteInput = document.getElementById('bt-cliente');
        if (clienteInput) clienteInput.value = '';

        if (!query || query.length < 2) {
            dropdown.classList.add('hidden');
            dropdown.style.display = 'none';
            return;
        }

        const lowerQuery = query.toLowerCase();
        const filtered = clients.filter(c =>
            c.nome.toLowerCase().includes(lowerQuery) ||
            (c.telefone && c.telefone.includes(query))
        );

        if (filtered.length === 0) {
            dropdown.innerHTML = '<div style="padding: 10px; color: var(--text-secondary);">Nenhum cliente encontrado</div>';
            dropdown.classList.remove('hidden');
            dropdown.style.display = 'block';
            return;
        }

        dropdown.innerHTML = filtered.map(client => `
            <div class="dropdown-item" onclick="selectBTClient('${client.id}')"
                 style="padding: 10px; cursor: pointer; border-bottom: 1px solid var(--border-color);">
                <div style="font-weight: bold;">${escapeHtml(client.nome)}</div>
                <div style="font-size: 12px; color: var(--text-secondary);">${escapeHtml(client.telefone || 'Sem telefone')}</div>
            </div>
        `).join('');

        dropdown.classList.remove('hidden');
        dropdown.style.display = 'block';
    }

    function selectBTClient(clientId) {
        const client = clients.find(c => c.id === clientId);
        if (!client) return;

        document.getElementById('bt-cliente').value = client.nome;
        document.getElementById('bt-cliente-search').value = client.nome;
        document.getElementById('bt-telefone').value = client.telefone || '';

        // Auto-fill pet data
        if (client.petNome) {
            document.getElementById('bt-pet-nome').value = client.petNome;
        }
        if (client.petRaca) {
            document.getElementById('bt-pet-raca').value = client.petRaca;
        }
        if (client.petPorte) {
            document.getElementById('bt-pet-porte').value = client.petPorte;
        }

        // Auto-fill address if has Taxidog
        if (client.endereco) {
            document.getElementById('bt-taxidog').checked = true;
            toggleBTAddress();
            document.getElementById('bt-endereco').value = client.endereco;
            document.getElementById('bt-referencia').value = client.pontoReferencia || '';
        }

        // Hide dropdown
        const dropdown = document.getElementById('bt-client-dropdown');
        dropdown.classList.add('hidden');
        dropdown.style.display = 'none';

        // Check save client by default since it's an existing client
        document.getElementById('bt-save-client').checked = true;
    }

    function onBTNewClientInput(value) {
        // When typing a new client name, clear the search selection
        const searchInput = document.getElementById('bt-cliente-search');
        if (value && searchInput) {
            searchInput.value = '';
        }
        // Hide dropdown when starting a new client
        const dropdown = document.getElementById('bt-client-dropdown');
        if (dropdown) {
            dropdown.classList.add('hidden');
            dropdown.style.display = 'none';
        }

        const saveClient = document.getElementById('bt-save-client');
        if (saveClient) {
            saveClient.checked = true;
        }
    }

    function saveBTClientData(cliente, telefone, petNome, petRaca, petPorte, endereco, referencia) {
        const existingIndex = clients.findIndex(c => c.nome.toLowerCase() === cliente.toLowerCase());

        if (existingIndex !== -1) {
            // Update existing client
            clients[existingIndex] = {
                ...clients[existingIndex],
                telefone: telefone,
                petNome: petNome,
                petRaca: petRaca,
                petPorte: petPorte,
                endereco: endereco,
                pontoReferencia: referencia
            };
        } else {
            // Create new client
            clients.push({
                id: generateId(),
                nome: cliente,
                telefone: telefone,
                petNome: petNome,
                petRaca: petRaca,
                petPorte: petPorte,
                endereco: endereco,
                pontoReferencia: referencia
            });
        }

        localStorage.setItem('deliveryPets_clients', JSON.stringify(clients));
    }

function copyBathgroomSchedule() {
       const cliente = document.getElementById('bt-cliente').value;
       const telefone = document.getElementById('bt-telefone').value;
       const petNome = document.getElementById('bt-pet-nome').value;
       const petRaca = document.getElementById('bt-pet-raca').value;
       const petPorte = document.getElementById('bt-pet-porte').value;
       const servico = document.getElementById('bt-servico').value;
       const taxidog = document.getElementById('bt-taxidog').checked;
       const endereco = document.getElementById('bt-endereco').value;
       const referencia = document.getElementById('bt-referencia').value;
       const valor = document.getElementById('bt-valor').value;
       const data = document.getElementById('bt-data').value;
       const horario = document.getElementById('bt-horario').value;
       const observacoes = document.getElementById('bt-observacoes').value;

       // Format date
       let dataFormatada = '';
       if (data) {
           const partes = data.split('-');
           dataFormatada = `${partes[2]}/${partes[1]}/${partes[0]}`;
       }

       // Format phone
       let telefoneFormatado = telefone;
       if (telefone) {
           telefoneFormatado = telefone;
       }

// Build message
        let message = '';
        message += `👤 Cliente: ${cliente || '[nome]'}\n`;
        message += `📞 Telefone: ${telefoneFormatado || '[telefone]'}\n`;

        if (taxidog) {
            message += `\n🚐 TaxiDog: Sim\n`;
            message += `🏠 Endereço: ${endereco || '[endereço]'}\n`;
            message += `📍 Ponto de Referência: ${referencia || '[referência]'}\n`;

            // Google Maps link - controlado pelo checkbox
            const includeMaps = document.getElementById('bt-include-maps')?.checked ?? true;
            if (includeMaps && endereco) {
                const mapQuery = encodeURIComponent(endereco + ', Rio de Janeiro - RJ');
                const mapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${mapQuery}`;
                message += `📍 Localização: ${mapsUrl}\n`;
            }
        }

        message += `\n🐶🐱 Pet:\n`;
        message += `\nNome: ${petNome || '[nome]'}\n`;
        message += `\nRaça: ${petRaca || '[raça]'}\n`;
        message += `\nPorte: ${petPorte || '[porte]'}\n`;
        message += `\n✂️ Serviço: ${servico || '[serviço]'}\n`;

        message += `\n💰 Valor: ${valor ? 'R$ ' + valor : 'R$ 0,00'}\n`;

        message += `\n📅 Data: ${dataFormatada || '[data]'}\n`;
        message += `⏰ Horário: ${horario || '[horário]'}\n`;

        message += `\n📝 Observações: ${observacoes || '-'}`;

copyToClipboard(message);
        showToast('Agendamento copiado!', 'success');
    }

    // ========================================
    // Banho e Tosa - Gerenciamento
    // ========================================

    let editingScheduleId = null;

    function saveBathgroomSchedule() {
        let cliente = document.getElementById('bt-cliente').value;
        const clienteSearch = document.getElementById('bt-cliente-search').value;
        const telefone = document.getElementById('bt-telefone').value;
        const petNome = document.getElementById('bt-pet-nome').value;
        const petRaca = document.getElementById('bt-pet-raca').value;
        const petPorte = document.getElementById('bt-pet-porte').value;
        const servico = document.getElementById('bt-servico').value;
        const taxidog = document.getElementById('bt-taxidog').checked;
        const endereco = document.getElementById('bt-endereco').value;
        const referencia = document.getElementById('bt-referencia').value;
        const valor = document.getElementById('bt-valor').value;
        const data = document.getElementById('bt-data').value;
        const horario = document.getElementById('bt-horario').value;
        const observacoes = document.getElementById('bt-observacoes').value;

        if (!cliente && !clienteSearch) {
            showToast('Preencha o Cliente', 'error');
            return;
        }
        if (!petNome) {
            showToast('Preencha o Nome do Pet', 'error');
            return;
        }

        cliente = cliente || clienteSearch;

        // Save/Update client data if checkbox is checked
        const saveClient = document.getElementById('bt-save-client')?.checked;
        if (saveClient) {
            saveBTClientData(
                cliente,
                telefone,
                petNome,
                petRaca,
                petPorte,
                taxidog ? endereco : '',
                taxidog ? referencia : ''
            );
        }

        const scheduleData = {
            id: editingScheduleId || generateId(),
            cliente,
            telefone,
            petNome,
            petRaca,
            petPorte,
            servico,
            taxidog,
            endereco,
            referencia,
            valor,
            data,
            horario,
            observacoes,
            createdAt: editingScheduleId
                ? bathgroomSchedules.find(s => s.id === editingScheduleId)?.createdAt || new Date().toISOString()
                : new Date().toISOString()
        };

        if (editingScheduleId) {
            const index = bathgroomSchedules.findIndex(s => s.id === editingScheduleId);
            if (index !== -1) {
                bathgroomSchedules[index] = scheduleData;
            }
            editingScheduleId = null;
        } else {
            bathgroomSchedules.push(scheduleData);
        }
        localStorage.setItem('deliveryPets_bathgroom', JSON.stringify(bathgroomSchedules));

        clearBathgroomForm();
        closeBathgroomModal();
        showToast('Agendamento salvo!', 'success');
    }

    function copyBathgroomMessage(scheduleId) {
        const schedule = bathgroomSchedules.find(s => s.id === scheduleId);
        if (!schedule) return;

        const message = generateBathgroomMessage(schedule);
        copyToClipboard(message);
        showToast('Agendamento copiado!', 'success');
    }

    function generateBathgroomMessage(schedule) {
        const telefoneFormatado = schedule.telefone || '[telefone]';

        let message = '';
        message += `👤 Cliente: ${schedule.cliente || '[nome]'}\n`;
        message += `📞 Telefone: ${telefoneFormatado}\n`;

        if (schedule.taxidog) {
            message += `\n🚐 TaxiDog: Sim\n`;
            message += `🏠 Endereço: ${schedule.endereco || '[endereço]'}\n`;
            message += `📍 Ponto de Referência: ${schedule.referencia || '[referência]'}\n`;

            const includeMaps = document.getElementById('bt-include-maps')?.checked ?? true;
            if (includeMaps && schedule.endereco) {
                const mapQuery = encodeURIComponent(schedule.endereco + ', Rio de Janeiro - RJ');
                const mapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${mapQuery}`;
                message += `📍 Localização: ${mapsUrl}\n`;
            }
        }

        message += `\n🐶🐱 Pet:\n`;
        message += `\nNome: ${schedule.petNome || '[nome]'}\n`;
        message += `\nRaça: ${schedule.petRaca || '[raça]'}\n`;
        message += `\nPorte: ${schedule.petPorte || '[porte]'}\n`;
        message += `\n✂️ Serviço: ${schedule.servico || '[serviço]'}\n`;

        message += `\n💰 Valor: ${schedule.valor ? 'R$ ' + schedule.valor : 'R$ 0,00'}\n`;

        const dataFormatada = schedule.data ? formatDateBR(schedule.data) : '[data]';
        message += `\n📅 Data: ${dataFormatada}\n`;
        message += `⏰ Horário: ${schedule.horario || '[horário]'}\n`;

        message += `\n📝 Observações: ${schedule.observacoes || '-'}`;

        return message;
    }

    function editBathgroomSchedule(scheduleId) {
        const schedule = bathgroomSchedules.find(s => s.id === scheduleId);
        if (!schedule) return;

        editingScheduleId = scheduleId;

        document.getElementById('bt-cliente').value = schedule.cliente || '';
        document.getElementById('bt-telefone').value = schedule.telefone || '';
        document.getElementById('bt-pet-nome').value = schedule.petNome || '';
        document.getElementById('bt-pet-raca').value = schedule.petRaca || '';
        document.getElementById('bt-pet-porte').value = schedule.petPorte || '';
        document.getElementById('bt-servico').value = schedule.servico || '';
        document.getElementById('bt-taxidog').checked = schedule.taxidog || false;

        toggleBTAddress();

        document.getElementById('bt-endereco').value = schedule.endereco || '';
        document.getElementById('bt-referencia').value = schedule.referencia || '';
        document.getElementById('bt-valor').value = schedule.valor || '';
        document.getElementById('bt-data').value = schedule.data || '';
        document.getElementById('bt-horario').value = schedule.horario || '';
        document.getElementById('bt-observacoes').value = schedule.observacoes || '';

        document.getElementById('bathgroom-form-title').textContent = '✂️ Editar Agendamento';
        const modal = document.getElementById('bathgroom-modal');
        modal.classList.remove('hidden');
        modal.style.display = 'flex';
        modal.style.zIndex = '9999';
    }

    function confirmDeleteBathgroom(scheduleId) {
        currentDeliveryId = scheduleId;
        document.getElementById('confirm-dialog').classList.remove('hidden');
    }

    function deleteBathgroomSchedule() {
        if (currentDeliveryId) {
            bathgroomSchedules = bathgroomSchedules.filter(s => s.id !== currentDeliveryId);
            localStorage.setItem('deliveryPets_bathgroom', JSON.stringify(bathgroomSchedules));
            renderBathgroomList();
            currentDeliveryId = null;
            showToast('Agendamento excluído!', 'success');
        }
        document.getElementById('confirm-dialog').classList.add('hidden');
    }

    function clearBathgroomForm() {
        const el = (id) => document.getElementById(id);

        if (el('bt-cliente')) el('bt-cliente').value = '';
        if (el('bt-cliente-search')) el('bt-cliente-search').value = '';
        if (el('bt-telefone')) el('bt-telefone').value = '';
        if (el('bt-pet-nome')) el('bt-pet-nome').value = '';
        if (el('bt-pet-raca')) el('bt-pet-raca').value = '';
        if (el('bt-pet-porte')) el('bt-pet-porte').value = '';
        if (el('bt-servico')) el('bt-servico').value = '';
        if (el('bt-taxidog')) el('bt-taxidog').checked = false;
        if (el('bt-endereco')) el('bt-endereco').value = '';
        if (el('bt-referencia')) el('bt-referencia').value = '';
        if (el('bt-valor')) el('bt-valor').value = '';
        if (el('bt-data')) el('bt-data').value = '';
        if (el('bt-horario')) el('bt-horario').value = '';
        if (el('bt-observacoes')) el('bt-observacoes').value = '';
        if (el('bt-save-client')) el('bt-save-client').checked = false;

        // Toggle address section if exists
        const addressSection = document.getElementById('bt-address-section');
        if (addressSection) {
            addressSection.classList.add('hidden');
        }
    }

    function showBathgroomForm() {
        console.log('Abrindo formulário...');
        clearBathgroomForm();
        document.getElementById('bathgroom-form-title').textContent = '✂️ Novo Agendamento';

        const modal = document.getElementById('bathgroom-modal');
        modal.classList.remove('hidden');
        modal.style.display = 'flex';
        modal.style.zIndex = '9999';
    }

    function closeBathgroomModal() {
        console.log('Fechando formulário...');
        const modal = document.getElementById('bathgroom-modal');
        modal.classList.add('hidden');
        modal.style.display = 'none';
        renderBathgroomList();
    }

    function renderBathgroomList() {
        const container = document.getElementById('bathgroom-list');
        const emptyState = document.getElementById('bathgroom-empty');

        if (bathgroomSchedules.length === 0) {
            container.innerHTML = '';
            emptyState.classList.remove('hidden');
            return;
        }

        emptyState.classList.add('hidden');

        const sorted = [...bathgroomSchedules].reverse();

        container.innerHTML = sorted.map(schedule => {
            return `
                <div class="delivery-card" onclick="copyBathgroomMessage('${schedule.id}')">
                    <div class="card-header">
                        <div class="card-header-left">
                            <span class="card-client">${schedule.petNome}</span>
                        </div>
                        <span class="card-value">${schedule.horario || '-'}</span>
                    </div>
                    <div class="card-address">
                        ${schedule.servico || 'Serviço não especificado'}
                    </div>
                    <div class="card-address">
                        👤 ${schedule.cliente} ${schedule.telefone ? '- ' + schedule.telefone : ''}
                    </div>
                    <div class="card-address">
                        ${schedule.data ? '📅 ' + formatDateBR(schedule.data) : ''}
                    </div>
                    <div class="card-actions" onclick="event.stopPropagation()">
                        <button class="card-action-btn" onclick="copyBathgroomMessage('${schedule.id}')">📋</button>
                        <button class="card-action-btn" onclick="editBathgroomSchedule('${schedule.id}')">✏️</button>
                        <button class="card-action-btn delete" onclick="confirmDeleteBathgroom('${schedule.id}')">🗑️</button>
                    </div>
                </div>
            `;
        }).join('');
    }

    function formatDateBR(dateStr) {
        if (!dateStr) return '';
        const partes = dateStr.split('-');
        return `${partes[2]}/${partes[1]}/${partes[0]}`;
    }

    // Validity Functions
