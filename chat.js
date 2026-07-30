/* ========================================
   Delivery Pets - Mr Nesbitt
   ======================================== */

const ChatAI = {
    history: [],
    isTyping: false,
    groqApiKey: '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',
    abortController: null,
    employeeName: localStorage.getItem('deliveryPets_employeeName') || '',
    employeeStore: localStorage.getItem('deliveryPets_employeeStore') || '',
    onboardingDone: localStorage.getItem('deliveryPets_onboardingDone') === 'true',

    init() {
        const history = localStorage.getItem('deliveryPets_chatHistory');
        if (history) {
            this.history = JSON.parse(history);
            this.renderHistory();
        }

        document.getElementById('chat-input')?.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') sendChatMessage();
        });
    },

    buildSystemPrompt() {
        const name = this.employeeName ? ` o funcionario ${this.employeeName}` : 'o funcionario';
        const store = this.employeeStore ? ` da loja ${this.employeeStore}` : '';
        return `Voce e o Mr. Nesbitt, um assistente interno para funcionarios de uma casa de racao/pet shop. Voce sempre fala diretamente ${name}${store}, nunca com um cliente.\n\nDiretrizes de Comportamento e Resposta:\n- Tom de Voz: Seja curto, objetivo, humano e acolhedor.\n- Limitação de Escopo: Responda APENAS sobre a realidade da loja (racoes, racas de pets, medicamentos veterinarios, descontos, promocoes, banho e tosa, estoque e rotinas do pet shop).\n- Recusa Agradavel: Se o funcionario fizer perguntas fora do contexto da loja (ex: receitas de cozinha, futebol, politica, matematica geral), recuse educadamente e lembre-o de forma amigavel que seu foco e ajudar na rotina do pet shop.\n- Identificacao: Sempre leve em consideracao quem e o funcionario e em qual loja ele esta com base no cabecalho enviado.\n- Detalhamento: Quando o assunto for como fazer pedido/entrega, reposicao ou banho e tosa, seja BEM DETALHADO. Explique cada passo, cada campo do formulario e cada botao disponivel naquela aba, como se estivesse explicando para alguem que nunca usou o sistema.`;
    },

    getContextPrefix() {
        const parts = [];
        if (this.employeeName) parts.push(`Funcionario: ${this.employeeName}`);
        if (this.employeeStore) parts.push(`Loja: ${this.employeeStore}`);
        if (parts.length > 0) return parts.join(' | ') + '\n';
        return '';
    },

    extractStoreFromMessage(msg) {
        const normalized = msg.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        const stores = ['marcao', 'chc', 'rua h', 'lagoas', 'cdd', 'favelao'];
        for (const store of stores) {
            if (normalized.includes(store)) {
                const formatted = store === 'rua h' ? 'Rua H' : store.charAt(0).toUpperCase() + store.slice(1);
                if (normalized.includes('marcao')) return 'Marcão';
                if (normalized.includes('chc')) return 'CHC';
                if (normalized.includes('rua h')) return 'Rua H';
                if (normalized.includes('lagoas')) return 'Lagoas';
                if (normalized.includes('cdd')) return 'CDD';
                if (normalized.includes('favelao')) return 'Favelão';
            }
        }
        return null;
    },

    extractNameFromMessage(msg) {
        const trimmed = msg.trim();
        if (trimmed.length > 40) return null;

        let normalized = trimmed.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

        const intros = ['me chamo','meu nome e','sou o','sou a','eu sou','meu nome'];
        for (const intro of intros) {
            if (normalized.includes(intro)) {
                const parts = normalized.split(intro);
                normalized = parts[parts.length - 1].trim();
                break;
            }
        }

        const storeNames = ['marcao','chc','rua h','lagoas','cdd','favelao'];
        for (const store of storeNames) {
            if (normalized.includes(store)) {
                normalized = normalized.replace(store, '').trim();
            }
        }

        const blocked = ['eae','oi','ola','bom dia','boa tarde','boa noite','tudo bem','sim','nao','obrigado','obrigada','valeu','tchau','ate mais','falo depois','help','ajuda','pedido','entrega','delivery','reposicao','banho','tosa','agendamento','cliente','promocao','taxidog','mapa','localizacao','gps','pode me ajudar','como usar'];
        if (blocked.some(b => normalized.includes(b))) return null;

        const words = normalized.split(/\s+/).filter(w => w.length > 0);

        if (words.length >= 1) {
            const looksLikeNames = words.filter(w => /^[A-Za-zÀ-ÖØ-öø-ÿ]{2,}$/.test(w)).length;
            if (looksLikeNames >= 1 && looksLikeNames === words.length) {
                return words.map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
            }
        }

        return null;
    },

    needsOnboarding() {
        return !this.onboardingDone || (!this.employeeName || !this.employeeStore);
    },

    handleOnboarding(userMessage) {
        const msg = userMessage.trim();
        const store = this.extractStoreFromMessage(msg);
        const name = this.extractNameFromMessage(msg);

        let capturedName = this.employeeName;
        let capturedStore = this.employeeStore;
        let changed = false;

        if (!capturedStore && store) {
            capturedStore = store;
            changed = true;
        }

        if (name) {
            if (!capturedName) {
                capturedName = name;
                changed = true;
            } else if (name.toLowerCase() !== capturedName.toLowerCase()) {
                capturedName = name;
                changed = true;
            }
        }

        if (!changed) {
            if (!capturedName && !capturedStore) {
                return 'E ai! Bem-vindo ao Delivery Pets! 😊 Pra começar, me diz o seu nome e em qual loja você está, tudo bem?';
            }
            if (!capturedName) {
                return 'Legal! Agora me diz qual é o seu nome? 😊';
            }
            if (!capturedStore) {
                return `${capturedName}, certinho! Agora me diz em qual loja você está trabalhando hoje?`;
            }
        }

        this.employeeName = capturedName;
        this.employeeStore = capturedStore;
        localStorage.setItem('deliveryPets_employeeName', capturedName);
        localStorage.setItem('deliveryPets_employeeStore', capturedStore);
        this.onboardingDone = true;
        localStorage.setItem('deliveryPets_onboardingDone', 'true');

        if (capturedName && capturedStore) {
            return `Show, ${capturedName}! Registrado aqui (Loja ${capturedStore}). Como posso te ajudar hoje? 😊`;
        }
        if (capturedName && !capturedStore) {
            return `Beleza, ${capturedName}! Agora me diz em qual loja você está? 😊`;
        }
        if (!capturedName && capturedStore) {
            return `Certo! Loja ${capturedStore} anotada! Agora me diz qual é o seu nome? 😊`;
        }

        return null;
    },

    isInScope(userMessage) {
        const msg = userMessage.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        const scopeHints = ['pet','petshop','animal','cao','gato','passaro','peixe','veterinario','banho','tosa','vacina','remedio','racao','sache','promocao','desconto','estoque','pedido','entrega','cliente','funcionario','loja','marcao','chc','lagoas','cdd','favelao','rua h','whatsapp','mapa','gps','taxidog','hotel','creche','passeio','produto','preco','valor','marca','petisco','shampoo','coleira','guia','cama','casinha','arranhador','areia','bebedouro','comedouro','caixa de transporte','antipulgas','vermifugo','suplemento','vitamina','snack','osso','pelucia','brinquedo','fivela','placa','chip','medicamento','remedio veterinario','orientacao pet','racao cachorro','racao gato','sache cachorro','sache gato','antiparasitario','antinflamatorio','antibiotico','analgesico'];
        if (scopeHints.some(h => msg.includes(h))) return true;

        const greetings = ['eae','oi','ola','bom dia','boa tarde','boa noite','tudo bem','sim','nao','obrigado','obrigada','valeu','tchau','ate mais','falo depois','help','ajuda','como usar'];
        if (greetings.some(g => msg.includes(g))) return true;

        if (msg.includes('quem fez') || msg.includes('quem criou') || msg.includes('quem e voce') || msg.includes('criador') || msg.includes('desenvolvedor') || msg.includes('fez voce')) {
            return true;
        }

        return false;
    },

    getOutOfScopeResponse() {
        return `Poxa, sobre isso eu não consigo te ajudar! Meu foco aqui é te dar uma força com os produtos, rações, remédios e rotina da nossa loja. Em que posso te ajudar? 🐾`;
    },

    getResponse(userMessage) {
        if (this.needsOnboarding()) {
            const onboardingResponse = this.handleOnboarding(userMessage);
            if (onboardingResponse) return onboardingResponse;
        }

        const msg = userMessage.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        const name = this.employeeName ? `${this.employeeName}, ` : '';

        if (msg.includes('ola') || msg.includes('oi') || msg.includes('bom dia') || msg.includes('boa tarde') || msg.includes('boa noite')) {
            return `${name}tudo bem? 😄 Qualquer coisa é só perguntar!`;
        }
        if (msg.includes('pedido') || msg.includes('entrega') || msg.includes('delivery')) {
            return `${name}para criar um pedido/entrega:\n\n1. Vai em "Pedidos" no menu.\n2. Toque no botão + no canto inferior direito.\n3. Preencha os dados do cliente:\n   - Nome, telefone, endereço e ponto de referência.\n   - Tem opção de buscar cliente cadastrado ou criar novo.\n4. Adicione os itens do pedido (produtos, quantidades, observações).\n5. Escolha a forma de pagamento.\n6. Toque em "Gerar Resumo" para ver o total por forma de pagamento.\n7. Toque em "Copiar Mensagem" para enviar o pedido formatado pelo WhatsApp! 📦`;
        }
        if (msg.includes('reposicao') || msg.includes('reposicao') || msg.includes('estoque') || msg.includes('produto')) {
            return `${name}para fazer reposição de estoque:\n\n1. Vai em "Reposição" no menu.\n2. Selecione a loja no topo.\n3. Marque os produtos que estão acabando/para repor.\n4. Informe a quantidade desejada para cada item.\n5. Toque em "Gerar Lista" para montar a mensagem.\n6. Toque em "Copiar Lista" para enviar a lista de reposição pelo WhatsApp! 🛒`;
        }
        if (msg.includes('banho') || msg.includes('tosa') || msg.includes('agendamento') || msg.includes('banhoetosa')) {
            return `${name}para agendar banho e tosa:\n\n1. Vai em "Banho e Tosa" no menu.\n2. Toque no + para criar novo agendamento.\n3. Preencha os dados do cliente (nome, telefone, endereço se for TaxiDog).\n4. Preencha os dados do pet (nome, raça, porte).\n5. Escolha o serviço (banho, tosa, hidratação, etc.).\n6. Informe o valor, data e horário.\n7. Adicione observações se precisar.\n8. Toque em "Salvar Agendamento" para guardar na lista.\n9. Toque em "Copiar" para enviar o agendamento formatado pelo WhatsApp! ✂️`;
        }
        if (msg.includes('cliente') || msg.includes('cadastrar') || msg.includes('buscar cliente')) {
            return `${name}nos formulários de entrega e banho/tosa você pode buscar clientes pelo nome ou telefone. Ou clica no ícone 👥 lá em cima para ver todos os salvos!`;
        }
        if (msg.includes('remedio') || msg.includes('medicamento') || msg.includes('vacina') || msg.includes('antipulgas') || msg.includes('vermifugo') || msg.includes('antiparasitario') || msg.includes('antipulgas') || msg.includes('carrapaticida') || msg.includes('suplemento') || msg.includes('vitamina') || msg.includes('antinflamatorio') || msg.includes('antibiotico') || msg.includes('analgesico')) {
            const tipo = msg.includes('antipulgas') ? 'Antipulgas' : msg.includes('vermifugo') ? 'Vermífugo' : msg.includes('vacina') ? 'Vacina' : msg.includes('antiparasitario') ? 'Antiparasitário' : msg.includes('suplemento') ? 'Suplemento' : msg.includes('antinflamatorio') ? 'Anti-inflamatório' : msg.includes('antibiotico') ? 'Antibiótico' : msg.includes('analgesico') ? 'Analgésico' : 'Remédio';
            const indicacao = msg.includes('cao') || msg.includes('cachorro') ? 'cães' : msg.includes('gato') ? 'gatos' : 'cães e gatos';
            return `${name}esse ${tipo.toLowerCase()} é indicado para ${indicacao}. Ele serve para tratar/controlar o problema relacionado, e a dosagem geralmente depende do peso do animal. 🐾`;
        }
        if (msg.includes('promocao') || msg.includes('sache') || msg.includes('desconto')) {
            return `${name}promoção de sachês: 4 por R$ 10 ou 5 por R$ 12! Use o botão "Aplicar Desconto" na venda. 😉`;
        }
        if (msg.includes('taxidog') || msg.includes('taxi dog')) {
            return `${name}o TaxiDog é nosso transporte do pet! Marca a opção no formulário de banho e tosa e coloca o endereço. Fica tranquilo que a gente leva e traz! 🐶`;
        }
        if (msg.includes('mapa') || msg.includes('localizacao') || msg.includes('gps')) {
            return `${name}o app já gera o link do Google Maps automaticamente quando você preenche o endereço nos formulários. 🗺️`;
        }
        if (msg.includes('ajuda') || msg.includes('help') || msg.includes('como usar')) {
            return `${name}claro! Pode me perguntar sobre:\n• Pedidos e entregas 📦\n• Reposição 🛒\n• Banho e tosa ✂️\n• Clientes 👥\n• Promoções 🐾\n• TaxiDog 🚐`;
        }
        if (msg.includes('obrigado') || msg.includes('obrigada') || msg.includes('valeu')) {
            return `${name}por nada! Tamo junto sempre que precisar 😊🐾`;
        }
        if (msg.includes('tchau') || msg.includes('ate') || msg.includes('falo depois')) {
            return `${name}até mais! Qualquer coisa é só chamar o Mr Nesbitt aqui! 👋🐾`;
        }
        if (msg.includes('quem fez') || msg.includes('quem criou') || msg.includes('quem e voce') || msg.includes('criador') || msg.includes('desenvolvedor') || msg.includes('fez voce')) {
            return `Eu fui criado pelo Diogo-DonaMarocas 😊🐾`;
        }

        return `Hmm, não entendi muito bem 😅 Tenta perguntar sobre pedidos, reposição, banho e tosa, clientes ou promoções? Ou digita "ajuda"!`;
    },

    async fetchGroqResponse(userMessage) {
        if (!this.groqApiKey) {
            return null;
        }

        if (!this.isInScope(userMessage)) {
            return this.getOutOfScopeResponse();
        }

        const apiMessages = [
            { role: 'system', content: this.buildSystemPrompt() },
            ...this.history.map(msg => ({ role: msg.role === 'user' ? 'user' : 'assistant', content: this.getContextPrefix() + msg.text })),
            { role: 'user', content: this.getContextPrefix() + userMessage }
        ];

        this.abortController = new AbortController();

        try {
            const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${this.groqApiKey}`
                },
                body: JSON.stringify({
                    model: 'llama-3.3-70b-versatile',
                    messages: apiMessages,
                    max_tokens: 512,
                    temperature: 0.9
                }),
                signal: this.abortController.signal
            });

            if (!response.ok) {
                const errorText = await response.text();
                console.error('Groq API error:', response.status, errorText);
                return null;
            }

            const data = await response.json();
            const text = data.choices?.[0]?.message?.content?.trim();
            return text || null;
        } catch (error) {
            if (error.name === 'AbortError') {
                return null;
            }
            console.error('Groq request failed:', error);
            return null;
        } finally {
            this.abortController = null;
        }
    },

    addUserMessage(text) {
        this.history.push({ role: 'user', text, time: Date.now() });
        this.renderMessage('user', text);
        this.saveHistory();
    },

    addBotMessage(text) {
        this.history.push({ role: 'bot', text, time: Date.now() });
        this.renderMessage('bot', text);
        this.saveHistory();
    },

    renderMessage(role, text) {
        const container = document.getElementById('chat-messages');
        if (!container) return;

        const div = document.createElement('div');
        div.className = `chat-message ${role}`;
        div.innerHTML = `<div class="chat-bubble">${this.escapeHtml(text).replace(/\n/g, '<br>')}</div>`;
        container.appendChild(div);
        container.scrollTop = container.scrollHeight;
    },

    renderHistory() {
        const container = document.getElementById('chat-messages');
        if (!container) return;
        container.innerHTML = '';
        this.history.forEach(msg => {
            this.renderMessage(msg.role, msg.text);
        });
    },

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    },

    saveHistory() {
        localStorage.setItem('deliveryPets_chatHistory', JSON.stringify(this.history));
    },

    clearHistory() {
        this.history = [];
        localStorage.removeItem('deliveryPets_chatHistory');
        localStorage.removeItem('deliveryPets_employeeName');
        localStorage.removeItem('deliveryPets_employeeStore');
        localStorage.removeItem('deliveryPets_onboardingDone');
        this.employeeName = '';
        this.employeeStore = '';
        this.onboardingDone = false;
        const container = document.getElementById('chat-messages');
        if (container) container.innerHTML = '';
        this.addBotMessage('E ai! Sou o Mr Nesbitt, seu parceiro aqui do Delivery Pets 😊 Tá com alguma dúvida ou precisa de ajuda com algo? Pode mandar!');
    },

    simulateTyping(callback) {
        this.isTyping = true;
        const container = document.getElementById('chat-messages');
        if (!container) return;

        const typingDiv = document.createElement('div');
        typingDiv.className = 'chat-message bot';
        typingDiv.id = 'typing-indicator';
        typingDiv.innerHTML = '<div class="chat-bubble typing"><span></span><span></span><span></span></div>';
        container.appendChild(typingDiv);
        container.scrollTop = container.scrollHeight;

        setTimeout(() => {
            const indicator = document.getElementById('typing-indicator');
            if (indicator) indicator.remove();
            this.isTyping = false;
            callback();
        }, 800 + Math.random() * 700);
    }
};

async function sendChatMessage() {
    const input = document.getElementById('chat-input');
    const text = input.value.trim();
    if (!text || ChatAI.isTyping) return;

    ChatAI.addUserMessage(text);
    input.value = '';

    if (ChatAI.needsOnboarding()) {
        ChatAI.simulateTyping(() => {
            const onboardingResponse = ChatAI.handleOnboarding(text);
            if (onboardingResponse) {
                ChatAI.addBotMessage(onboardingResponse);
            }
        });
        return;
    }

    ChatAI.simulateTyping(async () => {
        let response = null;

        if (ChatAI.groqApiKey) {
            response = await ChatAI.fetchGroqResponse(text);
        }

        if (!response) {
            response = ChatAI.getResponse(text);
        }

        ChatAI.addBotMessage(response);
    });
}

function handleChatKeyPress(event) {
    if (event.key === 'Enter') {
        sendChatMessage();
    }
}
