(() => {
    const cfg = window.PASSO_ADMIN_CONFIG || {};
    const $ = (id) => document.getElementById(id);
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
    const formatPhone = (value) => {
        let digits = String(value || "").replace(/\D/g, "");
        if (digits.length === 13 && digits.startsWith("55")) digits = digits.slice(2);
        if (digits.length === 11) return digits.replace(/^(\d{2})(\d{5})(\d{4})$/, "($1) $2-$3");
        if (digits.length === 10) return digits.replace(/^(\d{2})(\d{4})(\d{4})$/, "($1) $2-$3");
        return value || "—";
    };
    const money = (value) => new Intl.NumberFormat("pt-BR", {
        style: "currency",
        currency: "BRL",
    }).format(Number(value || 0));
    const parsePriceCents = (value) => {
        const digits = String(value ?? "").replace(/\D/g, "");
        if (!digits)
            return 0;
        const cents = Number(digits);
        return Number.isSafeInteger(cents) ? cents : NaN;
    };
    const sanitizePriceInput = (value) => String(value ?? "")
        .replace(/R\$\s?/gi, "")
        .replace(/\s/g, "")
        .replace(/[^0-9,.-]/g, "")
        .replace(/-/g, "");
    const formatPriceCents = (value) => {
        const cents = Number(value);
        if (!Number.isSafeInteger(cents) || cents < 0)
            return "0,00";
        const whole = String(Math.floor(cents / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
        return `${whole},${String(cents % 100).padStart(2, "0")}`;
    };
    const formatPriceInput = (value, finalize = false) => {
        let digits = sanitizePriceInput(value).replace(/\D/g, "");
        if (!digits)
            return finalize ? "0,00" : "";
        digits = digits.replace(/^0+(?=\d)/, "").padStart(3, "0");
        const whole = digits.slice(0, -2).replace(/^0+(?=\d)/, "") || "0";
        const cents = digits.slice(-2);
        const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
        return `${grouped},${cents}`;
    };
    const date = (value) => value
        ? new Intl.DateTimeFormat("pt-BR", {
            dateStyle: "short",
            timeStyle: "short",
        }).format(new Date(value))
        : "—";
    const escapeHtml = (value = "") => String(value).replace(/[&<>"']/g, (c) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
    })[c]);
    const statusLabel = (s) => ({
        pending: "Pendente",
        paid: "Pago",
        processing: "Em preparação",
        shipped: "Enviado",
        delivered: "Entregue",
        cancelled: "Cancelado",
        creating: "Criando",
        approved: "Aprovado",
        aprovedd: "Aprovado",
        aproved: "Aprovado",
        rejected: "Recusado",
    })[s] ||
        s ||
        "—";
    let sb, products = [], orders = [], messages = [], drivers = [], selectedMessageId = null, currentView = "overview", logisticsOrders = [], logisticsEvents = [];
    const loginScreen = $("loginScreen"), app = $("app");
    function showLogin() {
        loginScreen.hidden = false;
        app.hidden = true;
        $("loginForm").hidden = false;
        $("recoveryForm").hidden = true;
    }
    function showRecovery() {
        loginScreen.hidden = false;
        app.hidden = true;
        $("loginForm").hidden = true;
        $("recoveryForm").hidden = false;
    }
    function showApp(user) {
        loginScreen.hidden = true;
        app.hidden = false;
        const metadata = user?.user_metadata || {};
        const email = user?.email || "";
        const name = String(metadata.full_name || metadata.name || "").trim();
        const displayName = name || "Administrador";
        $("adminName").textContent = displayName;
        $("adminEmail").textContent = email;
        $("adminAvatar").textContent = (name || email || "A")
            .charAt(0)
            .toUpperCase();
    }
    function message(id, text) {
        $(id).textContent = text || "";
    }
    function showToast(type, title, detail) {
        const host = $("adminToast");
        if (!host)
            return;
        const toast = document.createElement("div");
        toast.className = `admin-toast${type === "error" ? " is-error" : ""}`;
        const icon = document.createElement("span");
        icon.className = "admin-toast-icon";
        icon.innerHTML =
            type === "error"
                ? '<i class="fa-solid fa-triangle-exclamation"></i>'
                : '<i class="fa-solid fa-check"></i>';
        const copy = document.createElement("div");
        copy.className = "admin-toast-copy";
        const heading = document.createElement("strong");
        heading.textContent = title;
        const description = document.createElement("span");
        description.textContent = detail;
        copy.append(heading, description);
        const close = document.createElement("button");
        close.className = "admin-toast-close";
        close.type = "button";
        close.setAttribute("aria-label", "Fechar notificação");
        close.innerHTML = '<i class="fa-solid fa-xmark"></i>';
        const dismiss = () => {
            if (!toast.isConnected)
                return;
            toast.classList.add("is-leaving");
            window.setTimeout(() => toast.remove(), 220);
        };
        close.addEventListener("click", dismiss);
        toast.append(icon, copy, close);
        host.append(toast);
        while (host.children.length > 3)
            host.firstElementChild.remove();
        window.setTimeout(dismiss, 4600);
    }
    async function initialize() {
        if (!cfg.supabaseUrl ||
            cfg.supabaseUrl.includes("SEU-PROJETO") ||
            !cfg.supabaseAnonKey ||
            cfg.supabaseAnonKey.includes("SUA-CHAVE")) {
            message("loginError", "Configure a URL e a chave pública do Supabase em admin-config.js.");
            return;
        }
        if (!window.supabase) {
            message("loginError", "Biblioteca Supabase não carregou. Verifique sua conexão.");
            return;
        }
        sb = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey, {
            auth: {
                persistSession: true,
                autoRefreshToken: true,
                detectSessionInUrl: true,
            },
        });
        let recoveryEventReceived = false;
        sb.auth.onAuthStateChange((event) => {
            if (event === "PASSWORD_RECOVERY") {
                recoveryEventReceived = true;
                showRecovery();
            }
            else if (event === "SIGNED_OUT") {
                showLogin();
            }
        });
        const recoveryRequested = new URLSearchParams(window.location.search).get("flow") === "recovery";
        const { data: { session }, error, } = await sb.auth.getSession();
        if (error) {
            message("loginError", `Não foi possível validar o link de acesso: ${translateError(error)}`);
            showLogin();
            return;
        }
        if (recoveryEventReceived || (recoveryRequested && session)) {
            showRecovery();
        }
        else if (session) {
            await verifyAdmin(session.user);
        }
        else {
            showLogin();
        }
    }
    async function verifyAdmin(user) {
        const { data, error } = await sb
            .from("admin_users")
            .select("user_id")
            .eq("user_id", user.id)
            .maybeSingle();
        if (error) {
            console.error("Falha ao verificar permissão de administrador:", error);
            showLogin();
            message("loginError", `Não foi possível verificar sua permissão no painel: ${translateError(error)}`);
            return;
        }
        if (!data) {
            await sb.auth.signOut();
            showLogin();
            message("loginError", "Este usuário não está autorizado a acessar o painel administrativo.");
            return;
        }
        showApp(user);
        await loadAll();
    }
    async function loadAll() {
        const refresh = $("refreshBtn");
        if (refresh)
            refresh.disabled = true;
        const [p, o, m] = await Promise.all([
            sb.from("products").select("*").order("id"),
            sb
                .from("orders")
                .select("*")
                .order("created_at", { ascending: false })
                .limit(500),
            sb
                .from("contact_messages")
                .select("*")
                .order("created_at", { ascending: false })
                .limit(300),
        ]);
        if (refresh)
            refresh.disabled = false;
        if (p.error) {
            console.error(p.error);
            $("productsTable").innerHTML =
                `<tr><td colspan="6" class="empty">${escapeHtml(p.error.message)}</td></tr>`;
        }
        else
            products = p.data || [];
        if (o.error) {
            console.warn("Orders table may not yet be populated:", o.error.message);
            orders = [];
        }
        else
            orders = o.data || [];
        if (m.error) {
            console.warn("Mensagens ainda não configuradas:", m.error.message);
            messages = [];
        }
        else
            messages = m.data || [];
        renderProducts();
        renderOrders();
        renderMessages();
        renderOverview();
        await loadDrivers();
        return [p.error, o.error, m.error].filter(Boolean);
    }
    function renderOverview() {
        const paid = orders.filter((o) => ["paid", "approved", "processing", "shipped", "delivered"].includes(o.status));
        $("statProducts").textContent = products.filter((p) => p.active).length;
        $("statOrders").textContent = orders.length;
        $("statPaid").textContent = paid.length;
        $("statRevenue").textContent = money(paid.reduce((sum, o) => sum +
            Number(o.total_cents ?? o.total ?? 0) /
                (o.total_cents != null ? 100 : 1), 0));
        const activeOrders = orders.filter((o) => !o.archived_at && !o.deleted_at);
        if ($("orderCount")) $("orderCount").textContent = activeOrders.length;
        $("countPending").textContent = orders.filter((o) => o.status === "pending" || o.status === "creating").length;
        $("countProcessing").textContent = orders.filter((o) => o.status === "processing").length;
        $("countShipped").textContent = orders.filter((o) => o.status === "shipped").length;
        $("countDelivered").textContent = orders.filter((o) => o.status === "delivered").length;
        $("recentOrders").innerHTML =
            orders
                .filter((o) => !o.archived_at && !o.deleted_at)
                .slice(0, 6)
                .map(orderRow)
                .join("") ||
                `<tr><td colspan="5" class="empty">Ainda não há pedidos na tabela do Supabase.</td></tr>`;
    }
    function orderRow(o) {
        const customer = o.customer && typeof o.customer === "object"
            ? o.customer.name || o.customer.email
            : o.customer_name || o.customer_email || o.customer_json || "Cliente";
        const total = o.total_cents != null
            ? Number(o.total_cents) / 100
            : Number(o.total || 0);
        const id = o.order_number || o.id || "—";
        return `<tr><td><strong>#${escapeHtml(String(id).slice(0, 10))}</strong></td><td>${date(o.created_at)}</td><td>${escapeHtml(customer)}</td><td>${money(total)}</td><td><span class="badge ${escapeHtml(o.status)}">${escapeHtml(statusLabel(o.status))}</span></td></tr>`;
    }
    function renderProducts() {
        const q = $("productSearch")?.value?.trim().toLowerCase() || "";
        const rows = products.filter((p) => `${p.name} ${p.category || ""}`.toLowerCase().includes(q));
        $("productTotal").textContent =
            `${rows.length} ${rows.length === 1 ? "item" : "itens"}`;
        $("productsTable").innerHTML =
            rows
                .map((p) => `<article class="product-card"><div class="product-card-media">${p.image_url || p.image ? `<img src="${escapeHtml(p.image_url || p.image)}" alt="${escapeHtml(p.name)}" loading="lazy" onerror="this.remove()">` : '<span class="product-no-image"><i class="fa-regular fa-image"></i></span>'}<span class="badge ${p.active ? "" : "inactive"}">${p.active ? "Ativo" : "Inativo"}</span></div><div class="product-card-body"><span class="product-category">${escapeHtml(p.category || "Sem categoria")}</span><h4>${escapeHtml(p.name)}</h4><strong class="product-price">${money(p.price_cents != null ? p.price_cents / 100 : p.price || 0)}</strong><div class="product-card-meta"><span><i class="fa-solid fa-box"></i> ${Number(p.stock ?? 0)} em estoque</span><span>${Number(p.stock ?? 0) <= 0 ? "Sem estoque" : "Disponível"}</span></div><div class="product-card-actions"><button class="btn btn-light" data-edit="${escapeHtml(p.id)}"><i class="fa-solid fa-pen"></i> Editar</button><button class="icon-button delete" data-delete="${escapeHtml(p.id)}" title="Excluir" aria-label="Excluir ${escapeHtml(p.name)}"><i class="fa-solid fa-trash"></i></button></div></div></article>`)
                .join("") || '<div class="empty">Nenhum produto encontrado.</div>';
    }
    function renderMessages() {
        const q = $("messageSearch")?.value?.trim().toLowerCase() || "", filter = $("messageFilter")?.value || "all";
        const unread = messages.filter((m) => !m.replied_at).length;
        $("messageCount").textContent = unread;
        const rows = messages.filter((m) => `${m.name} ${m.email} ${m.subject} ${m.message}`
            .toLowerCase()
            .includes(q) &&
            (filter === "all" ||
                (filter === "new" ? !m.replied_at : !!m.replied_at)));
        $("messagesList").innerHTML =
            rows
                .map((m) => `<button class="message-item ${String(m.id) === String(selectedMessageId) ? "selected" : ""}" data-message="${escapeHtml(m.id)}"><span class="message-avatar">${escapeHtml((m.name || "?").trim().charAt(0).toUpperCase())}</span><span class="message-item-copy"><span class="message-item-top"><strong>${escapeHtml(m.name || "Visitante")}</strong><time>${date(m.created_at)}</time></span><span class="message-subject">${escapeHtml(m.subject || "Sem assunto")}</span><span class="message-preview">${escapeHtml(m.message || "")}</span></span>${m.replied_at ? '<i class="fa-solid fa-check-double message-read" title="Respondida"></i>' : '<span class="message-unread" title="Não respondida"></span>'}</button>`)
                .join("") || '<div class="empty">Nenhuma mensagem encontrada.</div>';
        if (selectedMessageId &&
            !messages.some((m) => String(m.id) === String(selectedMessageId))) {
            selectedMessageId = null;
        }
        if (!selectedMessageId)
            $("messageDetail").innerHTML =
                '<div class="message-placeholder"><i class="fa-regular fa-envelope-open"></i><h3>Selecione uma mensagem</h3><p>Abra uma conversa para ler e responder ao cliente.</p></div>';
    }
    function openMessage(id) {
        const m = messages.find((item) => String(item.id) === String(id));
        if (!m)
            return;
        selectedMessageId = m.id;
        $("messageDetail").innerHTML =
            `<div class="message-detail-head"><span class="eyebrow">MENSAGEM RECEBIDA</span><h3>${escapeHtml(m.subject || "Contato pelo site")}</h3><div class="message-sender"><span class="message-avatar">${escapeHtml((m.name || "?").trim().charAt(0).toUpperCase())}</span><div><strong>${escapeHtml(m.name || "Visitante")}</strong><a href="mailto:${escapeHtml(m.email)}">${escapeHtml(m.email)}</a></div><time>${date(m.created_at)}</time></div></div><div class="message-content">${escapeHtml(m.message || "").replace(/\n/g, "<br>")}</div><div class="message-detail-actions"><a class="btn btn-dark" href="mailto:${encodeURIComponent(m.email)}?subject=${encodeURIComponent("Re: " + (m.subject || "Contato pelo site"))}"><i class="fa-regular fa-paper-plane"></i> Responder por e-mail</a><button class="btn btn-light" data-mark-replied="${escapeHtml(m.id)}"><i class="fa-solid fa-check"></i> ${m.replied_at ? "Marcar como não respondida" : "Marcar como respondida"}</button><button type="button" class="btn btn-delete-message" data-delete-message="${escapeHtml(m.id)}"><i class="fa-solid fa-trash-can"></i> Excluir mensagem</button></div>`;
        renderMessages();
    }
    async function deleteMessage(id) {
        const item = messages.find((m) => String(m.id) === String(id));
        if (!item)
            return;
        if (!window.confirm(`Excluir a mensagem de ${item.name || "Visitante"}? Esta ação não pode ser desfeita.`))
            return;
        const { data: deleted, error } = await sb
            .from("contact_messages")
            .delete()
            .eq("id", id)
            .select("id")
            .maybeSingle();
        if (error) {
            showToast("error", "Não foi possível excluir a mensagem", translateError(error));
            return;
        }
        if (!deleted) {
            showToast("error", "Mensagem não excluída", "O Supabase não confirmou a exclusão. Execute a atualização de permissões contact-messages-delete.sql no SQL Editor.");
            return;
        }
        messages = messages.filter((m) => String(m.id) !== String(id));
        selectedMessageId = null;
        renderMessages();
        showToast("success", "Mensagem excluída", "A mensagem foi removida da caixa de entrada.");
    }
    async function toggleReplied(id) {
        const item = messages.find((m) => String(m.id) === String(id));
        if (!item)
            return;
        const replied_at = item.replied_at ? null : new Date().toISOString();
        const { error } = await sb
            .from("contact_messages")
            .update({ replied_at })
            .eq("id", id);
        if (error) {
            showToast("error", "Não foi possível atualizar", translateError(error));
            return;
        }
        item.replied_at = replied_at;
        renderMessages();
        openMessage(id);
    }
    function renderOrders() {
        const q = $("orderSearch")?.value?.trim().toLowerCase() || "", filter = $("orderFilter")?.value || "all";
        const rows = orders.filter((o) => {
            const customer = typeof o.customer === "object"
                ? o.customer.name || o.customer.email || ""
                : o.customer_name || o.customer_email || "";
            const matches = `${o.id} ${o.order_number || ""} ${o.tracking_code || ""} ${customer}`
                .toLowerCase()
                .includes(q);
            return (matches &&
                (filter === "all"
                    ? !o.archived_at && !o.deleted_at
                    : filter === "archived"
                        ? !!o.archived_at && !o.deleted_at
                        : filter === "deleted"
                            ? !!o.deleted_at
                            : !o.archived_at && !o.deleted_at && o.status === filter));
        });
        $("ordersTable").innerHTML =
            rows
                .map((o) => {
                const customer = typeof o.customer === "object"
                    ? o.customer.name || o.customer.email || "Cliente"
                    : o.customer_name || o.customer_email || "Cliente";
                const amount = o.total_cents != null
                    ? Number(o.total_cents) / 100
                    : Number(o.total || 0);
                const driverOptions = `<option value="">Sem entregador</option>` +
                    drivers
                        .filter((d) => d.active)
                        .map((d) => `<option value="${escapeHtml(d.user_id)}" ${o.assigned_driver_id === d.user_id ? "selected" : ""}>${escapeHtml(d.display_name)}</option>`)
                        .join("");
                const code = o.tracking_code ||
                    String(o.id).replace(/-/g, "").slice(0, 8).toUpperCase();
                return `<tr class="order-main-row"><td><strong>#${escapeHtml(String(o.order_number || code).slice(0, 12))}</strong><small class="order-code-hint">Rastreio: ${escapeHtml(code)}</small></td><td>${date(o.created_at)}</td><td>${escapeHtml(customer)}</td><td>${money(amount)}</td><td><span class="badge ${escapeHtml(o.status)}">${escapeHtml(statusLabel(o.status))}</span></td><td><select class="status-select" data-status="${escapeHtml(o.id)}"><option value="pending" ${o.status === "pending" ? "selected" : ""}>Pendente</option><option value="paid" ${["paid", "approved"].includes(o.status) ? "selected" : ""}>Pago</option><option value="processing" ${o.status === "processing" ? "selected" : ""}>Em preparação</option><option value="shipped" ${o.status === "shipped" ? "selected" : ""}>Saiu para entrega</option><option value="delivered" ${o.status === "delivered" ? "selected" : ""}>Entregue</option><option value="cancelled" ${o.status === "cancelled" ? "selected" : ""}>Cancelado</option></select></td><td><button type="button" class="order-delivery-toggle" data-delivery-toggle="${escapeHtml(o.id)}" aria-expanded="false"><i class="fa-solid fa-truck-fast"></i> Gerenciar entrega <i class="fa-solid fa-chevron-down toggle-chevron"></i></button></td><td class="order-actions">${!o.archived_at && !o.deleted_at ? `<button type="button" class="admin-action-btn is-neutral" data-archive-order="${escapeHtml(o.id)}"><i class="fa-solid fa-box-archive"></i> Arquivar</button>` : ""}${!o.deleted_at ? `<button type="button" class="admin-action-btn is-danger" data-delete-order="${escapeHtml(o.id)}"><i class="fa-solid fa-trash-can"></i> Excluir</button>` : '<span class="badge inactive">Ocultado</span>'}</td></tr><tr class="order-delivery-details" data-delivery-details="${escapeHtml(o.id)}" hidden><td colspan="8"><div class="order-delivery-panel"><div class="delivery-panel-heading"><span class="eyebrow">LOGÍSTICA DO PEDIDO</span><strong>Responsável e acompanhamento</strong></div><div class="delivery-panel-controls"><label>Entregador responsável<select class="driver-select" data-driver-order="${escapeHtml(o.id)}">${driverOptions}</select></label>${o.status === "shipped" ? `<div class="delivery-gps-card ${o.tracking_sharing_active ? "is-live" : ""}"><span class="delivery-gps-icon"><i class="fa-solid ${o.tracking_sharing_active ? "fa-location-crosshairs" : "fa-satellite-dish"}"></i></span><span class="delivery-gps-copy"><strong>${o.tracking_sharing_active ? "GPS compartilhado" : "Aguardando GPS do entregador"}</strong><small>${o.tracking_sharing_active ? "Localização recebida do dispositivo." : "O entregador precisa iniciar o compartilhamento no portal."}</small></span></div>` : `<p class="delivery-not-shipped">O acompanhamento por GPS ficará disponível quando o pedido sair para entrega.</p>`}<a class="express-preview-link" href="/rastreio.html?codigo=${encodeURIComponent(code)}" target="_blank" rel="noopener"><i class="fa-solid fa-route"></i> Abrir página de rastreio</a></div></div></td></tr>`;
            })
                .join("") ||
                `<tr><td colspan="8" class="empty">Nenhum pedido encontrado. Os pedidos aparecerão aqui quando a loja receber compras.</td></tr>`;
    }
    async function adminApi(path, options = {}) {
        const request = async (accessToken) => {
            const response = await fetch(path, {
                ...options,
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${accessToken || ""}`,
                    ...(options.headers || {}),
                },
                cache: "no-store",
            });
            const payload = await response.json().catch(() => ({}));
            return { response, payload };
        };
        let { data: { session } = {} } = await sb.auth.getSession();
        let result = await request(session?.access_token || "");
        if (result.response.status === 401) {
            const refreshed = await sb.auth.refreshSession();
            session = refreshed?.data?.session || null;
            if (session?.access_token) {
                result = await request(session.access_token);
            }
        }
        if (!result.response.ok)
            throw new Error(result.payload.error || "Não foi possível concluir a operação.");
        return result.payload;
    }
    async function loadDrivers() {
        try {
            const result = await adminApi("/api/admin/drivers");
            drivers = result.drivers || [];
        }
        catch (error) {
            drivers = [];
            console.warn("Equipe de entregadores:", translateError(error));
        }
        renderOrders();
        renderDrivers();
    }
    function renderDrivers() {
        const table = $("driversTable");
        if (!table)
            return;
        table.innerHTML =
            drivers
                .map((d) => `<tr><td><strong>${escapeHtml(d.display_name)}</strong></td><td>${escapeHtml(d.email)}</td><td>${escapeHtml(formatPhone(d.phone))}</td><td><span class="badge ${d.active ? "approved" : "inactive"}">${d.active ? "Ativo" : "Inativo"}</span></td><td><div class="driver-row-actions"><button type="button" class="admin-action-btn ${d.active ? "is-warning" : "is-success"}" data-toggle-driver="${escapeHtml(d.user_id)}" data-active="${d.active ? "false" : "true"}"><i class="fa-solid ${d.active ? "fa-user-slash" : "fa-user-check"}"></i>${d.active ? "Desativar" : "Ativar acesso"}</button><button type="button" class="admin-action-btn is-danger" data-delete-driver="${escapeHtml(d.user_id)}" data-driver-name="${escapeHtml(d.display_name)}" aria-label="Excluir ${escapeHtml(d.display_name)}"><i class="fa-solid fa-trash-can"></i> Excluir</button></div></td></tr>`)
                .join("") ||
                '<tr><td colspan="5" class="empty">Nenhum entregador cadastrado. Crie o primeiro acesso acima.</td></tr>';
    }
    async function createDriver(event) {
        event.preventDefault();
        const button = $("createDriverButton"), msg = $("driverFormMessage");
        msg.textContent = "";
        msg.classList.remove("is-success", "is-error");
        button.disabled = true;
        try {
            await adminApi("/api/admin/drivers", {
                method: "POST",
                body: JSON.stringify({
                    displayName: $("driverNameInput").value.trim(),
                    email: $("driverEmailInput").value.trim(),
                    phone: $("driverPhoneInput").value,
                    password: $("driverPasswordInput").value,
                }),
            });
            $("driverCreateForm").reset();
            msg.classList.remove("is-error");
            msg.classList.add("is-success");
            msg.innerHTML =
                '<span class="message-icon"><i class="fa-solid fa-check"></i></span><span>Acesso criado com sucesso. O entregador já pode entrar no portal em /entregador/. Envie a ele o e-mail e a senha inicial.</span>';
            showToast("success", "Entregador cadastrado", "Acesso individual criado e equipe atualizada.");
            await loadDrivers();
        }
        catch (error) {
            msg.classList.add("is-error");
            msg.textContent = translateError(error);
            showToast("error", "Não foi possível cadastrar", translateError(error));
        }
        finally {
            button.disabled = false;
        }
    }
    async function toggleDriver(userId, active) {
        try {
            await adminApi(`/api/admin/drivers/${encodeURIComponent(userId)}`, {
                method: "PATCH",
                body: JSON.stringify({ active }),
            });
            await loadDrivers();
            showToast("success", "Cadastro atualizado", active
                ? "Acesso do entregador ativado."
                : "Acesso do entregador desativado.");
        }
        catch (error) {
            showToast("error", "Falha ao atualizar entregador", translateError(error));
        }
    }
    async function deleteDriver(userId, name) {
        const confirmed = window.confirm(`Excluir definitivamente o entregador ${name}?\n\nO acesso ao portal será removido e pedidos vinculados ficarão sem entregador. Esta ação não pode ser desfeita.`);
        if (!confirmed)
            return;
        try {
            await adminApi(`/api/admin/drivers/${encodeURIComponent(userId)}`, {
                method: "DELETE",
            });
            await loadDrivers();
            showToast("success", "Entregador excluído", `${name} não possui mais acesso ao portal.`);
        }
        catch (error) {
            showToast("error", "Falha ao excluir entregador", translateError(error));
        }
    }
    let selectedProductImage = null;
    let imagePreviewObjectUrl = null;
    function setImagePreview(url = "") {
        const preview = $("imagePreview");
        preview.innerHTML = url
            ? `<img src="${escapeHtml(url)}" alt="Prévia da imagem do produto">`
            : '<i class="fa-regular fa-image"></i>';
        $("imagePickerTitle").textContent = url
            ? "Imagem selecionada"
            : "Escolher imagem";
        $("imagePickerHint").textContent = url
            ? "Você pode selecionar outra imagem."
            : "PNG, JPG, WEBP ou AVIF · até 5 MB";
        $("removeProductImage").hidden = !url;
    }
    function openProduct(p = null) {
        $("productError").textContent = "";
        $("dialogTitle").textContent = p ? "Editar produto" : "Novo produto";
        selectedProductImage = null;
        if (imagePreviewObjectUrl) {
            URL.revokeObjectURL(imagePreviewObjectUrl);
            imagePreviewObjectUrl = null;
        }
        $("pImageFile").value = "";
        $("productId").value = p?.id || "";
        $("pName").value = p?.name || "";
        $("pCategory").value = p?.category || "";
        $("pPrice").value = p
            ? formatPriceCents(Math.max(5, p.price_cents != null
                ? Number(p.price_cents)
                : Math.round(Number(p.price || 0) * 100)))
            : "0,05";
        $("pStock").value = p?.stock ?? 0;
        $("pImage").value = p?.image_url || p?.image || "";
        setImagePreview($("pImage").value);
        $("pActive").checked = p?.active ?? true;
        $("productDialog").showModal();
    }
    async function uploadProductImage() {
        const file = selectedProductImage;
        if (!file)
            return $("pImage").value.trim() || null;
        const extension = (file.name.split(".").pop() || "jpg")
            .toLowerCase()
            .replace(/[^a-z0-9]/g, "") || "jpg";
        const path = `products/${crypto.randomUUID()}.${extension}`;
        const { error } = await sb.storage
            .from("products-images")
            .upload(path, file, {
            cacheControl: "31536000",
            contentType: file.type,
            upsert: false,
        });
        if (error)
            throw new Error(`Falha ao enviar imagem: ${translateError(error)}. Confira se o bucket products-images foi criado no Supabase.`);
        const { data } = sb.storage.from("products-images").getPublicUrl(path);
        return data.publicUrl;
    }
    async function saveProduct() {
        const id = $("productId").value;
        const payload = {
            name: $("pName").value.trim(),
            category: $("pCategory").value.trim(),
            price_cents: Math.max(5, parsePriceCents($("pPrice").value)),
            stock: Number($("pStock").value),
            image_url: $("pImage").value.trim() || null,
            active: $("pActive").checked,
            updated_at: new Date().toISOString(),
        };
        if (!payload.name ||
            !payload.category ||
            !Number.isSafeInteger(payload.price_cents) ||
            payload.price_cents < 0 ||
            !Number.isSafeInteger(payload.stock) ||
            payload.stock < 0) {
            message("productError", "Confira os campos e informe preço e estoque válidos.");
            showToast("error", "Confira os dados do produto", "Preencha os campos obrigatórios com valores válidos.");
            return;
        }
        const saveButton = $("saveProduct");
        const originalLabel = saveButton.innerHTML;
        saveButton.disabled = true;
        saveButton.innerHTML =
            '<i class="fa-solid fa-spinner fa-spin"></i> Salvando...';
        message("productError", "");
        try {
            payload.image_url = await uploadProductImage();
            const result = id
                ? await sb.from("products").update(payload).eq("id", id)
                : await sb.from("products").insert(payload);
            if (result.error)
                throw result.error;
            $("productDialog").close();
            await loadAll();
            showToast("success", id ? "Produto atualizado!" : "Produto cadastrado!", `${payload.name} foi salvo com sucesso no catálogo.`);
        }
        catch (error) {
            console.error("Erro ao salvar produto:", error);
            const detail = translateError(error, "Ocorreu um erro inesperado ao salvar o produto.");
            message("productError", detail);
            showToast("error", "Não foi possível salvar", detail);
        }
        finally {
            saveButton.disabled = false;
            saveButton.innerHTML = originalLabel;
        }
    }
    async function deleteProduct(id) {
        if (!confirm("Excluir este produto?"))
            return;
        const { error } = await sb.from("products").delete().eq("id", id);
        if (error)
            alert(translateError(error));
        else
            await loadAll();
    }
    async function updateOrder(id, status) {
        const order = orders.find((item) => String(item.id) === String(id));
        if (status === "shipped" && !order?.assigned_driver_id) {
            showToast("error", "Escolha um entregador primeiro", "Atribua um entregador ao pedido antes de marcar como enviado.");
            await loadAll();
            return;
        }
        if (status === "shipped" &&
            ["pending", "creating", "error", "cancelled", "rejected"].includes(order?.status)) {
            showToast("error", "Pedido ainda não liberado", "Confirme o pagamento e deixe o pedido em preparação antes de enviá-lo.");
            await loadAll();
            return;
        }
        const now = new Date().toISOString();
        const payload = { status, updated_at: now };
        if (status === "shipped") {
            payload.shipped_at = order?.shipped_at || now;
            payload.tracking_code =
                order?.tracking_code ||
                    String(order.id).replace(/-/g, "").slice(0, 8).toUpperCase();
            payload.tracking_sharing_active = false;
            payload.tracking_simulation_enabled = false;
            payload.tracking_lat = null;
            payload.tracking_lng = null;
            payload.tracking_location = null;
            payload.tracking_updated_at = null;
            payload.tracking_accuracy = null;
            payload.tracking_heading = null;
            payload.tracking_speed = null;
        }
        if (status === "delivered") {
            payload.delivered_at = now;
            payload.tracking_sharing_active = false;
        }
        if (["cancelled", "rejected"].includes(status)) {
            payload.tracking_sharing_active = false;
            payload.tracking_simulation_enabled = false;
            payload.tracking_lat = null;
            payload.tracking_lng = null;
            payload.tracking_location = null;
            payload.tracking_updated_at = null;
            payload.tracking_accuracy = null;
            payload.tracking_heading = null;
            payload.tracking_speed = null;
        }
        const { error } = await sb.from("orders").update(payload).eq("id", id);
        if (error) {
            showToast("error", "Não foi possível atualizar o pedido", translateError(error));
            await loadAll();
        }
        else {
            if (order && order.status !== status && ["paid", "approved", "processing", "shipped", "delivered"].includes(status)) {
                const descriptions = { paid: "Pagamento aprovado.", approved: "Pagamento aprovado.", processing: "Pedido em preparação.", shipped: "Pedido saiu para entrega.", delivered: "Pedido entregue." };
                const { error: eventError } = await sb.from("passo_delivery_events").insert({
                    order_id: id, event: status === "paid" ? "approved" : status,
                    status, description: descriptions[status], source: "admin",
                    occurred_at: now,
                });
                if (eventError) console.warn("Não foi possível registrar evento de rastreio:", eventError.message);
            }
            showToast("success", "Status atualizado", status === "shipped"
                ? "Pedido enviado. O entregador já pode ativar o GPS no portal."
                : `Pedido atualizado para ${statusLabel(status)}.`);
            await loadAll();
        }
    }
    async function assignDriver(orderId, driverId) {
        const { error } = await sb
            .from("orders")
            .update({
            assigned_driver_id: driverId || null,
            tracking_sharing_active: false,
            tracking_lat: null,
            tracking_lng: null,
            tracking_location: null,
            tracking_updated_at: null,
            tracking_accuracy: null,
            tracking_heading: null,
            tracking_speed: null,
            updated_at: new Date().toISOString(),
        })
            .eq("id", orderId);
        if (error) {
            showToast("error", "Não foi possível atribuir o entregador", translateError(error));
            await loadAll();
            return;
        }
        showToast("success", "Entregador atribuído", driverId
            ? "O pedido foi vinculado ao entregador selecionado."
            : "A atribuição do entregador foi removida.");
        await loadAll();
    }
    async function toggleExpressTracking(id) {
        const order = orders.find((item) => String(item.id) === String(id));
        if (!order)
            return;
        const active = Boolean(order.tracking_simulation_enabled);
        if (!active &&
            ["pending", "creating", "error", "cancelled", "rejected"].includes(order.status)) {
            showToast("error", "Entrega não iniciada", "Confirme o pagamento do pedido antes de ativar a PASSO EXPRESS.");
            return;
        }
        const now = new Date().toISOString();
        const payload = active
            ? {
                tracking_simulation_enabled: false,
                tracking_simulation_started_at: null,
                updated_at: now,
            }
            : {
                tracking_simulation_enabled: true,
                tracking_simulation_started_at: now,
                status: "shipped",
                shipped_at: order.shipped_at || now,
                tracking_code: order.tracking_code ||
                    String(order.id).replace(/-/g, "").slice(0, 8).toUpperCase(),
                updated_at: now,
            };
        const { error } = await sb.from("orders").update(payload).eq("id", id);
        if (error) {
            showToast("error", "Não foi possível atualizar a PASSO EXPRESS", `${translateError(error)}. Execute supabase/passo-express-tracking.sql no Supabase e tente novamente.`);
            return;
        }
        showToast("success", active ? "PASSO EXPRESS pausada" : "PASSO EXPRESS ativada", active
            ? "O marcador deixou de se movimentar para este pedido."
            : "O cliente já pode acompanhar a rota demonstrativa usando o código do pedido.");
        await loadAll();
    }
    async function archiveOrder(id) {
        if (!confirm("Arquivar este pedido? Ele sairá da lista ativa, mas continuará salvo no banco."))
            return;
        const { error } = await sb
            .from("orders")
            .update({
            archived_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
        })
            .eq("id", id);
        if (error) {
            showToast("error", "Não foi possível arquivar", translateError(error));
            return;
        }
        showToast("success", "Pedido arquivado", "O registro foi preservado.");
        await loadAll();
    }
    async function softDeleteOrder(id) {
        if (!confirm("Excluir este pedido da lista? O registro será ocultado, não apagado do banco, para preservar o histórico financeiro."))
            return;
        const { error } = await sb
            .from("orders")
            .update({
            deleted_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
        })
            .eq("id", id);
        if (error) {
            showToast("error", "Não foi possível excluir", translateError(error));
            return;
        }
        showToast("success", "Pedido ocultado", "O registro financeiro foi preservado.");
        await loadAll();
    }
    const desktopAdminQuery = window.matchMedia("(min-width: 1101px) and (hover: hover) and (pointer: fine)");
    const isDesktopAdminLayout = () => desktopAdminQuery.matches;
    function syncAdminSidebarMode() {
        const sidebar = $("adminSidebar");
        const toggle = $("sidebarToggle");
        const app = $("app");
        if (!sidebar || !toggle || !app)
            return;
        if (isDesktopAdminLayout()) {
            app.classList.remove("sidebar-open");
            document.body.classList.remove("admin-menu-open");
            sidebar.removeAttribute("inert");
            sidebar.setAttribute("aria-hidden", "false");
            toggle.setAttribute("aria-expanded", "false");
            toggle.setAttribute("aria-label", "Abrir menu");
            toggle.innerHTML = '<i class="fa-solid fa-bars" aria-hidden="true"></i>';
            return;
        }
        const isOpen = app.classList.contains("sidebar-open");
        sidebar.toggleAttribute("inert", !isOpen);
        sidebar.setAttribute("aria-hidden", String(!isOpen));
        toggle.setAttribute("aria-expanded", String(isOpen));
        toggle.setAttribute("aria-label", isOpen ? "Fechar menu" : "Abrir menu");
        toggle.innerHTML = isOpen
            ? '<i class="fa-solid fa-xmark" aria-hidden="true"></i>'
            : '<i class="fa-solid fa-bars" aria-hidden="true"></i>';
    }
    function openAdminSidebar() {
        const app = $("app");
        const sidebar = $("adminSidebar");
        const toggle = $("sidebarToggle");
        if (!app || !sidebar || !toggle || isDesktopAdminLayout()) {
            syncAdminSidebarMode();
            return;
        }
        app.classList.add("sidebar-open");
        document.body.classList.add("admin-menu-open");
        syncAdminSidebarMode();
        $("sidebarClose")?.focus();
    }
    function closeAdminSidebar({ restoreFocus = true } = {}) {
        const app = $("app");
        const sidebar = $("adminSidebar");
        const toggle = $("sidebarToggle");
        if (!app || !sidebar || !toggle)
            return;
        if (isDesktopAdminLayout()) {
            syncAdminSidebarMode();
            return;
        }
        const wasOpen = app.classList.contains("sidebar-open");
        app.classList.remove("sidebar-open");
        document.body.classList.remove("admin-menu-open");
        syncAdminSidebarMode();
        if (restoreFocus && wasOpen)
            toggle.focus();
    }
    $("sidebarToggle")?.addEventListener("click", () => {
        if ($("app")?.classList.contains("sidebar-open")) {
            closeAdminSidebar();
        }
        else {
            openAdminSidebar();
        }
    });
    $("sidebarClose")?.addEventListener("click", () => closeAdminSidebar());
    $("sidebarBackdrop")?.addEventListener("click", () => closeAdminSidebar());
    desktopAdminQuery.addEventListener?.("change", () => {
        const shouldRestoreFocus = !isDesktopAdminLayout();
        closeAdminSidebar({ restoreFocus: shouldRestoreFocus });
        syncAdminSidebarMode();
    });
    window.addEventListener("orientationchange", syncAdminSidebarMode);
    syncAdminSidebarMode();
    document.addEventListener("keydown", (event) => {
        const appIsOpen = $("app")?.classList.contains("sidebar-open");
        if (!appIsOpen)
            return;
        if (event.key === "Escape") {
            event.preventDefault();
            closeAdminSidebar();
            return;
        }
        if (event.key === "Tab") {
            const sidebar = $("adminSidebar");
            const focusable = sidebar?.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])');
            if (!focusable?.length)
                return;
            const first = focusable[0];
            const last = focusable[focusable.length - 1];
            if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last.focus();
            }
            else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first.focus();
            }
        }
    });
    const logisticsStatusLabels = {
        pending: "Aguardando postagem",
        label_created: "Etiqueta criada",
        posted: "Postado",
        in_transit: "Em trânsito",
        out_for_delivery: "Saiu para entrega",
        delivered: "Entregue",
        exception: "Ocorrência",
        returned: "Devolvido",
    };
    async function loadLogistics() {
        const table = $("logisticsTable");
        if (table)
            table.innerHTML =
                '<tr><td colspan="6" class="empty">Sincronizando envios…</td></tr>';
        try {
            const result = await adminApi("/api/admin/logistics");
            logisticsOrders = result.orders || [];
            logisticsEvents = result.events || [];
            renderLogistics();
            return true;
        }
        catch (error) {
            if (table)
                table.innerHTML = `<tr><td colspan="6" class="empty">${escapeHtml(translateError(error))}</td></tr>`;
            return false;
        }
    }
    function renderLogistics() {
        const table = $("logisticsTable");
        if (!table)
            return;
        const count = (status) => logisticsOrders.filter((o) => o.shipping_status === status).length;
        $("deliveryTotal").textContent = logisticsOrders.length;
        $("deliveryPending").textContent = logisticsOrders.filter((o) => !o.shipping_status ||
            ["pending", "label_created"].includes(o.shipping_status)).length;
        $("deliveryTransit").textContent = logisticsOrders.filter((o) => ["posted", "in_transit", "out_for_delivery"].includes(o.shipping_status)).length;
        $("deliveryDone").textContent = count("delivered");
        table.innerHTML =
            logisticsOrders
                .map((o) => {
                const customer = typeof o.customer === "object"
                    ? o.customer?.name || o.customer?.email || "Cliente"
                    : o.customer_name || o.customer_email || "Cliente";
                const events = logisticsEvents.filter((e) => e.order_id === o.id);
                const code = String(o.id || "")
                    .replace(/-/g, "")
                    .slice(0, 8)
                    .toUpperCase();
                return `
          <article class="logistics-order-card" data-logistics-row="${escapeHtml(o.id)}">

            <header class="logistics-order-header">
              <div class="logistics-order-identity">
                <span class="logistics-order-label">PEDIDO</span>
                <strong>#${escapeHtml(String(o.order_number || code))}</strong>
                <span class="logistics-order-customer">
                  ${escapeHtml(customer)}
                </span>
                <small>${date(o.created_at)}</small>
              </div>

              <a
                class="delivery-track-link"
                href="/rastreio.html?codigo=${encodeURIComponent(o.tracking_code || code)}"
                target="_blank"
                rel="noopener"
                aria-label="Ver rastreio do cliente"
                title="Ver rastreio do cliente"
              >
                <i class="fa-solid fa-location-dot" aria-hidden="true"></i>
                Ver rastreio
              </a>
            </header>

            <div class="logistics-order-body">

              <div class="logistics-field">
                <label>Modalidade</label>
                <select data-logistics-provider>
                  <option value="own" ${o.shipping_provider === "own" ? "selected" : ""}>
                    PASSO / próprio
                  </option>
                  <option value="manual" ${o.shipping_provider === "manual" ? "selected" : ""}>
                    Transportadora manual
                  </option>
                  <option value="correios" ${o.shipping_provider === "correios" ? "selected" : ""}>
                    Correios (bloqueado)
                  </option>
                </select>
              </div>

              <div class="logistics-field">
                <label>Serviço</label>
                <input
                  data-logistics-service
                  maxlength="40"
                  placeholder="Ex.: PAC / SEDEX"
                  value="${escapeHtml(o.shipping_service || "")}"
                >
              </div>

              <div class="logistics-field">
                <label>Código de rastreio</label>
                <input
                  data-logistics-code
                  maxlength="80"
                  placeholder="Informe o código de rastreio"
                  value="${escapeHtml(o.carrier_tracking_code || "")}"
                >
              </div>

              <div class="logistics-field">
                <label>Link público</label>
                <input
                  data-logistics-track-url
                  maxlength="500"
                  placeholder="https://..."
                  value="${escapeHtml(o.tracking_url || "")}"
                >
              </div>

              <div class="logistics-field">
                <label>Link da etiqueta</label>
                <input
                  data-logistics-label-url
                  maxlength="500"
                  placeholder="https://... (opcional)"
                  value="${escapeHtml(o.shipping_label_url || "")}"
                >
              </div>

              <div class="logistics-field">
                <label>Status logístico</label>
                <select data-logistics-status>
                  <option value="">Não definido</option>
                  ${Object.entries(logisticsStatusLabels)
                    .map(([v, l]) => `<option value="${v}" ${o.shipping_status === v ? "selected" : ""}>${l}</option>`)
                    .join("")}
                </select>
              </div>

            </div>

            <div class="logistics-event-area">

              <div class="logistics-event-title">
                <div>
                  <span>HISTÓRICO</span>
                  <strong>Registrar atualização</strong>
                </div>

                <small>
                  ${events.length
                    ? `${events.length} evento(s)`
                    : "Sem eventos registrados"}
                </small>
              </div>

              <div class="logistics-event-grid">

                <div class="logistics-field">
                  <label>Descrição do evento</label>
                  <input
                    data-logistics-description
                    maxlength="240"
                    placeholder="Ex.: Pedido enviado para a transportadora"
                  >
                </div>

                <div class="logistics-field">
                  <label>Local</label>
                  <input
                    data-logistics-location
                    maxlength="160"
                    placeholder="Ex.: Assis - SP"
                  >
                </div>

              </div>

              ${events.length
                    ? `<div class="logistics-last-event">
                      <i class="fa-solid fa-clock-rotate-left"></i>
                      <span>Último evento:</span>
                      <strong>${escapeHtml(events[0].description)}</strong>
                    </div>`
                    : ""}

              <div class="logistics-order-actions">
                <button
                  class="admin-action-btn is-success"
                  type="button"
                  data-save-logistics="${escapeHtml(o.id)}"
                >
                  <i class="fa-solid fa-floppy-disk"></i>
                  Salvar atualização
                </button>
              </div>

            </div>

          </article>
        `;
            })
                .join("") ||
                `<div class="logistics-empty-state">
      <i class="fa-solid fa-box-open"></i>
      <strong>Nenhum pedido encontrado.</strong>
      <span>Os pedidos disponíveis para expedição aparecerão aqui.</span>
    </div>`;
    }
    async function saveLogistics(orderId) {
        const row = document.querySelector(`[data-logistics-row="${CSS.escape(orderId)}"]`);
        if (!row)
            return;
        const button = row.querySelector("[data-save-logistics]");
        button.disabled = true;
        try {
            await adminApi(`/api/admin/logistics/${encodeURIComponent(orderId)}`, {
                method: "PATCH",
                body: JSON.stringify({
                    shipping_provider: row.querySelector("[data-logistics-provider]")
                        .value,
                    shipping_service: row.querySelector("[data-logistics-service]").value,
                    carrier_tracking_code: row.querySelector("[data-logistics-code]")
                        .value,
                    tracking_url: row.querySelector("[data-logistics-track-url]").value,
                    shipping_label_url: row.querySelector("[data-logistics-label-url]")
                        .value,
                    shipping_status: row.querySelector("[data-logistics-status]").value,
                    description: row.querySelector("[data-logistics-description]").value,
                    location: row.querySelector("[data-logistics-location]").value,
                }),
            });
            showToast("success", "Entrega atualizada", "O histórico logístico foi salvo.");
            await loadLogistics();
        }
        catch (error) {
            showToast("error", "Não foi possível salvar", translateError(error));
        }
        finally {
            button.disabled = false;
        }
    }
    function setView(view) {
        closeAdminSidebar();
        currentView = view;
        document
            .querySelectorAll(".nav-item")
            .forEach((b) => b.classList.toggle("active", b.dataset.view === view));
        document
            .querySelectorAll(".view")
            .forEach((v) => v.classList.toggle("active", v.id === `${view}View`));
        const names = {
            overview: "Visão geral",
            products: "Produtos",
            messages: "Mensagens",
            orders: "Pedidos",
            drivers: "Entregadores",
            logistics: "PASSO DELIVERY",
        };
        $("pageTitle").textContent = names[view];
        if (view === "logistics")
            loadLogistics();
    }
    $("driverCreateForm")?.addEventListener("submit", createDriver);
    $("refreshLogistics")?.addEventListener("click", async (event) => {
        const button = event.currentTarget;
        const original = button.innerHTML;
        button.disabled = true;
        button.innerHTML =
            '<i class="fa-solid fa-spinner fa-spin"></i> Atualizando';
        try {
            const updated = await loadLogistics();
            if (!updated)
                throw new Error("Não foi possível carregar os dados logísticos.");
            showToast("success", "PASSO DELIVERY atualizado", "Os dados logísticos foram atualizados.");
        }
        catch (error) {
            showToast("error", "Falha ao atualizar", translateError(error));
        }
        finally {
            button.disabled = false;
            button.innerHTML = original;
        }
    });
    $("driverPasswordToggle")?.addEventListener("click", () => {
        const input = $("driverPasswordInput"), button = $("driverPasswordToggle"), visible = input.type === "password";
        input.type = visible ? "text" : "password";
        button.innerHTML = visible
            ? '<i class="fa-regular fa-eye-slash"></i>'
            : '<i class="fa-regular fa-eye"></i>';
        button.setAttribute("aria-label", visible ? "Ocultar senha" : "Mostrar senha");
        button.setAttribute("aria-pressed", String(visible));
    });
    $("loginForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        message("loginError", "");
        if (!sb)
            return;
        const button = $("loginSubmit");
        button.disabled = true;
        button.textContent = "Verificando acesso...";
        try {
            const { data, error } = await sb.auth.signInWithPassword({
                email: $("email").value.trim(),
                password: $("password").value,
            });
            if (error) {
                const msg = /invalid login credentials/i.test(error.message)
                    ? "E-mail ou senha incorretos. Confira os dados ou use “Esqueceu sua senha?”."
                    : /email not confirmed/i.test(error.message)
                        ? "Este e-mail ainda não foi confirmado. Verifique sua caixa de entrada."
                        : /too many requests/i.test(error.message)
                            ? "Muitas tentativas. Aguarde alguns minutos e tente novamente."
                            : translateError(error, "Não foi possível autenticar no painel. Verifique seus dados e tente novamente.");
                message("loginError", msg);
            }
            else if (data?.user) {
                await verifyAdmin(data.user);
            }
            else {
                message("loginError", "O Supabase não retornou um usuário após a autenticação. Tente novamente.");
            }
        }
        catch (error) {
            message("loginError", translateError(error, "Não foi possível conectar ao serviço de autenticação."));
        }
        finally {
            button.disabled = false;
            button.innerHTML =
                'Acessar painel <i class="fa-solid fa-arrow-right"></i>';
        }
    });
    $("forgotPassword").addEventListener("click", async () => {
        message("loginError", "");
        const email = $("email").value.trim();
        if (!email) {
            message("loginError", "Digite seu e-mail de administrador antes de solicitar a recuperação.");
            $("email").focus();
            return;
        }
        const button = $("forgotPassword");
        button.disabled = true;
        button.textContent = "Enviando...";
        try {
            const { error } = await sb.auth.resetPasswordForEmail(email, {
                redirectTo: `${window.location.origin}/admin/?flow=recovery`,
            });
            if (error)
                throw error;
            message("loginError", "Se o e-mail estiver cadastrado, você receberá um link para redefinir sua senha. Verifique também a caixa de spam.");
        }
        catch (error) {
            message("loginError", `Não foi possível enviar a recuperação: ${translateError(error, "Verifique as configurações de URL do Supabase.")}`);
        }
        finally {
            button.disabled = false;
            button.textContent = "Esqueceu sua senha?";
        }
    });
    $("recoveryForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        message("recoveryError", "");
        const password = $("newAdminPassword").value;
        if (password.length < 8) {
            message("recoveryError", "A senha precisa ter pelo menos 8 caracteres.");
            return;
        }
        const button = $("recoveryForm").querySelector('button[type="submit"]');
        button.disabled = true;
        try {
            const { data, error } = await sb.auth.updateUser({ password });
            if (error)
                throw error;
            message("recoveryError", "Senha atualizada. Verificando sua permissão de administrador...");
            if (data?.user)
                await verifyAdmin(data.user);
        }
        catch (error) {
            message("recoveryError", translateError(error, "Não foi possível atualizar a senha. Solicite um novo link."));
        }
        finally {
            button.disabled = false;
        }
    });
    $("logoutBtn").addEventListener("click", () => sb?.auth.signOut());
    $("refreshBtn").addEventListener("click", async () => {
        const b = $("refreshBtn");
        b.classList.add("is-loading");
        try {
            const errors = await loadAll();
            if (errors.length)
                throw new Error(errors.map((error) => translateError(error)).join(" · "));
            showToast("success", "Dados atualizados", "As informações foram atualizadas com sucesso.");
        }
        catch (error) {
            showToast("error", "Falha ao atualizar", translateError(error, "Tente novamente."));
        }
        finally {
            b.classList.remove("is-loading");
        }
    });
    $("newProduct").addEventListener("click", () => openProduct());
    $("saveProduct").addEventListener("click", saveProduct);
    $("chooseProductImage").addEventListener("click", () => $("pImageFile").click());
    $("imagePicker").addEventListener("click", (e) => {
        if (!e.target.closest("button"))
            $("pImageFile").click();
    });
    $("pImageFile").addEventListener("change", () => {
        const file = $("pImageFile").files?.[0];
        if (!file)
            return;
        if (!["image/jpeg", "image/png", "image/webp", "image/avif"].includes(file.type) ||
            file.size > 5 * 1024 * 1024) {
            $("pImageFile").value = "";
            message("productError", "Escolha uma imagem JPG, PNG, WEBP ou AVIF de até 5 MB.");
            return;
        }
        selectedProductImage = file;
        if (imagePreviewObjectUrl)
            URL.revokeObjectURL(imagePreviewObjectUrl);
        imagePreviewObjectUrl = URL.createObjectURL(file);
        setImagePreview(imagePreviewObjectUrl);
    });
    $("removeProductImage").addEventListener("click", () => {
        selectedProductImage = null;
        $("pImageFile").value = "";
        $("pImage").value = "";
        if (imagePreviewObjectUrl) {
            URL.revokeObjectURL(imagePreviewObjectUrl);
            imagePreviewObjectUrl = null;
        }
        setImagePreview("");
    });
    $("productSearch").addEventListener("input", renderProducts);
    $("orderSearch").addEventListener("input", renderOrders);
    $("orderFilter").addEventListener("change", renderOrders);
    $("messageSearch").addEventListener("input", renderMessages);
    $("messageFilter").addEventListener("change", renderMessages);
    document.addEventListener("click", (e) => {
        const nav = e.target.closest("[data-view]");
        if (nav)
            setView(nav.dataset.view);
        const goto = e.target.closest("[data-goto]");
        if (goto)
            setView(goto.dataset.goto);
        const edit = e.target.closest("[data-edit]");
        if (edit)
            openProduct(products.find((p) => String(p.id) === edit.dataset.edit));
        const del = e.target.closest("[data-delete]");
        if (del)
            deleteProduct(del.dataset.delete);
        const archive = e.target.closest("[data-archive-order]");
        if (archive)
            archiveOrder(archive.dataset.archiveOrder);
        const deleteOrder = e.target.closest("[data-delete-order]");
        if (deleteOrder)
            softDeleteOrder(deleteOrder.dataset.deleteOrder);
        const express = e.target.closest("[data-express-order]");
        if (express)
            toggleExpressTracking(express.dataset.expressOrder);
        const deliveryToggle = e.target.closest("[data-delivery-toggle]");
        if (deliveryToggle) {
            const id = deliveryToggle.dataset.deliveryToggle;
            const details = document.querySelector(`[data-delivery-details=\"${CSS.escape(id)}\"]`);
            if (details) {
                const opening = details.hidden;
                details.hidden = !opening;
                deliveryToggle.setAttribute("aria-expanded", String(opening));
                deliveryToggle.classList.toggle("is-open", opening);
            }
        }
        const saveLogisticsButton = e.target.closest("[data-save-logistics]");
        if (saveLogisticsButton)
            saveLogistics(saveLogisticsButton.dataset.saveLogistics);
        const driverToggle = e.target.closest("[data-toggle-driver]");
        if (driverToggle)
            toggleDriver(driverToggle.dataset.toggleDriver, driverToggle.dataset.active === "true");
        const driverDelete = e.target.closest("[data-delete-driver]");
        if (driverDelete)
            deleteDriver(driverDelete.dataset.deleteDriver, driverDelete.dataset.driverName || "este entregador");
        const msg = e.target.closest("[data-message]");
        if (msg)
            openMessage(msg.dataset.message);
        const mark = e.target.closest("[data-mark-replied]");
        if (mark)
            toggleReplied(mark.dataset.markReplied);
        const deleteMessageButton = e.target.closest("[data-delete-message]");
        if (deleteMessageButton)
            deleteMessage(deleteMessageButton.dataset.deleteMessage);
    });
    document.addEventListener("change", (e) => {
        const select = e.target.closest("[data-status]");
        if (select)
            updateOrder(select.dataset.status, select.value);
        const driverSelect = e.target.closest("[data-driver-order]");
        if (driverSelect)
            assignDriver(driverSelect.dataset.driverOrder, driverSelect.value);
    });
    document.addEventListener("click", (e) => {
        const stockStep = e.target.closest("[data-stock-step]");
        const priceStep = e.target.closest("[data-price-step]");
        if (!stockStep && !priceStep)
            return;
        const input = stockStep ? $("pStock") : $("pPrice");
        const delta = Number(stockStep ? stockStep.dataset.stockStep : priceStep.dataset.priceStep);
        const current = stockStep
            ? Number(input.value) || 0
            : Number.isFinite(parsePriceCents(input.value))
                ? parsePriceCents(input.value) / 100
                : 0;
        const next = Math.max(0, current + delta);
        input.value = stockStep
            ? String(Math.round(next))
            : formatPriceInput(next.toFixed(2).replace(".", ","), true);
        input.dispatchEvent(new Event("input", { bubbles: true }));
        input.dispatchEvent(new Event("change", { bubbles: true }));
    });
    const priceInput = $("pPrice");
    priceInput?.addEventListener("keydown", (event) => {
        if (event.key !== " ")
            return;
        event.preventDefault();
        const current = sanitizePriceInput(priceInput.value);
        const formatted = formatPriceInput(current || "0,05", true);
        priceInput.value = parsePriceCents(formatted) < 5 ? "0,05" : formatted;
        try {
            priceInput.setSelectionRange(priceInput.value.length, priceInput.value.length);
        }
        catch (_) { }
    });
    priceInput?.addEventListener("input", () => {
        const current = priceInput.value;
        const formatted = formatPriceInput(current, false);
        if (current !== formatted) {
            priceInput.value = formatted;
            try {
                priceInput.setSelectionRange(formatted.length, formatted.length);
            }
            catch (_) { }
        }
    });
    priceInput?.addEventListener("blur", () => {
        const formatted = formatPriceInput(priceInput.value.trim() || "0,05", true);
        priceInput.value = parsePriceCents(formatted) < 5 ? "0,05" : formatted;
    });
    priceInput?.addEventListener("change", () => {
        const formatted = formatPriceInput(priceInput.value.trim() || "0,05", true);
        priceInput.value = parsePriceCents(formatted) < 5 ? "0,05" : formatted;
    });
    $("clearRecentOrders")?.addEventListener("click", () => {
        if (!confirm("Limpar a lista de pedidos recentes desta tela? Os pedidos continuam salvos na seção Pedidos."))
            return;
        $("recentOrders").innerHTML =
            '<tr><td colspan="5" class="empty">Lista de recentes limpa. Os registros continuam em Pedidos.</td></tr>';
    });
    initialize();
})();

