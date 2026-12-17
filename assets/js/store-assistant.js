(() => {
    "use strict";
    if (document.querySelector(".passo-float-tools"))
        return;
    const config = window.PASSO_CHATBOT_CONFIG || {
        endpoint: "",
        method: "POST",
        headers: {},
    };
    const faq = [
        {
            keys: [
                "frete gratis",
                "frete grátis",
                "frete",
                "entrega",
                "envio",
                "cep",
            ],
            answer: "A PASSO oferece frete padrão grátis para pedidos a partir de R$ 299 nas regiões elegíveis. Abaixo desse valor, o frete é calculado no checkout conforme CEP, modalidade e disponibilidade. O prazo começa a contar após a confirmação do pagamento. Veja os detalhes em Entrega e frete.",
            link: "/entrega-e-frete.html",
            label: "Ver entrega e frete",
        },
        {
            keys: ["prazo", "demora", "quando chega", "atraso", "entrega atrasada"],
            answer: "O prazo estimado é exibido no checkout de acordo com o endereço informado e começa após a confirmação do pagamento. Feriados, alta demanda e situações excepcionais podem alterar a estimativa. Se houver atraso, fale com a equipe informando o número do pedido.",
            link: "/entrega-e-frete.html",
            label: "Informações de entrega",
        },
        {
            keys: [
                "rastrear",
                "rastreio",
                "acompanhar pedido",
                "onde está meu pedido",
                "localizar pedido",
            ],
            answer: "Você pode acompanhar seu pedido pela página de rastreamento. Assim que ele for despachado, as informações de acompanhamento também são enviadas ao contato cadastrado.",
            link: "/rastreio.html",
            label: "Rastrear pedido",
        },
        {
            keys: [
                "troca",
                "trocar",
                "devolução",
                "devolver",
                "reembolso",
                "defeito",
            ],
            answer: "Você tem 30 dias para solicitar troca ou devolução. O produto deve estar sem sinais de uso, com embalagem e acessórios. Entre em contato informando número do pedido, nome e motivo da solicitação. Para produto com possível defeito, fale conosco antes de enviar.",
            link: "/trocas-e-devolucoes.html",
            label: "Ver política de trocas",
        },
        {
            keys: [
                "tamanho",
                "numeração",
                "numero",
                "medida",
                "calço",
                "calçar",
                "forma",
            ],
            answer: "Consulte o Guia de tamanhos para comparar as medidas em centímetros. Se estiver entre dois tamanhos, considere o maior para uma sensação mais confortável e com espaço para movimento; para ajuste mais firme, o menor pode funcionar melhor.",
            link: "/guia-de-tamanhos.html",
            label: "Abrir guia de tamanhos",
        },
        {
            keys: [
                "pagamento",
                "pagar",
                "pix",
                "cartão",
                "cartao",
                "parcelamento",
                "parcela",
            ],
            answer: "As opções de pagamento disponíveis são apresentadas na etapa de checkout. Confira as condições exibidas antes de concluir seu pedido.",
            link: "/checkout.html",
            label: "Ir para o checkout",
        },
        {
            keys: [
                "contato",
                "atendente",
                "humano",
                "whatsapp",
                "email",
                "e-mail",
                "falar com",
            ],
            answer: "Nossa equipe pode ajudar com dúvidas sobre produtos, pedidos e tamanhos. Acesse a página Fale com a gente para consultar os canais de atendimento.",
            link: "/fale-com-a-gente.html",
            label: "Fale com a gente",
        },
        {
            keys: ["conta", "cadastro", "login", "senha", "minha conta"],
            answer: "Na área Minha conta você pode acessar seu cadastro e consultar as informações disponíveis para sua conta e seus pedidos.",
            link: "/minha-conta.html",
            label: "Acessar minha conta",
        },
        {
            keys: ["produto", "tenis", "tênis", "coleção", "colecao", "modelo"],
            answer: "A PASSO LABS é focada em tênis de caminhada e movimento, com proposta de conforto, amortecimento, leveza e design. Explore a coleção na página inicial para conferir os modelos disponíveis.",
            link: "/#colecao",
            label: "Explorar coleção",
        },
    ];
    const wrapper = document.createElement("div");
    wrapper.className = "passo-float-tools";
    wrapper.innerHTML = `
    <button class="passo-float-btn passo-back-top" type="button" aria-label="Voltar ao topo" title="Voltar ao topo"><i class="fa-solid fa-arrow-up" aria-hidden="true"></i></button>
    <section class="passo-chat-panel" id="passoChatPanel" role="dialog" aria-label="Assistente virtual PASSO" aria-modal="false" aria-hidden="true">
      <header class="passo-chat-head"><div class="passo-chat-avatar"><i class="fa-solid fa-bolt" aria-hidden="true"></i></div><div class="passo-chat-head-copy"><strong>Assistente PASSO</strong><span>Atendimento virtual · PASSO LABS</span></div><button class="passo-chat-close" type="button" aria-label="Fechar atendimento"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button></header>
      <div class="passo-chat-messages" id="passoChatMessages" aria-live="polite"></div>
      <div class="passo-chat-suggestions" id="passoChatSuggestions"><button class="passo-chat-suggestion" type="button">Frete e entrega</button><button class="passo-chat-suggestion" type="button">Trocas e devoluções</button><button class="passo-chat-suggestion" type="button">Guia de tamanhos</button><button class="passo-chat-suggestion" type="button">Rastrear pedido</button></div>
      <form class="passo-chat-form" id="passoChatForm"><input class="passo-chat-input" id="passoChatInput" type="text" maxlength="500" autocomplete="off" placeholder="Digite sua dúvida..." aria-label="Digite sua dúvida" required><button class="passo-chat-send" type="submit" aria-label="Enviar mensagem"><i class="fa-solid fa-paper-plane" aria-hidden="true"></i></button></form>
      <div class="passo-chat-foot">As respostas automáticas podem precisar de confirmação da nossa equipe.</div>
    </section>
    <button class="passo-float-btn passo-chat-launch" type="button" aria-label="Abrir assistente PASSO" aria-controls="passoChatPanel" aria-expanded="false"><i class="fa-regular fa-message" aria-hidden="true"></i></button>`;
    document.body.appendChild(wrapper);
    const panel = wrapper.querySelector("#passoChatPanel");
    const launch = wrapper.querySelector(".passo-chat-launch");
    const close = wrapper.querySelector(".passo-chat-close");
    const backTop = wrapper.querySelector(".passo-back-top");
    const messages = wrapper.querySelector("#passoChatMessages");
    const form = wrapper.querySelector("#passoChatForm");
    const input = wrapper.querySelector("#passoChatInput");
    const suggestions = wrapper.querySelector("#passoChatSuggestions");
    const history = [];
    const normalize = (value) => String(value || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase();
    function addMessage(text, who = "bot", link) {
        const bubble = document.createElement("div");
        bubble.className = `passo-chat-message ${who}`;
        bubble.textContent = text;
        if (link) {
            const anchor = document.createElement("a");
            anchor.href = link.href;
            anchor.textContent = ` ${link.label} →`;
            bubble.appendChild(document.createTextNode("\n"));
            bubble.appendChild(anchor);
        }
        messages.appendChild(bubble);
        messages.scrollTop = messages.scrollHeight;
        history.push({
            role: who === "user" ? "user" : "assistant",
            content: text,
        });
    }
    function findAnswer(question) {
        const q = normalize(question);
        let best = null;
        let score = 0;
        for (const item of faq) {
            const current = item.keys.reduce((sum, key) => sum + (q.includes(normalize(key)) ? normalize(key).length + 2 : 0), 0);
            if (current > score) {
                score = current;
                best = item;
            }
        }
        return best;
    }
    async function reply(question) {
        if (config.endpoint) {
            try {
                const response = await fetch(config.endpoint, {
                    method: config.method || "POST",
                    headers: {
                        "Content-Type": "application/json",
                        ...(config.headers || {}),
                    },
                    body: JSON.stringify({
                        message: question,
                        messages: history,
                        page: location.pathname,
                    }),
                });
                if (!response.ok)
                    throw new Error(`HTTP ${response.status}`);
                const data = await response.json();
                const answer = data.reply || data.answer || data.message;
                if (typeof answer === "string" && answer.trim()) {
                    addMessage(answer.trim());
                    return;
                }
            }
            catch (error) {
                console.error("[PASSO Chatbot] Falha ao consultar a API:", error);
            }
        }
        const item = findAnswer(question);
        if (item)
            addMessage(item.answer, "bot", { href: item.link, label: item.label });
        else
            addMessage("Ainda não encontrei uma resposta específica para essa dúvida. Posso ajudar com frete, prazos, rastreamento, tamanhos, pagamentos, trocas ou acesso à conta. Se preferir, fale com nossa equipe pela página de contato.", "bot", { href: "/fale-com-a-gente.html", label: "Fale com a gente" });
    }
    function openChat() {
        panel.classList.add("is-open");
        panel.setAttribute("aria-hidden", "false");
        launch.setAttribute("aria-expanded", "true");
        if (!messages.childElementCount)
            addMessage("Olá! 👋 Sou o assistente virtual da PASSO LABS. Como posso ajudar você hoje?");
        window.setTimeout(() => input.focus(), 80);
    }
    function closeChat() {
        panel.classList.remove("is-open");
        panel.setAttribute("aria-hidden", "true");
        launch.setAttribute("aria-expanded", "false");
        launch.focus();
    }
    launch.addEventListener("click", () => panel.classList.contains("is-open") ? closeChat() : openChat());
    close.addEventListener("click", closeChat);
    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && panel.classList.contains("is-open"))
            closeChat();
    });
    backTop.addEventListener("click", () => window.scrollTo({
        top: 0,
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
            ? "auto"
            : "smooth",
    }));
    window.addEventListener("scroll", () => backTop.classList.toggle("is-visible", window.scrollY > 420), { passive: true });
    suggestions.addEventListener("click", (event) => {
        const button = event.target.closest("button");
        if (!button)
            return;
        input.value = button.textContent;
        form.requestSubmit();
    });
    form.addEventListener("submit", async (event) => {
        event.preventDefault();
        const question = input.value.trim();
        if (!question)
            return;
        addMessage(question, "user");
        input.value = "";
        input.disabled = true;
        form.querySelector("button").disabled = true;
        await reply(question);
        input.disabled = false;
        form.querySelector("button").disabled = false;
        input.focus();
    });
})();

