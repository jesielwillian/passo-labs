(() => {
    "use strict";
    const $ = (selector) => document.querySelector(selector);
    const translateError = (error, fallback = "Ocorreu um erro inesperado. Tente novamente.") => {
        const raw = String(error?.message || error || "").trim();
        const normalized = raw.toLowerCase();
        const rules = [
            [
                /invalid login credentials|invalid credentials/,
                "E-mail ou senha incorretos.",
            ],
            [
                /email not confirmed|email_not_confirmed/,
                "Seu e-mail ainda não foi confirmado. Confira sua caixa de entrada e a pasta de spam.",
            ],
            [
                /email rate limit exceeded|over_request_rate_limit|too many requests|rate limit/,
                "Muitas tentativas. Aguarde alguns minutos e tente novamente.",
            ],
            [
                /user already registered|already registered|already exists|duplicate key|unique constraint/,
                "Este cadastro já existe.",
            ],
            [
                /password should be at least|password.*too short|weak password/,
                "A senha não atende aos requisitos mínimos de segurança.",
            ],
            [
                /invalid email|email address.*invalid/,
                "Informe um endereço de e-mail válido.",
            ],
            [
                /jwt expired|token has expired|invalid token/,
                "Sua sessão expirou. Entre novamente.",
            ],
            [
                /not authenticated|unauthorized|401/,
                "Sua sessão expirou. Entre novamente.",
            ],
            [
                /permission denied|403|not allowed/,
                "Você não tem permissão para realizar esta ação.",
            ],
            [
                /network request failed|failed to fetch|fetch failed|networkerror|load failed/,
                "Não foi possível conectar ao servidor. Verifique sua internet e tente novamente.",
            ],
            [
                /timeout|timed out|aborted/,
                "A operação demorou mais que o esperado. Tente novamente.",
            ],
            [
                /relation .* does not exist|table .* not found|could not find the table/,
                "O recurso solicitado ainda não está configurado no banco de dados.",
            ],
            [
                /column .* does not exist|could not find the .* column/,
                "Há uma incompatibilidade na estrutura do banco de dados. Verifique as atualizações do projeto.",
            ],
            [
                /row-level security|rls|violates row-level security/,
                "A operação não foi autorizada pelas regras de segurança.",
            ],
            [
                /insufficient.*stock|out of stock|not enough stock/,
                "Não há estoque suficiente para concluir esta operação.",
            ],
            [/^failed to |^error:|internal server error|500/, fallback],
        ];
        for (const [pattern, message] of rules)
            if (pattern.test(normalized))
                return message;
        if (/[a-z]{3,}/i.test(raw) && !/[áàâãéêíóôõúç]/i.test(raw))
            return fallback;
        return raw || fallback;
    };
    const params = new URLSearchParams(location.search);
    const orderId = params.get("order") || sessionStorage.getItem("passo:last-order") || "";
    const money = (value) => Number(value || 0).toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL",
    });
    let timer = null;
    let attempts = 0;
    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
    $("#checkoutYear").textContent = new Date().getFullYear();
    $("#statusOrderId").textContent = orderId
        ? `Pedido ${orderId.slice(0, 8).toUpperCase()}`
        : "";
    const render = (order) => {
        const map = {
            paid: {
                icon: "fa-circle-check",
                title: "Pedido confirmado",
                description: "Pagamento aprovado. Obrigado por escolher a Passo.",
                notice: "Seu pagamento foi confirmado.",
                className: "is-approved",
            },
            approved: {
                icon: "fa-circle-check",
                title: "Pedido confirmado",
                description: "Pagamento aprovado. Obrigado por escolher a Passo.",
                notice: "Seu pagamento foi confirmado pelo Mercado Pago.",
                className: "is-approved",
            },
            pending: {
                icon: "fa-clock",
                title: "Pagamento pendente",
                description: "Seu pedido foi criado e o pagamento ainda está sendo processado.",
                notice: "O status será atualizado assim que o Mercado Pago confirmar o pagamento.",
                className: "is-pending",
            },
            rejected: {
                icon: "fa-circle-xmark",
                title: "Pagamento não aprovado",
                description: "O Mercado Pago não aprovou o pagamento. Você pode voltar à loja e tentar novamente.",
                notice: "Nenhuma confirmação de pagamento foi registrada.",
                className: "is-error",
            },
            cancelled: {
                icon: "fa-circle-xmark",
                title: "Pedido cancelado",
                description: "Este pedido foi cancelado ou expirou. Você pode criar um novo pedido.",
                notice: "Volte à loja para tentar novamente.",
                className: "is-error",
            },
            error: {
                icon: "fa-triangle-exclamation",
                title: "Não foi possível consultar",
                description: "Não conseguimos confirmar o status agora.",
                notice: "Tente consultar novamente em instantes.",
                className: "is-error",
            },
        };
        const state = map[order.status] || map.pending;
        $("#statusIcon").innerHTML = `<i class="fa-solid ${state.icon}"></i>`;
        $("#statusIcon").className = `checkout-status-icon ${state.className}`;
        $("#statusTitle").innerHTML =
            `${state.title}<span style="color:var(--lime)">.</span>`;
        $("#statusDescription").textContent = state.description;
        $("#statusNotice").textContent = state.notice;
        $("#statusTotal").textContent =
            order.total != null ? `Total do pedido: ${money(order.total)}` : "";
        if (["approved", "paid"].includes(order.status)) {
            localStorage.removeItem("passo:cart");
            sessionStorage.removeItem("passo:last-order");
            clearInterval(timer);
            $("#statusNotice").classList.remove("is-visible");
        }
        else if (["rejected", "cancelled"].includes(order.status)) {
            clearInterval(timer);
        }
    };
    let checking = false;
    async function check(manual = false) {
        if (checking) return;
        checking = true;
        const button = $("#checkStatus");
        const originalLabel = "Consultar novamente";
        if (manual) {
            button.disabled = true;
            button.classList.add("is-refreshing");
            button.innerHTML = 'Atualizando... <i class="fa-solid fa-rotate fa-spin"></i>';
            $("#statusNotice").textContent = "Estamos consultando a atualização mais recente do seu pedido...";
            $("#statusNotice").classList.add("is-visible");
        }
        try {
            if (!orderId) {
                render({ status: "error" });
                $("#statusDescription").textContent = "Não encontramos um identificador de pedido nesta página. Consulte a sacola e tente novamente.";
                $("#statusOrderId").textContent = "";
                return;
            }
            const response = await fetch(`/api/order-status/${encodeURIComponent(orderId)}`, {
                headers: { Accept: "application/json" },
                cache: "no-store",
            });
            const order = await response.json();
            if (!response.ok) throw new Error(translateError(order.error || "Falha ao consultar pedido.", "Falha ao consultar pedido."));
            render(order);
            if (manual) {
                $("#statusNotice").textContent = "Pedido atualizado! Você está vendo as informações mais recentes disponíveis.";
                $("#statusNotice").classList.add("is-visible");
            }
            attempts++;
            if (["pending", "creating"].includes(order.status) && attempts < 30 && !timer) {
                timer = setInterval(async () => {
                    if (attempts >= 30) { clearInterval(timer); timer = null; return; }
                    attempts++;
                    await check(false);
                }, 5000);
            }
        } catch {
            render({ status: "error" });
            if (manual) {
                $("#statusNotice").textContent = "Não foi possível atualizar agora. Confira sua conexão e tente novamente.";
                $("#statusNotice").classList.add("is-visible");
            }
        } finally {
            checking = false;
            if (manual) {
                button.disabled = false;
                button.classList.remove("is-refreshing");
                button.innerHTML = `${originalLabel} <i class="fa-solid fa-rotate"></i>`;
            }
        }
    }
    $("#checkStatus").addEventListener("click", () => check(true));
    check(false);
})();

