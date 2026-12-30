(() => {
    const $ = (s) => document.querySelector(s);
    const formatBrazilianPhone = (value) => {
        let digits = String(value || "").replace(/\\D/g, "");
        if ((digits.length === 12 || digits.length === 13) && digits.startsWith("55"))
            digits = digits.slice(2);
        digits = digits.slice(0, 11);
        if (!digits) return "";
        const ddd = digits.slice(0, 2);
        const number = digits.slice(2);
        if (digits.length <= 2) return `(${digits}`;
        if (digits.length <= 6) return `(${ddd}) ${number}`;
        if (digits.length <= 10) return `(${ddd}) ${number.slice(0, 4)}-${number.slice(4)}`;
        return `(${ddd}) ${number.slice(0, 5)}-${number.slice(5)}`;
    };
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
    let client, session, account;
    let pendingConfirmationEmail = "";
    const msg = (s, t) => {
        const el = $(s);
        if (!el)
            return;
        const text = String(t ?? "");
        el.textContent = text;
        el.hidden = !text.trim();
        el.classList.remove("error");
    };
    const authErrorMessage = (error) => {
        const code = String(error?.code || "").toLowerCase();
        const message = String(error?.message || "");
        if (code === "email_not_confirmed") {
            return "Seu e-mail ainda não foi confirmado. Confira sua caixa de entrada e a pasta de spam. Se necessário, solicite um novo link abaixo.";
        }
        if (code === "invalid_credentials" ||
            message.toLowerCase() === "invalid login credentials") {
            return "E-mail ou senha incorretos. Confira os dados ou use 'Esqueci minha senha' para criar uma nova senha.";
        }
        if (code === "over_request_rate_limit" || error?.status === 429) {
            return "Muitas tentativas de acesso. Aguarde alguns minutos e tente novamente.";
        }
        return translateError(error, "Não foi possível entrar. Tente novamente.");
    };
    const api = async (url, options = {}) => {
        const r = await fetch(url, {
            ...options,
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${session.access_token}`,
                ...(options.headers || {}),
            },
        });
        const data = await r.json().catch(() => ({}));
        if (!r.ok)
            throw new Error(data.error || "Não foi possível concluir a operação.");
        return data;
    };
    const escapeHtml = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
    })[c]);
    const escapeAttr = (v) => escapeHtml(v);
    const setMode = (mode) => {
        document
            .querySelectorAll("[data-auth-mode]")
            .forEach((b) => b.classList.toggle("active", b.dataset.authMode === mode));
        $("#loginForm").hidden = mode !== "login";
        $("#signupForm").hidden = mode !== "signup";
        msg("#loginMessage", "");
        const resendButton = $("#resendConfirmation");
        if (resendButton)
            resendButton.hidden = true;
    };
    const load = async () => {
        const localFavoriteIds = (() => {
            try {
                return JSON.parse(localStorage.getItem("passo:favorites") || "[]")
                    .map(Number)
                    .filter(Number.isInteger);
            }
            catch (_) {
                return [];
            }
        })();
        await Promise.all(localFavoriteIds.map((productId) => api("/api/customer/favorites", {
            method: "POST",
            body: JSON.stringify({ productId }),
        }).catch(() => null)));
        account = await api("/api/customer/me");
        $("#loginPanel").hidden = true;
        $("#accountApp").hidden = false;
        $("#points").textContent = account.loyalty.points.toLocaleString("pt-BR");
        const fullName = account.profile?.full_name ||
            account.profile?.name ||
            session?.user?.user_metadata?.full_name ||
            session?.user?.user_metadata?.name ||
            session?.user?.email?.split("@")[0] ||
            "Minha conta";
        const shortName = fullName.trim().split(/\s+/)[0];
        $("#customerHeaderName").textContent = shortName;
        $("#customerAccountLink").querySelector("i").className =
            "fa-solid fa-circle-check";
        try {
            localStorage.setItem("passo:customer-profile", JSON.stringify({
                name: fullName,
                email: session?.user?.email || "",
                phone: session?.user?.user_metadata?.phone || "",
            }));
        }
        catch (_) { }
        const accountPhone = $("#accountPhone");
        if (accountPhone)
            accountPhone.value = formatBrazilianPhone(session?.user?.user_metadata?.phone || "");
        const accountEmail = $("#accountEmail");
        if (accountEmail)
            accountEmail.value = session?.user?.email || "";
        const p = account.loyalty.points;
        $("#clubLevel").textContent =
            p >= 3000 ? "Nível ELITE" : p >= 1000 ? "Nível GOLD" : "Nível START";
        const clearOrdersButton = $("#clearOrdersHistory");
        if (clearOrdersButton)
            clearOrdersButton.hidden = !account.orders.length;
        $("#ordersList").innerHTML = account.orders.length
            ? account.orders
                .map((o) => {
                const status = {
                    approved: "Pagamento aprovado",
                    pending: "Aguardando pagamento",
                    rejected: "Pagamento recusado",
                    cancelled: "Cancelado",
                    creating: "Preparando pedido",
                    shipped: "Enviado",
                    delivered: "Entregue",
                }[o.status] || o.status;
                const code = o.tracking_code || "";
                const delivered = o.status === "delivered" || Boolean(o.delivered_at);
                const tracking = delivered
                    ? `<span class="pill order-delivered"><i class="fa-solid fa-check"></i> Entregue</span>`
                    : `<div class="account-tracking">${code ? `<span class="account-tracking-label">Código de rastreio</span><strong>${escapeHtml(code)}</strong>` : `<span class="account-tracking-label">Acompanhe seu pedido</span>`}<div class="account-tracking-actions"><a class="pill" href="/rastreio.html?order=${encodeURIComponent(o.id)}">Acompanhar pedido</a>${code ? `<button type="button" class="copy-tracking" data-copy-tracking="${escapeAttr(code)}" aria-label="Copiar código de rastreio"><i class="fa-regular fa-copy"></i> Copiar</button>` : ""}</div></div>`;
                return `<div class="item-row"><div><b>${escapeHtml(String(o.id || "")
                    .replace(/-/g, "")
                    .slice(0, 8)
                    .toUpperCase())}</b><div class="muted">${new Date(o.created_at).toLocaleDateString("pt-BR")} · ${status}</div><div class="muted">${(o.items || []).map((i) => escapeHtml(i.name)).join(", ")}</div></div><div class="account-order-total"><b>${(Number(o.total_cents) / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}</b>${tracking}</div></div>`;
            })
                .join("")
            : '<p class="muted">Ainda não há pedidos vinculados a este e-mail.</p>';
        $("#addressesList").innerHTML =
            account.addresses
                .map((a) => `<div class="item-row address-row"><div><b>${escapeHtml(a.label)}</b><div class="muted">${escapeHtml(a.recipient)} · ${escapeHtml(a.address)}, ${escapeHtml(a.number)}${a.complement ? `, ${escapeHtml(a.complement)}` : ""} — ${escapeHtml(a.neighborhood)}, ${escapeHtml(a.city)}/${escapeHtml(a.state)} · CEP ${escapeHtml(a.cep)}</div></div><div class="address-actions">${a.is_default ? '<span class="pill">Principal</span>' : ""}<button class="address-delete" type="button" data-delete-address="${escapeAttr(a.id)}" aria-label="Excluir endereço ${escapeAttr(a.label)}"><i class="fa-regular fa-trash-can"></i> Excluir</button></div></div>`)
                .join("") || '<p class="muted">Você ainda não salvou endereços.</p>';
        const favoriteIds = (() => {
            try {
                return JSON.parse(localStorage.getItem("passo:favorites") || "[]").map(Number);
            }
            catch (_) {
                return [];
            }
        })();
        const favoriteNames = {
            1: "Breeze Knit",
            2: "Cloud Walk",
            3: "Daily Ease",
            4: "Move Air",
            5: "Pace Pro",
            6: "Terra Move",
            7: "Trail Flex",
            8: "Urban Flow",
        };
        const favoriteItems = [
            ...new Set([
                ...favoriteIds,
                ...(account.favorites || []).map((f) => Number(typeof f === "object" ? f.product_id || f.productId || f.id : f)),
            ]),
        ].filter((id) => favoriteNames[id]);
        const clearFavoritesButton = $("#clearFavorites");
        if (clearFavoritesButton)
            clearFavoritesButton.hidden = favoriteItems.length === 0;
        $("#favoritesList").innerHTML = favoriteItems.length
            ? favoriteItems
                .map((id) => `<div class="item-row favorite-account-row"><div><i class="fa-solid fa-heart"></i> <b>${favoriteNames[id]}</b></div><a class="pill" href="/?produto=${encodeURIComponent(id)}#colecao">Ver produto <i class="fa-solid fa-arrow-up-right-from-square"></i></a></div>`)
                .join("")
            : '<p class="muted">Nenhum favorito salvo ainda. Toque no coração de um produto para adicioná-lo aqui.</p>';
        $("#rewardsSummary").innerHTML =
            `<span>Seu saldo disponível</span><strong>${Number(account.loyalty.points).toLocaleString("pt-BR")} pontos</strong>`;
        $("#rewardsCatalog").innerHTML =
            (account.rewards || [])
                .map((reward) => {
                const canRedeem = Number(account.loyalty.points) >= Number(reward.points_cost);
                const benefit = reward.coupon_type === "percent"
                    ? `${reward.coupon_value}% de desconto`
                    : reward.coupon_type === "shipping"
                        ? "Frete grátis"
                        : `R$ ${(Number(reward.coupon_value) / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2 })} de desconto`;
                return `<article class="reward-card"><h4>${escapeHtml(reward.title)}</h4><p>${escapeHtml(reward.description || "Resgate esta recompensa e receba um cupom exclusivo.")}</p><span class="reward-status">${escapeHtml(benefit)}</span><span class="reward-cost"><i class="fa-solid fa-star"></i> ${Number(reward.points_cost).toLocaleString("pt-BR")} pontos</span><button type="button" data-redeem-reward="${escapeAttr(reward.id)}" ${canRedeem ? "" : "disabled"}>${canRedeem ? "Resgatar recompensa" : "Saldo insuficiente"}</button></article>`;
            })
                .join("") ||
                '<p class="muted">Novas recompensas serão adicionadas em breve.</p>';
        $("#myRewardCoupons").innerHTML =
            (account.rewardCoupons || [])
                .map((coupon) => {
                const expired = coupon.expires_at && new Date(coupon.expires_at) < new Date();
                const status = coupon.used_at
                    ? "Utilizado"
                    : expired
                        ? "Expirado"
                        : "Disponível";
                const rewardName = coupon.passo_rewards?.title || "Recompensa PASSO CLUB";
                return `<div class="coupon-row"><div><div class="coupon-code">${escapeHtml(coupon.code)}</div><div class="coupon-meta">${escapeHtml(rewardName)} · ${status}${coupon.expires_at ? ` · válido até ${new Date(coupon.expires_at).toLocaleDateString("pt-BR")}` : ""}</div></div>${!coupon.used_at && !expired ? `<button type="button" data-copy-coupon="${escapeAttr(coupon.code)}"><i class="fa-regular fa-copy"></i> Copiar cupom</button>` : `<span class="reward-status">${status}</span>`}</div>`;
            })
                .join("") ||
                '<p class="muted">Você ainda não resgatou cupons. Escolha uma recompensa acima para começar.</p>';
        $("#pointsHistory").innerHTML =
            account.loyalty.history
                .map((x) => `<div class="item-row"><span>${escapeHtml(x.description)}</span><b>${x.points > 0 ? "+" : ""}${x.points} pontos</b></div>`)
                .join("") ||
                '<p class="muted">Seu extrato aparecerá aqui após a primeira compra aprovada.</p>';
    };
    document
        .querySelectorAll("[data-auth-mode]")
        .forEach((b) => b.addEventListener("click", () => setMode(b.dataset.authMode)));
    document.querySelectorAll("[data-toggle-password]").forEach((b) => b.addEventListener("click", () => {
        const input = $("#" + b.dataset.togglePassword);
        const visible = input.type === "password";
        input.type = visible ? "text" : "password";
        b.innerHTML = visible
            ? '<i class="fa-regular fa-eye-slash"></i>'
            : '<i class="fa-regular fa-eye"></i>';
        b.setAttribute("aria-label", visible ? "Ocultar senha" : "Mostrar senha");
    }));
    $("#loginForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        if (!client) {
            msg("#loginMessage", "Estamos preparando o acesso. Aguarde alguns segundos e tente novamente.");
            return;
        }
        msg("#loginMessage", "Verificando seus dados...");
        try {
            const { data, error } = await client.auth.signInWithPassword({
                email: $("#email").value.trim(),
                password: $("#loginPassword").value,
            });
            if (error)
                throw error;
            session = data.session;
            await load();
        }
        catch (err) {
      console.error("ERRO COMPLETO DE AUTENTICAÇÃO:", err);

console.table({
    name: err?.name,
    code: err?.code,
    status: err?.status,
    message: err?.message
});
            if (String(err?.code || "").toLowerCase() === "email_not_confirmed") {
                pendingConfirmationEmail = $("#email").value.trim();
                $("#resendConfirmation").hidden = !pendingConfirmationEmail;
            }
            msg("#loginMessage", authErrorMessage(err));
        }
    });
    $("#signupForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        if (!client) {
            msg("#loginMessage", "Estamos preparando o cadastro. Aguarde alguns segundos e tente novamente.");
            return;
        }
        const password = $("#signupPassword").value;
        if (password !== $("#signupPasswordConfirm").value) {
            msg("#loginMessage", "As senhas não coincidem.");
            return;
        }
        msg("#loginMessage", "Criando sua conta...");
        try {
            const { data, error } = await client.auth.signUp({
                email: $("#signupEmail").value.trim(),
                password,
                options: {
                    data: { full_name: $("#signupName").value.trim() },
                    emailRedirectTo: location.origin + "/minha-conta.html",
                },
            });
            if (error)
                throw error;
            if (data.session) {
                session = data.session;
                await load();
            }
            else {
                pendingConfirmationEmail = $("#signupEmail").value.trim();
                setMode("login");
                $("#email").value = pendingConfirmationEmail;
                const alreadyRegistered = Array.isArray(data.user?.identities) &&
                    data.user.identities.length === 0;
                msg("#loginMessage", alreadyRegistered
                    ? `Este e-mail já possui cadastro. Tente entrar; se ainda não confirmou o endereço, você pode solicitar um novo link para ${pendingConfirmationEmail} abaixo.`
                    : `Cadastro realizado! Enviamos um e-mail de confirmação para ${pendingConfirmationEmail}. Abra a mensagem e clique no link para ativar sua conta. Se não encontrar, confira o spam.`);
                $("#resendConfirmation").hidden = !pendingConfirmationEmail;
            }
        }
        catch (err) {
            console.warn("Falha ao criar conta do cliente:", {
                code: err?.code,
                status: err?.status,
                message: err?.message,
            });
            msg("#loginMessage", authErrorMessage(err));
        }
    });
    $("#resendConfirmation").addEventListener("click", async (e) => {
        const button = e.currentTarget;
        if (!client) {
            msg("#loginMessage", "O serviço de cadastro ainda está carregando. Aguarde alguns segundos e tente novamente.");
            return;
        }
        const email = $("#email").value.trim() || pendingConfirmationEmail;
        if (!email) {
            msg("#loginMessage", "Informe seu e-mail para reenviar a confirmação.");
            return;
        }
        button.disabled = true;
        button.textContent = "Enviando confirmação...";
        try {
            const { error } = await client.auth.resend({
                type: "signup",
                email,
                options: { emailRedirectTo: location.origin + "/minha-conta.html" },
            });
            if (error)
                throw error;
            pendingConfirmationEmail = email;
            msg("#loginMessage", `Pronto! Enviamos um novo link de confirmação para ${email}. Confira sua caixa de entrada, spam e promoções.`);
        }
        catch (err) {
            const rawMessage = String(err?.message || "");
            const message = /rate limit|too many requests/i.test(rawMessage)
                ? "Você solicitou e-mails recentemente. Aguarde alguns minutos antes de tentar novamente."
                : /email not confirmed/i.test(rawMessage)
                    ? "Seu e-mail ainda não foi confirmado. Confira sua caixa de entrada."
                    : "Não foi possível reenviar o e-mail. Confira o endereço informado e tente novamente.";
            msg("#loginMessage", message);
            $("#loginMessage").classList.add("error");
        }
        finally {
            button.disabled = false;
            button.textContent = "Reenviar e-mail de confirmação";
        }
    });
    $("#forgotPassword").addEventListener("click", () => {
        $("#resetEmail").value = $("#email").value.trim();
        $("#resetMessage").textContent = "";
        $("#resetMessage").classList.remove("error");
        $("#resetModal").hidden = false;
        setTimeout(() => $("#resetEmail").focus(), 80);
    });
    $("#closeReset").addEventListener("click", () => ($("#resetModal").hidden = true));
    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && !$("#resetModal").hidden)
            $("#resetModal").hidden = true;
    });
    $("#resetModal").addEventListener("click", (e) => {
        if (e.target === $("#resetModal"))
            $("#resetModal").hidden = true;
    });
    $("#resetForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        if (!client) {
            msg("#resetMessage", "O serviço de recuperação ainda está carregando. Tente novamente em instantes.");
            $("#resetMessage").classList.add("error");
            return;
        }
        const email = $("#resetEmail").value.trim();
        const button = e.currentTarget.querySelector("button[type=submit]");
        button.disabled = true;
        button.innerHTML =
            '<i class="fa-solid fa-spinner fa-spin"></i> Enviando mensagem...';
        msg("#resetMessage", "");
        $("#resetMessage").classList.remove("error");
        try {
            const { error } = await client.auth.resetPasswordForEmail(email, {
                redirectTo: location.origin + "/minha-conta.html",
            });
            if (error)
                throw error;
            msg("#resetMessage", `Pronto! Se ${email} estiver cadastrado, você receberá um e-mail com o link para criar uma nova senha. Confira também o spam e as promoções.`);
            $("#resetMessage").classList.remove("error");
        }
        catch (err) {
            msg("#resetMessage", /email rate limit exceeded|rate limit/i.test(err.message || "")
                ? "Aguarde alguns minutos antes de solicitar outro link."
                : "Não foi possível enviar o link de recuperação. Confira o e-mail e tente novamente.");
            $("#resetMessage").classList.add("error");
        }
        finally {
            button.disabled = false;
            button.innerHTML =
                '<i class="fa-regular fa-paper-plane"></i> Enviar link para meu e-mail';
        }
    });
    $("#newPasswordForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        if (!client) {
            msg("#newPasswordMessage", "O serviço de autenticação não está disponível. Atualize a página e tente novamente.");
            return;
        }
        if ($("#newPassword").value !== $("#newPasswordConfirm").value) {
            msg("#newPasswordMessage", "As senhas não coincidem.");
            return;
        }
        msg("#newPasswordMessage", "Salvando...");
        try {
            const { error } = await client.auth.updateUser({
                password: $("#newPassword").value,
            });
            if (error)
                throw error;
            $("#newPasswordModal").hidden = true;
            msg("#loginMessage", "Senha atualizada com sucesso. Você já pode acessar sua conta.");
        }
        catch (err) {
            msg("#newPasswordMessage", "Não foi possível atualizar sua senha. Verifique os requisitos e tente novamente.");
        }
    });
    $("#logout").addEventListener("click", async () => {
        if (!client)
            return;
        const { error } = await client.auth.signOut();
        if (error)
            msg("#loginMessage", "Não foi possível sair da conta. Tente novamente.");
    });
    const ordersClearDialog = $("#ordersClearDialog");
    const closeOrdersClearDialog = () => {
        if (ordersClearDialog)
            ordersClearDialog.hidden = true;
    };
    $("#clearOrdersHistory")?.addEventListener("click", () => {
        msg("#ordersClearMessage", "");
        ordersClearDialog.hidden = false;
        $("#cancelOrdersClear")?.focus();
    });
    $("#cancelOrdersClear")?.addEventListener("click", closeOrdersClearDialog);
    ordersClearDialog?.addEventListener("click", (event) => {
        if (event.target === ordersClearDialog)
            closeOrdersClearDialog();
    });
    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && ordersClearDialog && !ordersClearDialog.hidden)
            closeOrdersClearDialog();
    });
    $("#confirmOrdersClear")?.addEventListener("click", async (event) => {
        const button = event.currentTarget;
        if (button.disabled)
            return;
        button.disabled = true;
        button.innerHTML = '<i class="fa-solid fa-spinner fa-spin" aria-hidden="true"></i> Limpando...';
        try {
            const result = await api("/api/customer/orders/history", { method: "DELETE" });
            closeOrdersClearDialog();
            msg("#ordersClearMessage", result.deletedCount
                ? `Histórico limpo. ${result.deletedCount} ${result.deletedCount === 1 ? "pedido foi ocultado" : "pedidos foram ocultados"} da sua conta.`
                : "Não havia pedidos para limpar.");
            await load();
        }
        catch (error) {
            closeOrdersClearDialog();
            msg("#ordersClearMessage", translateError(error, "Não foi possível limpar o histórico de pedidos."));
        }
        finally {
            button.disabled = false;
            button.innerHTML = '<i class="fa-regular fa-trash-can" aria-hidden="true"></i> Sim, limpar';
        }
    });
    const favoritesClearDialog = $("#favoritesClearDialog");
    const closeFavoritesClearDialog = () => {
        if (favoritesClearDialog)
            favoritesClearDialog.hidden = true;
    };
    $("#clearFavorites")?.addEventListener("click", () => {
        msg("#favoritesClearMessage", "");
        favoritesClearDialog.hidden = false;
        $("#cancelFavoritesClear")?.focus();
    });
    $("#cancelFavoritesClear")?.addEventListener("click", closeFavoritesClearDialog);
    favoritesClearDialog?.addEventListener("click", (event) => {
        if (event.target === favoritesClearDialog)
            closeFavoritesClearDialog();
    });
    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && favoritesClearDialog && !favoritesClearDialog.hidden)
            closeFavoritesClearDialog();
    });
    $("#confirmFavoritesClear")?.addEventListener("click", async (event) => {
        const button = event.currentTarget;
        if (button.disabled)
            return;
        button.disabled = true;
        button.innerHTML = '<i class="fa-solid fa-spinner fa-spin" aria-hidden="true"></i> Limpando...';
        try {
            const result = await api("/api/customer/favorites", { method: "DELETE" });
            localStorage.setItem("passo:favorites", "[]");
            closeFavoritesClearDialog();
            msg("#favoritesClearMessage", result.deletedCount
                ? `${result.deletedCount} ${result.deletedCount === 1 ? "favorito removido" : "favoritos removidos"} com sucesso.`
                : "Sua lista de favoritos já estava vazia.");
            await load();
        }
        catch (error) {
            closeFavoritesClearDialog();
            msg("#favoritesClearMessage", translateError(error, "Não foi possível limpar os favoritos."));
        }
        finally {
            button.disabled = false;
            button.innerHTML = '<i class="fa-regular fa-trash-can" aria-hidden="true"></i> Sim, limpar';
        }
    });
    $("#ordersList").addEventListener("click", async (e) => {
        const button = e.target.closest("[data-copy-tracking]");
        if (!button)
            return;
        try {
            await navigator.clipboard.writeText(button.dataset.copyTracking);
            button.innerHTML = '<i class="fa-solid fa-check"></i> Copiado';
            setTimeout(() => {
                button.innerHTML = '<i class="fa-regular fa-copy"></i> Copiar';
            }, 1800);
        }
        catch (_) {
            msg("#ordersList", "Não foi possível copiar automaticamente. Selecione o código para copiá-lo.");
        }
    });
    document.querySelectorAll("[data-tab]").forEach((b) => b.addEventListener("click", () => {
        document
            .querySelectorAll("[data-tab]")
            .forEach((x) => x.classList.toggle("active", x === b));
        ["profile", "orders", "favorites", "addresses", "rewards"].forEach((t) => ($("#tab-" + t).hidden = t !== b.dataset.tab));
    }));
    $("#rewardsCatalog").addEventListener("click", async (e) => {
        const button = e.target.closest("[data-redeem-reward]");
        if (!button || button.disabled)
            return;
        if (!confirm("Confirmar o resgate? Os pontos serão descontados do seu saldo."))
            return;
        button.disabled = true;
        const original = button.textContent;
        button.textContent = "Resgatando...";
        try {
            const result = await api(`/api/customer/rewards/${encodeURIComponent(button.dataset.redeemReward)}/redeem`, { method: "POST", body: JSON.stringify({}) });
            await load();
            alert(`Recompensa resgatada! Seu cupom é ${result.code}. Ele também está disponível na área Meus cupons.`);
        }
        catch (error) {
            button.disabled = false;
            button.textContent = original;
            alert(translateError(error, "Não foi possível resgatar a vantagem."));
        }
    });
    $("#myRewardCoupons").addEventListener("click", async (e) => {
        const button = e.target.closest("[data-copy-coupon]");
        if (!button)
            return;
        try {
            await navigator.clipboard.writeText(button.dataset.copyCoupon);
            button.innerHTML = '<i class="fa-solid fa-check"></i> Copiado';
        }
        catch (_) {
            alert(`Copie seu cupom: ${button.dataset.copyCoupon}`);
        }
    });
    $("#clearRewardsHistory")?.addEventListener("click", async (e) => {
        const button = e.currentTarget;
        const notice = $("#rewardsHistoryMessage");
        const showNotice = (type, message) => {
            notice.textContent = message;
            notice.className = type;
            notice.hidden = false;
        };
        if (!confirm("Limpar todo o histórico de cupons? Isso removerá os cupons de ‘Meus cupons’ e as movimentações do extrato de pontos. Seu saldo atual de pontos será preservado."))
            return;
        const original = button.innerHTML;
        button.disabled = true;
        button.innerHTML = '<i class="fa-solid fa-spinner fa-spin" aria-hidden="true"></i> Limpando...';
        try {
            const result = await api("/api/customer/rewards/history", { method: "DELETE" });
            if (!result?.ok || result.remainingPointsHistory < 0) {
                throw new Error("O servidor não confirmou a limpeza completa do histórico.");
            }
            await load();
            showNotice("success", "Histórico de cupons e extrato de pontos limpos com sucesso. Seu saldo de pontos foi preservado.");
        }
        catch (error) {
            showNotice("error", translateError(error, "Não foi possível limpar todo o histórico. Tente novamente."));
        }
        finally {
            button.disabled = false;
            button.innerHTML = original;
        }
    });
    $("#profileForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        if (!client || !session)
            return;
        const button = $("#profileForm button[type=submit]");
        const phoneDigits = String($("#accountPhone").value || "").replace(/\D/g, "");
        const normalizedPhone = phoneDigits.length === 13 && phoneDigits.startsWith("55")
            ? phoneDigits.slice(2)
            : phoneDigits.length === 12 && phoneDigits.startsWith("55")
                ? phoneDigits.slice(2)
                : phoneDigits;
        if (normalizedPhone.length && (normalizedPhone.length < 10 || normalizedPhone.length > 11)) {
            msg("#profileMessage", "Informe um celular válido com DDD.");
            $("#profileMessage").classList.add("error");
            return;
        }
        button.disabled = true;
        msg("#profileMessage", "Salvando seus dados...");
        try {
            const { data, error } = await client.auth.updateUser({
                data: { ...session.user.user_metadata, phone: normalizedPhone },
            });
            if (error)
                throw error;
            session = data.user ? { ...session, user: data.user } : session;
            const profile = {
                name: data.user?.user_metadata?.full_name || data.user?.user_metadata?.name || session.user?.email?.split("@")[0] || "",
                email: session.user?.email || "",
                phone: normalizedPhone,
            };
            localStorage.setItem("passo:customer-profile", JSON.stringify(profile));
            $("#accountPhone").value = formatBrazilianPhone(normalizedPhone);
            msg("#profileMessage", "Telefone salvo na sua conta. Ele será preenchido automaticamente nos próximos pedidos.");
            $("#profileMessage").classList.remove("error");
        }
        catch (err) {
            msg("#profileMessage", translateError(err, "Não foi possível salvar seu telefone."));
            $("#profileMessage").classList.add("error");
        }
        finally {
            button.disabled = false;
        }
    });
    $("#addressForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const data = Object.fromEntries(new FormData(form).entries());
        data.is_default = !!form.elements.namedItem("is_default")?.checked;
        try {
            await api("/api/customer/addresses", {
                method: "POST",
                body: JSON.stringify(data),
            });
            form.reset();
            await load();
            alert("Endereço salvo com sucesso.");
        }
        catch (err) {
            alert(translateError(err, "Não foi possível salvar o endereço. Tente novamente."));
        }
    });
    $("#addressesList").addEventListener("click", async (e) => {
        const button = e.target.closest("[data-delete-address]");
        if (!button)
            return;
        const id = button.dataset.deleteAddress;
        if (!confirm("Tem certeza de que deseja excluir este endereço?"))
            return;
        button.disabled = true;
        try {
            await api("/api/customer/addresses", {
                method: "DELETE",
                body: JSON.stringify({ id }),
            });
            await load();
        }
        catch (err) {
            alert(translateError(err));
            button.disabled = false;
        }
    });
    async function init() {
        try {
            const cfg = await fetch("/api/public-config").then((r) => r.json());
            if (!cfg.supabaseUrl || !cfg.supabaseAnonKey)
                throw new Error(cfg.error || "Configuração de login indisponível.");
            if (!window.supabase ||
                typeof window.supabase.createClient !== "function") {
                throw new Error("Não foi possível carregar o serviço de autenticação. Verifique sua conexão e atualize a página.");
            }
            client = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey, {
                auth: {
                    // Sair da conta do cliente não encerra sessões dos outros painéis.
                    storageKey: "passo-customer-auth",
                    persistSession: true,
                    autoRefreshToken: true,
                    detectSessionInUrl: true,
                },
            });
            if (!client?.auth) {
                client = null;
                throw new Error("Não foi possível inicializar o acesso à sua conta. Atualize a página e tente novamente.");
            }
            const { data: { session: s }, } = await client.auth.getSession();
            session = s;
            const { data: { subscription }, } = client.auth.onAuthStateChange(async (event, s) => {
                session = s;
                if (event === "PASSWORD_RECOVERY") {
                    $("#newPasswordModal").hidden = false;
                    return;
                }
                if (s) {
                    try {
                        await load();
                    }
                    catch (e) {
                        msg("#loginMessage", translateError(e, "Não foi possível concluir o acesso. Tente novamente."));
                        $("#loginPanel").hidden = false;
                        $("#accountApp").hidden = true;
                    }
                }
                else {
                    $("#loginPanel").hidden = false;
                    $("#accountApp").hidden = true;
                    const headerName = $("#customerHeaderName");
                    if (headerName)
                        headerName.textContent = "Minha conta";
                    const accountLink = $("#customerAccountLink");
                    const accountIcon = accountLink?.querySelector("i");
                    if (accountIcon)
                        accountIcon.className = "fa-regular fa-user";
                    try {
                        localStorage.removeItem("passo:customer-profile");
                    }
                    catch (_) { }
                }
            });
            if (session) {
                try {
                    await load();
                }
                catch (e) {
                    msg("#loginMessage", translateError(e, "Não foi possível concluir o acesso. Tente novamente."));
                }
            }
            if (location.hash.includes("type=recovery"))
                $("#newPasswordModal").hidden = false;
        }
        catch (e) {
            msg("#loginMessage", translateError(e, "Não foi possível concluir o acesso. Tente novamente."));
        }
    }
    init();
})();

