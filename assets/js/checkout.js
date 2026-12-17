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
    const money = (value) => value.toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL",
    });
    const catalog = [
        {
            id: 1,
            name: "Breeze Knit",
            category: "Dia a dia",
            price: 229.9,
            colors: [
                "assets/images/produtos/breeze-knit/tenis-01.webp",
                "assets/images/produtos/breeze-knit/tenis-02.webp",
                "assets/images/produtos/breeze-knit/tenis-03.webp",
            ],
        },
        {
            id: 2,
            name: "Cloud Walk",
            category: "Caminhada",
            price: 319.9,
            colors: [
                "assets/images/produtos/cloud-walk/tenis-04.webp",
                "assets/images/produtos/cloud-walk/tenis-05.webp",
                "assets/images/produtos/cloud-walk/tenis-06.webp",
            ],
        },
        {
            id: 3,
            name: "Daily Ease",
            category: "Dia a dia",
            price: 269.9,
            colors: [
                "assets/images/produtos/daily-ease/tenis-07.webp",
                "assets/images/produtos/daily-ease/tenis-08.webp",
                "assets/images/produtos/daily-ease/tenis-09.webp",
            ],
        },
        {
            id: 4,
            name: "Move Air",
            category: "Caminhada",
            price: 279.9,
            colors: [
                "assets/images/produtos/move-air/tenis-10.webp",
                "assets/images/produtos/move-air/tenis-11.webp",
                "assets/images/produtos/move-air/tenis-12.webp",
            ],
        },
        {
            id: 5,
            name: "Pace Pro",
            category: "Performance",
            price: 389.9,
            colors: [
                "assets/images/produtos/pace-pro/tenis-13.webp",
                "assets/images/produtos/pace-pro/tenis-14.webp",
                "assets/images/produtos/pace-pro/tenis-15.webp",
            ],
        },
        {
            id: 6,
            name: "Terra Move",
            category: "Performance",
            price: 339.9,
            colors: [
                "assets/images/produtos/terra-move/tenis-16.webp",
                "assets/images/produtos/terra-move/tenis-17.webp",
                "assets/images/produtos/terra-move/tenis-18.webp",
            ],
        },
        {
            id: 7,
            name: "Trail Flex",
            category: "Performance",
            price: 359.9,
            colors: [
                "assets/images/produtos/trail-flex/tenis-19.webp",
                "assets/images/produtos/trail-flex/tenis-20.webp",
                "assets/images/produtos/trail-flex/tenis-21.webp",
            ],
        },
        {
            id: 8,
            name: "Urban Flow",
            category: "Dia a dia",
            price: 249.9,
            colors: [
                "assets/images/produtos/urban-flow/tenis-22.webp",
                "assets/images/produtos/urban-flow/tenis-23.webp",
                "assets/images/produtos/urban-flow/tenis-24.webp",
            ],
        },
    ];
    const notice = $("#checkoutNotice");
    const submit = $("#checkoutSubmit");
    let cart = [];
    try {
        const saved = JSON.parse(localStorage.getItem("passo:cart") || "[]");
        if (Array.isArray(saved))
            cart = saved.reduce((result, item) => {
                const product = catalog.find((p) => p.id === Number(item.id));
                const qty = Number(item.qty);
                if (product && Number.isInteger(qty) && qty > 0 && qty <= 99) {
                    const colorIndex = Number.isInteger(Number(item.colorIndex))
                        ? Number(item.colorIndex)
                        : 0;
                    result.push({
                        ...product,
                        colorIndex,
                        size: Number(item.size),
                        image: product.colors[colorIndex] || product.colors[0],
                        qty,
                    });
                }
                return result;
            }, []);
    }
    catch { }
    const count = cart.reduce((sum, item) => sum + item.qty, 0);
    let subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
    let shipping = 0;
    let selectedShippingQuote = null;
    let quoteRequest = 0;
    let activeCoupon = "";
    let activeCouponRule = null;
    let discount = 0;
    const couponRules = {
        PASSO2026: { type: "percent", value: 10 },
        BEMVINDO5: { type: "percent", value: 5 },
        FRETEGRATIS: { type: "shipping", value: 100 },
    };
    const empty = count === 0;
    $("#checkoutYear").textContent = new Date().getFullYear();
    $("#checkoutEmpty").hidden = !empty;
    $("#checkoutIntro").hidden = empty;
    $("#checkoutLayout").hidden = empty;
    const renderCheckoutSummary = () => {
        subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
        const rule = activeCouponRule || couponRules[activeCoupon];
        discount =
            rule?.type === "percent" ? Math.round(subtotal * rule.value) / 100 : 0;
        shipping = rule?.type === "shipping"
            ? 0
            : (selectedShippingQuote?.priceCents || 0) / 100;
        if (empty)
            return;
        $("#checkoutItemCount").textContent = `(${count})`;
        $("#checkoutProducts").innerHTML = cart
            .map((item) => `
  <article class="checkout-product">
   <img src="${item.image}" alt="${item.name}" loading="lazy">
   <div><div class="checkout-product-name">${item.name}</div><div class="checkout-product-meta">${item.category} · Tamanho ${item.size || "—"} · Qtd. ${item.qty}</div></div>
   <strong class="checkout-product-price">${money(item.price * item.qty)}</strong>
  </article>`)
            .join("");
        $("#checkoutSubtotal").textContent = money(subtotal);
        $("#checkoutShipping").textContent =
            shipping === 0 ? "Grátis" : money(shipping);
        $("#checkoutDiscountRow").hidden = !activeCoupon || discount <= 0;
        $("#checkoutDiscount").textContent = "− " + money(discount);
        $("#checkoutTotal").textContent = money(Math.max(0, subtotal - discount) + shipping);
    };
    renderCheckoutSummary();
    fetch("/api/products", {
        headers: { Accept: "application/json" },
        cache: "no-store",
    })
        .then((response) => response.ok
        ? response.json()
        : Promise.reject(new Error("Catálogo indisponível")))
        .then((remoteProducts) => {
        remoteProducts.forEach((remote) => {
            const product = catalog.find((item) => item.id === Number(remote.id));
            if (!product)
                return;
            product.name = remote.name || product.name;
            product.category = remote.category || product.category;
            product.price = Number(remote.price);
            if (remote.image && /^https:\/\//i.test(remote.image))
                product.colors[0] = remote.image;
        });
        cart = cart.map((item) => {
            const product = catalog.find((entry) => entry.id === item.id);
            if (!product)
                return item;
            const colorIndex = Math.max(0, Math.min(2, Number(item.colorIndex) || 0));
            return {
                ...product,
                colorIndex,
                image: product.colors[colorIndex],
                qty: item.qty,
                size: item.size,
            };
        });
        renderCheckoutSummary();
    })
        .catch(() => { });
    const showNotice = (message) => {
        notice.textContent = message;
        notice.classList.add("is-visible");
        notice.scrollIntoView({
            behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
                ? "auto"
                : "smooth",
            block: "nearest",
        });
    };
    if (!empty) {
        submit.disabled = false;
        submit.innerHTML =
            'Finalizar compra <i class="fa-solid fa-arrow-right"></i>';
    }
    else {
        submit.disabled = true;
        submit.innerHTML =
            'Finalizar compra <i class="fa-solid fa-arrow-right"></i>';
    }
    const applyCoupon = $("#applyCoupon");
    const couponCode = $("#couponCode");
    const couponMessage = $("#couponMessage");
    if (applyCoupon && couponCode && couponMessage) {
        applyCoupon.addEventListener("click", async () => {
            const code = couponCode.value.trim().toUpperCase();
            if (!code) {
                activeCoupon = "";
                activeCouponRule = null;
                couponMessage.textContent = "Digite um cupom para aplicar.";
                renderCheckoutSummary();
                return;
            }
            applyCoupon.disabled = true;
            couponMessage.textContent = "Validando cupom...";
            try {
                const response = await fetch("/api/coupons/validate", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Accept: "application/json",
                    },
                    body: JSON.stringify({
                        code,
                        email: $("#checkoutForm [name=email]")?.value?.trim() || "",
                    }),
                });
                const result = await response.json().catch(() => ({}));
                if (!response.ok || !result.valid)
                    throw new Error(result.error || "Cupom inválido.");
                activeCoupon = code;
                activeCouponRule = result.coupon;
                couponCode.value = code;
                couponMessage.textContent = `Cupom aplicado: ${result.coupon.label || (result.coupon.type === "shipping" ? "frete grátis" : `${result.coupon.value}% de desconto`)}!`;
            }
            catch (error) {
                activeCoupon = "";
                activeCouponRule = null;
                couponMessage.textContent = translateError(error, "Cupom inválido. Confira o código e tente novamente.");
            }
            finally {
                applyCoupon.disabled = false;
                renderCheckoutSummary();
            }
        });
        couponCode.addEventListener("keydown", (event) => {
            if (event.key === "Enter") {
                event.preventDefault();
                applyCoupon.click();
            }
        });
    }
    $("#checkoutForm").addEventListener("submit", async (event) => {
        event.preventDefault();
        const form = event.currentTarget;
        if (!form.reportValidity() || empty)
            return;
        if (!selectedShippingQuote) {
            showNotice("Calcule e selecione uma modalidade de frete antes de finalizar.");
            $("#customerCep").focus();
            return;
        }
        if (submit.disabled)
            return;
        const data = new FormData(form);
        const digits = (value) => String(value || "").replace(/\D/g, "");
        const makeRequestId = () => {
            if (crypto.randomUUID)
                return crypto.randomUUID();
            const bytes = crypto.getRandomValues(new Uint8Array(16));
            bytes[6] = (bytes[6] & 0x0f) | 0x40;
            bytes[8] = (bytes[8] & 0x3f) | 0x80;
            const hex = [...bytes]
                .map((value) => value.toString(16).padStart(2, "0"))
                .join("");
            return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
        };
        const requestId = makeRequestId();
        const payload = {
            requestId,
            customer: {
                name: String(data.get("name") || "").trim(),
                email: String(data.get("email") || "").trim(),
                phone: digits(data.get("phone")),
                cep: digits(data.get("cep")),
                state: String(data.get("state") || ""),
                address: String(data.get("address") || "").trim(),
                number: String(data.get("number") || "").trim(),
                complement: String(data.get("complement") || "").trim(),
                neighborhood: String(data.get("neighborhood") || "").trim(),
                city: String(data.get("city") || "").trim(),
            },
            items: cart.map(({ id, qty, colorIndex, size }) => ({
                id,
                qty,
                colorIndex,
                size,
            })),
            paymentMethod: String(data.get("payment") || "pix"),
            couponCode: activeCoupon,
            shippingQuoteToken: selectedShippingQuote?.quoteToken || "",
        };
        submit.disabled = true;
        submit.innerHTML =
            '<i class="fa-solid fa-spinner fa-spin"></i> Preparando pedido...';
        showNotice("Validando seu pedido e preparando o checkout seguro do Mercado Pago.");
        try {
            const response = await fetch("/api/orders", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Accept: "application/json",
                    "Idempotency-Key": requestId,
                },
                body: JSON.stringify(payload),
            });
            const result = await response.json().catch(() => ({}));
            if (!response.ok) {
                const apiError = typeof result.error === "string"
                    ? result.error
                    : typeof result.error?.message === "string"
                        ? translateError(result.error.message, "Não foi possível criar o pedido.")
                        : "Não foi possível criar o pedido. Tente novamente.";
                throw new Error(apiError);
            }
            if (!result.checkoutUrl)
                throw new Error("O Mercado Pago não retornou o endereço de pagamento.");
            const paymentUrl = new URL(result.checkoutUrl);
            if (paymentUrl.protocol !== "https:" ||
                !/(^|\.)mercadopago\./i.test(paymentUrl.hostname))
                throw new Error("O provedor retornou um endereço de pagamento inválido.");
            sessionStorage.setItem("passo:last-order", result.orderId);
            window.location.assign(result.checkoutUrl);
        }
        catch (error) {
            const message = typeof error?.message === "string"
                ? translateError(error, "Não foi possível finalizar o pedido.")
                : "Falha de conexão. Verifique sua conexão e tente novamente.";
            showNotice(message);
            submit.disabled = false;
            submit.innerHTML =
                'Finalizar compra <i class="fa-solid fa-arrow-right"></i>';
        }
    });
    const shippingOptions = $("#shippingOptions");
    async function loadShippingQuotes() {
        const cepDigits = ($("#customerCep").value || "").replace(/\D/g, "");
        if (cepDigits.length !== 8) {
            selectedShippingQuote = null;
            shipping = 0;
            shippingOptions.innerHTML = "<p>Informe um CEP válido para consultar o frete.</p>";
            renderCheckoutSummary();
            return;
        }
        const request = ++quoteRequest;
        selectedShippingQuote = null;
        shippingOptions.innerHTML = '<p><i class="fa-solid fa-spinner fa-spin"></i> Calculando PAC e SEDEX...</p>';
        renderCheckoutSummary();
        try {
            const response = await fetch("/api/shipping/quote", {
                method: "POST",
                headers: { "Content-Type": "application/json", Accept: "application/json" },
                body: JSON.stringify({
                    cep: cepDigits,
                    items: cart.map(({ id, qty }) => ({ id, qty })),
                }),
                cache: "no-store",
            });
            const result = await response.json().catch(() => ({}));
            if (!response.ok)
                throw new Error(result.error || "Não foi possível calcular o frete.");
            if (request !== quoteRequest)
                return;
            shippingOptions.innerHTML = result.options.map((option) => `
        <label class="checkout-shipping-option">
          <input type="radio" name="shippingService" value="${option.id}">
          <span class="checkout-shipping-option-main"><strong>${option.name}</strong><small>${option.minDays} a ${option.maxDays} dias úteis · ${result.weightKg.toLocaleString("pt-BR")} kg estimados</small></span>
          <strong>${money(option.priceCents / 100)}</strong>
        </label>`).join("");
            result.options.forEach((option) => {
                const radio = shippingOptions.querySelector(`input[value="${option.id}"]`);
                radio.addEventListener("change", () => {
                    selectedShippingQuote = option;
                    shipping = option.priceCents / 100;
                    renderCheckoutSummary();
                });
            });
            shippingOptions.insertAdjacentHTML("beforeend", `<p class="checkout-shipping-disclaimer">${result.notice}</p>`);
        }
        catch (error) {
            if (request !== quoteRequest)
                return;
            shippingOptions.textContent = translateError(error, "Não foi possível calcular o frete.");
        }
    }
    const cep = $("#customerCep");
    cep.addEventListener("blur", loadShippingQuotes);
    cep.addEventListener("input", () => {
        const digits = cep.value.replace(/\D/g, "").slice(0, 8);
        cep.value =
            digits.length > 5 ? `${digits.slice(0, 5)}-${digits.slice(5)}` : digits;
        quoteRequest++;
        selectedShippingQuote = null;
        shipping = 0;
        renderCheckoutSummary();
        if (shippingOptions)
            shippingOptions.innerHTML = "<p>CEP alterado. Consulte novamente as modalidades de entrega.</p>";
    });
    const phone = $("#customerPhone");
    try {
        const savedProfile = JSON.parse(localStorage.getItem("passo:customer-profile") || "null");
        if (savedProfile) {
            const nameField = $("#customerName");
            const emailField = $("#customerEmail");
            if (nameField && !nameField.value)
                nameField.value = savedProfile.name || "";
            if (emailField && !emailField.value)
                emailField.value = savedProfile.email || "";
            if (phone && savedProfile.phone) {
                const savedDigits = String(savedProfile.phone).replace(/\D/g, "");
                phone.value = savedDigits.length === 11
                    ? `(${savedDigits.slice(0, 2)}) ${savedDigits.slice(2, 7)}-${savedDigits.slice(7)}`
                    : savedDigits.length === 10
                        ? `(${savedDigits.slice(0, 2)}) ${savedDigits.slice(2, 6)}-${savedDigits.slice(6)}`
                        : savedProfile.phone;
            }
        }
    }
    catch (_) { }
    phone.addEventListener("input", () => {
        let digits = phone.value.replace(/\D/g, "");
        if ((digits.length === 12 || digits.length === 13) && digits.startsWith("55"))
            digits = digits.slice(2);
        digits = digits.slice(0, 11);
        if (digits.length <= 2)
            phone.value = digits.length ? `(${digits}` : "";
        else if (digits.length <= 7)
            phone.value = `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
        else
            phone.value = `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
    });
})();

