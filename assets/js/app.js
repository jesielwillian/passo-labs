(() => {
    "use strict";
    let sharedSupabaseClientPromise;
    function getSharedSupabaseClient() {
        if (!sharedSupabaseClientPromise) {
            sharedSupabaseClientPromise = (async () => {
                try {
                    const response = await fetch("/api/public-config");
                    if (!response.ok)
                        return null;
                    const config = await response.json();
                    if (!config?.supabaseUrl || !config?.supabaseAnonKey || !window.supabase)
                        return null;
                    return window.supabase.createClient(config.supabaseUrl, config.supabaseAnonKey);
                }
                catch {
                    return null;
                }
            })();
        }
        return sharedSupabaseClientPromise;
    }
    const syncCustomerHeader = () => {
        const nameElement = document.getElementById("homeAccountName");
        const accountLink = document.getElementById("homeAccountLink");
        if (!nameElement)
            return;
        try {
            const profile = JSON.parse(localStorage.getItem("passo:customer-profile") || "null");
            const firstName = String(profile?.name || "")
                .trim()
                .split(/\s+/)[0];
            nameElement.textContent = firstName || "Minha conta";
            const icon = accountLink?.querySelector("i");
            if (icon)
                icon.className = firstName
                    ? "fa-solid fa-circle-check"
                    : "fa-regular fa-user";
            if (accountLink)
                accountLink.setAttribute("aria-label", firstName ? `Minha conta — ${firstName}` : "Minha conta");
        }
        catch (_) {
            nameElement.textContent = "Minha conta";
        }
    };
    syncCustomerHeader();
    window.addEventListener("storage", (event) => {
        if (event.key === "passo:customer-profile")
            syncCustomerHeader();
    });
    const products = [
        {
            id: 1,
            name: "Breeze Knit",
            category: "dia-a-dia",
            label: "Leve",
            price: 229.9,
            oldPrice: null,
            rating: "0",
            reviews: 0,
            image: "assets/images/produtos/breeze-knit/tenis-01.webp",
            desc: "Respirabilidade o dia todo",
            bg: "#111",
            colors: [
                {
                    name: "Vermelho",
                    hex: "#e51f2a",
                    image: "assets/images/produtos/breeze-knit/tenis-01.webp",
                },
                {
                    name: "Amarelo",
                    hex: "#f4d51d",
                    image: "assets/images/produtos/breeze-knit/tenis-02.webp",
                },
                {
                    name: "Cinza",
                    hex: "#8d9197",
                    image: "assets/images/produtos/breeze-knit/tenis-03.webp",
                },
            ],
        },
        {
            id: 2,
            name: "Cloud Walk",
            category: "caminhada",
            label: "Conforto extra",
            price: 319.9,
            oldPrice: null,
            rating: "0",
            reviews: 0,
            image: "assets/images/produtos/cloud-walk/tenis-04.webp",
            desc: "Amortecimento macio",
            bg: "#111",
            colors: [
                {
                    name: "Preto",
                    hex: "#171918",
                    image: "assets/images/produtos/cloud-walk/tenis-04.webp",
                },
                {
                    name: "Azul",
                    hex: "#1752aa",
                    image: "assets/images/produtos/cloud-walk/tenis-05.webp",
                },
                {
                    name: "Branco",
                    hex: "#f4f4f1",
                    image: "assets/images/produtos/cloud-walk/tenis-06.webp",
                },
            ],
        },
        {
            id: 3,
            name: "Daily Ease",
            category: "dia-a-dia",
            label: "Favorito",
            price: 269.9,
            oldPrice: 299.9,
            rating: "0",
            reviews: 0,
            image: "assets/images/produtos/daily-ease/tenis-08.webp",
            desc: "Seu companheiro diário",
            bg: "#111",
            colors: [
                {
                    name: "Rosa",
                    hex: "#ef3d9c",
                    image: "assets/images/produtos/daily-ease/tenis-07.webp",
                },
                {
                    name: "Branco",
                    hex: "#f7f7f4",
                    image: "assets/images/produtos/daily-ease/tenis-08.webp",
                },
                {
                    name: "Amarelo",
                    hex: "#f2cf19",
                    image: "assets/images/produtos/daily-ease/tenis-09.webp",
                },
            ],
        },
        {
            id: 4,
            name: "Move Air",
            category: "caminhada",
            label: "Mais vendido",
            price: 279.9,
            oldPrice: 329.9,
            rating: "0",
            reviews: 0,
            image: "assets/images/produtos/move-air/tenis-10.webp",
            desc: "Leveza para ir além",
            bg: "#111",
            colors: [
                {
                    name: "Laranja",
                    hex: "#f47716",
                    image: "assets/images/produtos/move-air/tenis-10.webp",
                },
                {
                    name: "Azul",
                    hex: "#1256c5",
                    image: "assets/images/produtos/move-air/tenis-11.webp",
                },
                {
                    name: "Vermelho",
                    hex: "#e31d2b",
                    image: "assets/images/produtos/move-air/tenis-12.webp",
                },
            ],
        },
        {
            id: 5,
            name: "Pace Pro",
            category: "performance",
            label: "Performance",
            price: 389.9,
            oldPrice: null,
            rating: "0",
            reviews: 0,
            image: "assets/images/produtos/pace-pro/tenis-13.webp",
            desc: "Energia para cada meta",
            bg: "#111",
            colors: [
                {
                    name: "Roxo",
                    hex: "#6f19d8",
                    image: "assets/images/produtos/pace-pro/tenis-13.webp",
                },
                {
                    name: "Caramelo",
                    hex: "#b9855e",
                    image: "assets/images/produtos/pace-pro/tenis-14.webp",
                },
                {
                    name: "Lima",
                    hex: "#8ee900",
                    image: "assets/images/produtos/pace-pro/tenis-15.webp",
                },
            ],
        },
        {
            id: 6,
            name: "Terra Move",
            category: "performance",
            label: "Edição especial",
            price: 339.9,
            oldPrice: null,
            rating: "0",
            reviews: 0,
            image: "assets/images/produtos/terra-move/tenis-16.webp",
            desc: "Feito para novos caminhos",
            bg: "#111",
            colors: [
                {
                    name: "Branco",
                    hex: "#f4f4f2",
                    image: "assets/images/produtos/terra-move/tenis-16.webp",
                },
                {
                    name: "Preto",
                    hex: "#151716",
                    image: "assets/images/produtos/terra-move/tenis-17.webp",
                },
                {
                    name: "Vermelho",
                    hex: "#df1e2b",
                    image: "assets/images/produtos/terra-move/tenis-18.webp",
                },
            ],
        },
        {
            id: 7,
            name: "Trail Flex",
            category: "performance",
            label: "Versátil",
            price: 359.9,
            oldPrice: 399.9,
            rating: "0",
            reviews: 0,
            image: "assets/images/produtos/trail-flex/tenis-19.webp",
            desc: "Aderência e estabilidade",
            bg: "#111",
            colors: [
                {
                    name: "Lima",
                    hex: "#9cf000",
                    image: "assets/images/produtos/trail-flex/tenis-19.webp",
                },
                {
                    name: "Azul",
                    hex: "#078cf2",
                    image: "assets/images/produtos/trail-flex/tenis-20.webp",
                },
                {
                    name: "Rosa",
                    hex: "#f00c8c",
                    image: "assets/images/produtos/trail-flex/tenis-21.webp",
                },
            ],
        },
        {
            id: 8,
            name: "Urban Flow",
            category: "dia-a-dia",
            label: "Novo",
            price: 249.9,
            oldPrice: null,
            rating: "0",
            reviews: 0,
            image: "assets/images/produtos/urban-flow/tenis-22.webp",
            desc: "Do parque à cidade",
            bg: "#111",
            colors: [
                {
                    name: "Amarelo",
                    hex: "#f0cc12",
                    image: "assets/images/produtos/urban-flow/tenis-22.webp",
                },
                {
                    name: "Roxo",
                    hex: "#6b20d9",
                    image: "assets/images/produtos/urban-flow/tenis-23.webp",
                },
                {
                    name: "Verde",
                    hex: "#59f000",
                    image: "assets/images/produtos/urban-flow/tenis-24.webp",
                },
            ],
        },
    ], sizes = [34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44], money = (n) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }), $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
    if (localStorage.getItem("passo:cart-version") !== "2") {
        localStorage.removeItem("passo:cart");
        localStorage.setItem("passo:cart-version", "2");
    }
    const readCart = () => {
        try {
            const saved = JSON.parse(localStorage.getItem("passo:cart") || "[]");
            if (!Array.isArray(saved))
                return [];
            return saved
                .map((item) => {
                const p = products.find((x) => x.id === Number(item.id));
                if (!p ||
                    !Number.isInteger(Number(item.qty)) ||
                    Number(item.qty) <= 0)
                    return null;
                const ci = Number.isInteger(Number(item.colorIndex))
                    ? Number(item.colorIndex)
                    : 0, c = p.colors[ci] || p.colors[0], size = sizes.includes(Number(item.size)) ? Number(item.size) : null;
                return {
                    ...p,
                    colorIndex: p.colors.indexOf(c),
                    selectedColor: c.name,
                    selectedImage: c.image,
                    size,
                    qty: Math.min(99, Number(item.qty)),
                };
            })
                .filter(Boolean);
        }
        catch {
            return [];
        }
    };
    let cart = readCart(), favorites = new Set((() => {
        try {
            const a = JSON.parse(localStorage.getItem("passo:favorites") || "[]");
            return Array.isArray(a)
                ? a.map(Number).filter((id) => products.some((p) => p.id === id))
                : [];
        }
        catch {
            return [];
        }
    })());
    let userRatings = {};
    let editingReview = false;
    const productReviews = new Map();
    async function getReviewClient() {
        return getSharedSupabaseClient();
    }
    async function loadProductReviews(productId) {
        try {
            const client = await getReviewClient();
            const { data: { session } = {} } = client ? await client.auth.getSession() : {};
            const headers = session?.access_token
                ? { Authorization: `Bearer ${session.access_token}` }
                : {};
            const response = await fetch(`/api/products/${productId}/reviews`, { headers });
            if (!response.ok)
                return;
            const data = await response.json();
            productReviews.set(Number(productId), data.reviews || []);
            const own = (data.reviews || []).find((review) => review.is_mine);
            if (own)
                userRatings[productId] = Number(own.rating);
            else
                delete userRatings[productId];
            renderProducts();
            if (Number(viewerSelection.id) === Number(productId)) {
                renderViewerRating(products.find((product) => product.id === Number(productId)));
            }
        }
        catch { }
    }
    async function loadAllProductReviews() {
        await Promise.all(products.map(p => loadProductReviews(p.id)));
    }
    let favoritesOnly = false, activeFilter = "todos", showAllProducts = false, toastTimer;
    const categoryNames = {
        caminhada: "Caminhada",
        "dia-a-dia": "Dia a dia",
        performance: "Performance",
    };
    function getProductRating(p) {
        const reviews = productReviews.get(Number(p.id));
        if (reviews) {
            const count = reviews.length;
            const score = reviews.reduce((sum, item) => sum + Number(item.rating || 0), 0);
            return { average: count ? score / count : 0, count };
        }
        return { average: 0, count: 0 };
    }
    function productCard(p) {
        const r = getProductRating(p), filled = r.count ? Math.round(r.average) : 0, stars = [1, 2, 3, 4, 5]
            .map((n) => `<i class="rating-star ${n <= filled ? "is-filled" : ""}"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m12 2.8 2.85 5.78 6.38.93-4.62 4.5 1.09 6.35L12 17.36l-5.7 3 1.09-6.35-4.62-4.5 6.38-.93L12 2.8Z"/></svg></i>`)
            .join("");
        const productImage = p.colors[0]?.image || p.image;
        return `<article class="product-card" data-id="${p.id}" style="--card-bg:${p.bg}"><div class="product-image"><img class="product-main-image" data-product-image src="${productImage}" alt="Tênis ${p.name} — ${p.colors[0]?.name || "cor padrão"}" loading="eager" decoding="async" fetchpriority="${p.id === 1 ? "high" : "auto"}" onerror="this.closest('.product-image')?.classList.add('image-missing'); this.hidden=true"><span class="product-tag">${p.label}</span><div class="product-image-actions"><button class="favorite-btn ${favorites.has(p.id) ? "active" : ""}" data-favorite="${p.id}" aria-label="${favorites.has(p.id) ? "Remover dos favoritos" : "Adicionar aos favoritos"}"><i class="${favorites.has(p.id) ? "fa-solid" : "fa-regular"} fa-heart"></i></button><button class="view-product-btn" data-view-product="${p.id}" aria-label="Visualizar ${p.name}" title="Visualizar produto"><i class="fa-solid fa-eye"></i></button></div><button class="quick-add" data-add="${p.id}" ${p.stock === 0 ? "disabled" : ""}><i class="fa-solid fa-plus"></i> ${p.stock === 0 ? "SEM ESTOQUE" : "ADICIONAR À SACOLA"}</button></div><div class="product-info"><span class="product-category">${categoryNames[p.category]}</span><div class="product-name-row"><h3 class="product-name">${p.name}</h3><button type="button" class="rating rating-trigger" data-view-product="${p.id}" aria-label="Avaliar ${p.name}: ${r.count ? r.average.toFixed(1) : "sem avaliações"} de 5 estrelas"><span class="product-rating-stars" aria-hidden="true">${stars}</span><span class="rating-info"><span class="rating-count">(${r.count})</span><span class="rating-label">${r.count ? "Ver avaliação" : "Avaliar"}</span></span></button></div><div class="color-dots" role="group" aria-label="Escolha a cor de ${p.name}">${p.colors.map((color, index) => `<button type="button" class="color-dot ${index === 0 ? "active" : ""}" data-color-index="${index}" style="--swatch-color:${color.hex}" title="${color.name}" aria-label="${color.name}" aria-pressed="${index === 0}"></button>`).join("")}</div></div></article>`;
    }
    function updateFavorites() {
        const count = favorites.size, badge = $("#favoritesCount"), button = $("#favoritesJump");
        badge.textContent = count > 99 ? "99+" : String(count);
        badge.hidden = count === 0;
        button.classList.toggle("has-favorites", count > 0);
        button.setAttribute("aria-label", count ? `Ver ${count} produto(s) favorito(s)` : "Ver favoritos");
        const icon = button.querySelector("i");
        icon.classList.toggle("fa-solid", count > 0);
        icon.classList.toggle("fa-regular", count === 0);
        try {
            localStorage.setItem("passo:favorites", JSON.stringify([...favorites]));
        }
        catch { }
    }
    async function syncFavoriteWithAccount(id, save) {
        try {
            const client = await getSharedSupabaseClient();
            if (!client)
                return;
            const { data: { session }, } = await client.auth.getSession();
            if (!session?.access_token)
                return;
            await fetch(save ? "/api/customer/favorites" : `/api/customer/favorites/${id}`, {
                method: save ? "POST" : "DELETE",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${session.access_token}`,
                },
                ...(save ? { body: JSON.stringify({ productId: id }) } : {}),
            });
        }
        catch { }
    }
    async function hydrateAccountFavorites() {
        try {
            const client = await getSharedSupabaseClient();
            if (!client)
                return;
            const { data: { session }, } = await client.auth.getSession();
            if (!session?.access_token)
                return;
            const response = await fetch("/api/customer/me", {
                headers: { Authorization: `Bearer ${session.access_token}` },
            });
            if (!response.ok)
                return;
            const data = await response.json();
            (data.favorites || [])
                .map(Number)
                .filter((id) => products.some((p) => p.id === id))
                .forEach((id) => favorites.add(id));
            updateFavorites();
            renderProducts();
        }
        catch { }
    }
    function renderProducts() {
        let list = products.filter((p) => (activeFilter === "todos" || p.category === activeFilter) &&
            (!favoritesOnly || favorites.has(p.id)));
        if (!showAllProducts && activeFilter === "todos" && !favoritesOnly)
            list = list.slice(0, 4);
        $("#productGrid").innerHTML = list.length
            ? list.map(productCard).join("")
            : '<div class="no-results">Nenhum modelo encontrado nessa categoria.</div>';
        $("#productGrid").classList.toggle("show-all", showAllProducts);
    }
    function notify(message) {
        $("#toastText").textContent = message;
        $("#toast").classList.add("active");
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => $("#toast").classList.remove("active"), 2600);
    }
    function addToCart(id, colorIndex = 0, size = null) {
        const p = products.find((x) => x.id === Number(id));
        if (!p)
            return;
        if (p.stock === 0) {
            notify("Este produto está temporariamente sem estoque");
            return;
        }
        const selected = p.colors[Number(colorIndex)] || p.colors[0], normalizedSize = Number(size);
        if (!sizes.includes(normalizedSize)) {
            openProductViewer(p.id, Number(colorIndex));
            notify("Escolha o tamanho do tênis antes de adicionar à sacola");
            return;
        }
        const item = cart.find((x) => x.id === p.id &&
            x.colorIndex === Number(colorIndex) &&
            x.size === normalizedSize);
        if (item)
            item.qty = Math.min(99, item.qty + 1);
        else
            cart.push({
                ...p,
                colorIndex: Number(colorIndex),
                selectedColor: selected.name,
                selectedImage: selected.image,
                size: normalizedSize,
                qty: 1,
            });
        updateCart();
        notify(`${p.name} · ${selected.name} · ${normalizedSize} adicionado à sacola`);
    }
    function updateCart() {
        try {
            localStorage.setItem("passo:cart", JSON.stringify(cart.map(({ id, qty, colorIndex, size }) => ({
                id,
                qty,
                colorIndex,
                size,
            }))));
        }
        catch { }
        const count = cart.reduce((n, p) => n + p.qty, 0), subtotal = cart.reduce((n, p) => n + p.price * p.qty, 0);
        $("#cartCount").textContent = count;
        $("#drawerCount").textContent = `(${count})`;
        $("#cartSubtotal").textContent = money(subtotal);
        $("#shippingNote").textContent =
            subtotal >= 299
                ? "Você ganhou frete grátis!"
                : "Faltam " + money(299 - subtotal) + " para ganhar frete grátis.";
        $("#cartBody").innerHTML = count
            ? cart
                .map((p) => {
                const key = `${p.id}-${p.colorIndex}-${p.size}`;
                return `<article class="cart-item"><img src="${p.selectedImage || p.image}" alt="${p.name} — ${p.selectedColor || ""}" onerror="this.style.display='none'"><div><h4>${p.name}</h4><small>${categoryNames[p.category]} · ${p.selectedColor || "Cor padrão"} · Tamanho ${p.size || "—"}</small><span class="price">${money(p.price)}</span><div class="qty-controls"><button data-qty="${key}" data-delta="-1" aria-label="Diminuir quantidade">−</button><span>${p.qty}</span><button data-qty="${key}" data-delta="1" aria-label="Aumentar quantidade">+</button></div></div><button type="button" class="remove-item" data-remove="${key}" aria-label="Remover ${p.name}"><i class="fa-solid fa-trash-can"></i></button></article>`;
            })
                .join("")
            : '<div class="empty-cart"><i class="fa-solid fa-bag-shopping"></i><h4>Sua sacola está leve.</h4><p>Encontre o par que vai acompanhar seus próximos passos.</p></div>';
        $("#cartFoot").style.display = count ? "block" : "none";
    }
    function openCart() {
        $("#cartDrawer").classList.add("active");
        $("#overlay").classList.add("active");
        $("#cartDrawer").setAttribute("aria-hidden", "false");
        document.body.classList.add("locked");
        $("#cartClose").focus();
    }
    function closeCart() {
        $("#cartDrawer").classList.remove("active");
        $("#overlay").classList.remove("active");
        $("#cartDrawer").setAttribute("aria-hidden", "true");
        document.body.classList.remove("locked");
    }
    function openSearch() {
        $("#searchModal").classList.add("active");
        document.body.classList.add("locked");
        setTimeout(() => $("#searchInput").focus(), 50);
        renderSearch("");
    }
    function closeSearch() {
        $("#searchModal").classList.remove("active");
        document.body.classList.remove("locked");
    }
    function renderSearch(q) {
        const term = q.trim().toLocaleLowerCase("pt-BR");
        if (!term) {
            $("#searchResults").innerHTML = "";
            return;
        }
        const results = products.filter((p) => `${p.name} ${p.desc} ${p.category}`
            .toLocaleLowerCase("pt-BR")
            .includes(term));
        $("#searchResults").innerHTML = results.length
            ? results
                .slice(0, 5)
                .map((p) => `<button class="search-result" data-search-product="${p.id}"><img src="${p.image}" alt="" onerror="this.style.display='none'"><span><strong>${p.name}</strong><small>${categoryNames[p.category]}</small></span><span class="price">${money(p.price)}</span></button>`)
                .join("")
            : '<p class="no-results">Não encontramos esse modelo. Tente outra busca.</p>';
    }
    function filterTo(filter) {
        activeFilter = filter;
        showAllProducts = true;
        $(".filter-btn.active")?.classList.remove("active");
        $$(".filter-btn").forEach((b) => b.classList.toggle("active", b.dataset.filter === filter));
        renderProducts();
        $("#colecao").scrollIntoView({ behavior: "smooth" });
    }
    function renderViewerRating(product) {
        if (!product)
            return;
        const reviews = productReviews.get(Number(product.id)) || [];
        const saved = Number(userRatings[product.id] || 0);
        const rating = getProductRating(product);
        const canEdit = !saved || editingReview;
        const stars = [1, 2, 3, 4, 5].map(n => `<button type="button" class="rating-star ${n <= saved ? "active" : ""}" data-rating-star="${n}" ${canEdit ? "" : "disabled"} aria-label="${n} ${n === 1 ? "estrela" : "estrelas"}" aria-pressed="${n <= saved}"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m12 2.8 2.85 5.78 6.38.93-4.62 4.5 1.09 6.35L12 17.36l-5.7 3 1.09-6.35-4.62-4.5 6.38-.93L12 2.8Z"/></svg></button>`).join("");
        $("#viewerRatingStars").innerHTML = stars;
        $("#viewerRatingValue").textContent = rating.average.toFixed(1);
        $("#viewerRatingHint").textContent = saved ? "Sua avaliação está salva na sua conta." : "Entre na sua conta e toque em uma estrela para avaliar";
        $("#viewerRatingBadge").textContent = saved ? "SUA AVALIAÇÃO" : "AVALIAÇÃO DOS CLIENTES";
        const comment = reviews.find(r => r.is_mine);
        const input = $("#viewerReviewComment");
        if (input && document.activeElement !== input)
            input.value = comment?.comment || "";
        const editButton = $("#viewerReviewEdit");
        if (editButton) editButton.hidden = !saved;
        const submitButton = $("#viewerReviewSubmit");
        if (submitButton) {
            submitButton.hidden = Boolean(saved && !editingReview);
            submitButton.textContent = saved ? "Salvar alterações" : "Enviar avaliação";
        }
        const editor = $("#viewerReviewComment")?.closest(".viewer-rating-editor");
        if (editor) editor.classList.toggle("is-review-readonly", Boolean(saved && !editingReview));
        const list = $("#viewerReviewsList");
        if (list)
            list.innerHTML = reviews.length ? reviews.map(r => {
                const date = r.created_at
                    ? new Date(r.created_at).toLocaleDateString("pt-BR")
                    : "";
                const starsText = "★".repeat(Number(r.rating)) + "☆".repeat(5 - Number(r.rating));
                return `<article class="viewer-review-item"><div class="viewer-review-head"><div class="viewer-review-author"><strong>${escapeHtml(r.author_name || "Cliente")}</strong><span class="viewer-review-stars">${starsText}</span></div><time>${date}</time></div><p>${escapeHtml(r.comment || "Avaliação sem comentário.")}</p></article>`;
            }).join("") : '<p class="viewer-reviews-empty">Este produto ainda não recebeu avaliações.</p>';
    }
    function escapeHtml(value) {
        return String(value).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
    }
    async function submitProductReview() {
        const productId = Number(viewerSelection.id);
        const rating = Number(userRatings[productId] || 0);
        if (!rating)
            return notify("Escolha de 1 a 5 estrelas antes de enviar.");
        const client = await getReviewClient();
        const { data: { session } = {} } = client ? await client.auth.getSession() : {};
        if (!session?.access_token) {
            notify("Entre na sua conta para publicar uma avaliação.");
            window.location.href = "minha-conta.html";
            return;
        }
        const button = $("#viewerReviewSubmit");
        button.disabled = true;
        try {
            const response = await fetch(`/api/products/${productId}/reviews`, {
                method: "POST",
                headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
                body: JSON.stringify({ rating, comment: $("#viewerReviewComment").value.trim() })
            });
            const result = await response.json();
            if (!response.ok)
                throw new Error(result.error || "Não foi possível salvar sua avaliação.");
            editingReview = false;
            notify("Sua avaliação foi atualizada com sucesso!");
            await loadProductReviews(productId);
        }
        catch (error) {
            notify(error.message);
        }
        finally {
            button.disabled = false;
        }
    }
    let viewerSelection = { id: null, colorIndex: 0, size: null };
    function renderViewerColors(product) {
        const holder = $("#viewerColors");
        if (!holder)
            return;
        holder.innerHTML = product.colors
            .map((color, index) => {
            const selected = index === viewerSelection.colorIndex;
            return `<button type="button" class="viewer-color-option ${selected ? "active" : ""}" data-viewer-color="${index}" aria-label="Cor ${color.name}" aria-pressed="${selected}"><span class="viewer-color-swatch" style="--swatch-color:${color.hex}"></span><span class="viewer-color-name">${color.name}</span></button>`;
        })
            .join("");
        $("#viewerColorCurrent").textContent =
            product.colors[viewerSelection.colorIndex]?.name || "Cor";
    }
    function selectViewerColor(index) {
        const product = products.find((item) => item.id === viewerSelection.id);
        if (!product || !product.colors[index])
            return;
        viewerSelection.colorIndex = index;
        const color = product.colors[index];
        const image = $("#viewerImage");
        image.src = color.image;
        image.alt = `${product.name} — ${color.name}`;
        $("#viewerColor").textContent = color.name;
        renderViewerColors(product);
    }
    function openProductViewer(id, colorIndex = 0) {
        const p = products.find((x) => x.id === Number(id));
        if (!p)
            return;
        const color = p.colors[colorIndex] || p.colors[0];
        editingReview = false;
        viewerSelection = {
            id: p.id,
            colorIndex: p.colors.indexOf(color),
            size: null,
        };
        const img = $("#viewerImage");
        img.src = color.image;
        img.alt = `${p.name} — ${color.name}`;
        $("#viewerName").textContent = p.name;
        $("#viewerColor").textContent = color.name;
        renderViewerColors(p);
        $("#viewerPrice").textContent = money(p.price);
        $("#viewerDescription").textContent = p.desc;
        renderViewerRating(p);
        loadProductReviews(p.id);
        $("#viewerSize").innerHTML = sizes
            .map((size) => `<button type="button" class="size-option" data-viewer-size="${size}" aria-pressed="false">${size}</button>`)
            .join("");
        $("#viewerSizeHint").textContent =
            "Escolha um tamanho para liberar a compra";
        $("#viewerAdd").disabled = false;
        $("#viewerAdd").dataset.productId = p.id;
        $("#productViewer").classList.add("active");
        $("#productViewer").setAttribute("aria-hidden", "false");
        document.body.classList.add("locked");
    }
    function closeProductViewer() {
        $("#productViewer").classList.remove("active");
        $("#productViewer").setAttribute("aria-hidden", "true");
        document.body.classList.remove("locked");
    }
    $("#productGrid").addEventListener("click", (e) => {
        const add = e.target.closest("[data-add]"), fav = e.target.closest("[data-favorite]"), view = e.target.closest("[data-view-product]"), color = e.target.closest("[data-color-index]");
        if (view) {
            const card = view.closest(".product-card"), active = card?.querySelector("[data-color-index].active");
            openProductViewer(view.dataset.viewProduct, Number(active?.dataset.colorIndex || 0));
            return;
        }
        if (color) {
            const card = color.closest(".product-card"), p = products.find((x) => x.id === Number(card?.dataset.id)), index = Number(color.dataset.colorIndex), selected = p?.colors[index], img = card?.querySelector("[data-product-image]");
            if (p && selected && img) {
                img.style.display = "";
                img.removeAttribute("srcset");
                img.src = selected.image;
                img.alt = `${p.name} — ${selected.name}`;
                img.dataset.selectedColorIndex = String(index);
                card.querySelector(".product-image")?.classList.remove("image-missing");
                card.querySelectorAll("[data-color-index]").forEach((b) => {
                    const active = Number(b.dataset.colorIndex) === index;
                    b.classList.toggle("active", active);
                    b.setAttribute("aria-pressed", String(active));
                });
            }
            return;
        }
        if (add) {
            const card = add.closest(".product-card"), active = card?.querySelector("[data-color-index].active");
            openProductViewer(add.dataset.add, Number(active?.dataset.colorIndex || 0));
            return;
        }
        if (fav) {
            const id = Number(fav.dataset.favorite), adding = !favorites.has(id);
            adding ? favorites.add(id) : favorites.delete(id);
            syncFavoriteWithAccount(id, adding);
            updateFavorites();
            renderProducts();
            notify(favorites.has(id)
                ? "Adicionado aos favoritos"
                : "Removido dos favoritos");
        }
    });
    $(".filters").addEventListener("click", (e) => {
        const b = e.target.closest("[data-filter]");
        if (!b)
            return;
        activeFilter = b.dataset.filter;
        showAllProducts = activeFilter !== "todos";
        $$(".filter-btn").forEach((x) => x.classList.toggle("active", x === b));
        renderProducts();
    });
    $("#showAll").addEventListener("click", () => {
        showAllProducts = !showAllProducts;
        favoritesOnly = false;
        activeFilter = "todos";
        $$(".filter-btn").forEach((b) => b.classList.toggle("active", b.dataset.filter === "todos"));
        renderProducts();
        $("#showAll").innerHTML = showAllProducts
            ? 'Mostrar menos <i class="fa-solid fa-arrow-up"></i>'
            : 'Explorar coleção completa <i class="fa-solid fa-arrow-right"></i>';
        if (!showAllProducts)
            $("#colecao").scrollIntoView({ behavior: "smooth" });
    });
    $("#cartOpen").addEventListener("click", openCart);
    $("#cartClose").addEventListener("click", closeCart);
    $("#overlay").addEventListener("click", closeCart);
    $("#cartBody").addEventListener("click", (e) => {
        const target = e.target, qty = target.closest?.("[data-qty]"), remove = target.closest?.("[data-remove]"), keyFor = (p) => `${p.id}-${Number(p.colorIndex ?? 0)}-${p.size ?? ""}`;
        if (remove) {
            e.preventDefault();
            e.stopPropagation();
            const key = String(remove.dataset.remove || ""), before = cart.length;
            cart = cart.filter((p) => keyFor(p) !== key);
            if (cart.length !== before) {
                updateCart();
                notify("Produto removido da sacola");
            }
            return;
        }
        if (qty) {
            e.preventDefault();
            const key = String(qty.dataset.qty || ""), item = cart.find((p) => keyFor(p) === key);
            if (item) {
                item.qty += Number(qty.dataset.delta);
                if (item.qty <= 0)
                    cart = cart.filter((p) => keyFor(p) !== key);
                updateCart();
            }
        }
    });
    document.addEventListener("pointerover", (e) => {
        const star = e.target.closest?.(".product-rating-stars .rating-star, .rating-stars .rating-star");
        if (!star || e.pointerType === "touch") return;
        const group = star.parentElement, stars = Array.from(group.children), index = stars.indexOf(star);
        stars.forEach((item, i) => item.classList.toggle("is-hovered", i <= index));
        if (group.id === "viewerRatingStars") {
            const value = Number(star.dataset.ratingStar);
            const labels = ["", "Ruim", "Regular", "Bom", "Muito bom", "Excelente"];
            $("#viewerRatingValue").textContent = `${value}.0`;
            $("#viewerRatingHint").textContent = `${labels[value]} · ${value}.0 de 5`;
        }
    });
    document.addEventListener("pointerout", (e) => {
        const group = e.target.closest?.(".product-rating-stars, .rating-stars");
        if (!group || group.contains(e.relatedTarget))
            return;
        group.querySelectorAll(".is-hovered").forEach((star) => star.classList.remove("is-hovered"));
        if (group.id === "viewerRatingStars" && viewerSelection) {
            const selected = Number(userRatings[viewerSelection.id] || 0);
            const rating = getProductRating(viewerSelection);
            $("#viewerRatingValue").textContent = selected ? `${selected}.0` : rating.average.toFixed(1);
            $("#viewerRatingHint").textContent = selected
                ? "Sua avaliação está salva na sua conta."
                : "Entre na sua conta e toque em uma estrela para avaliar";
        }
    });
    $("#viewerClose").addEventListener("click", closeProductViewer);
    $("#viewerReviewSubmit").addEventListener("click", submitProductReview);
    $("#viewerReviewEdit")?.addEventListener("click", () => {
        editingReview = true;
        const product = products.find((item) => Number(item.id) === Number(viewerSelection.id));
        const own = (productReviews.get(Number(viewerSelection.id)) || []).find((review) => review.is_mine);
        if (own) {
            userRatings[viewerSelection.id] = Number(own.rating);
            $("#viewerReviewComment").value = own.comment || "";
        }
        renderViewerRating(product);
        $("#viewerReviewComment")?.focus();
        $("#viewerReviewSubmit")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
    $("#productViewer").addEventListener("click", (e) => {
        if (e.target.matches("[data-viewer-close]"))
            closeProductViewer();
        const ratingButton = e.target.closest("[data-rating-star]");
        if (ratingButton) {
            const value = Number(ratingButton.dataset.ratingStar);
            userRatings[viewerSelection.id] = value;
            $$("#viewerRatingStars [data-rating-star]").forEach((star, index) => {
                star.classList.toggle("active", index < value);
                star.setAttribute("aria-pressed", String(index < value));
            });
            const labels = ["", "Ruim", "Regular", "Bom", "Muito bom", "Excelente"];
            $("#viewerRatingValue").textContent = `${value}.0`;
            $("#viewerRatingHint").textContent = `${labels[value]} · Nota selecionada: ${value}.0 de 5. Escreva um comentário opcional e envie.`;
            return;
        }
        const colorButton = e.target.closest("[data-viewer-color]");
        if (colorButton) {
            selectViewerColor(Number(colorButton.dataset.viewerColor));
            return;
        }
        const sizeButton = e.target.closest("[data-viewer-size]");
        if (sizeButton) {
            viewerSelection.size = Number(sizeButton.dataset.viewerSize);
            $$("[data-viewer-size]").forEach((b) => {
                const selected = b === sizeButton;
                b.classList.toggle("active", selected);
                b.setAttribute("aria-pressed", String(selected));
            });
            $("#viewerSizeHint").textContent =
                `Tamanho ${viewerSelection.size} selecionado`;
            $("#viewerAdd").disabled = false;
        }
    });
    $("#viewerAdd").addEventListener("click", () => {
        if (!viewerSelection.size) {
            $("#viewerSizeHint").textContent =
                "Selecione um tamanho acima para adicionar à sacola";
            $("#viewerSize").scrollIntoView({ behavior: "smooth", block: "center" });
            return;
        }
        addToCart(viewerSelection.id, viewerSelection.colorIndex, viewerSelection.size);
        closeProductViewer();
    });
    $("#checkoutBtn").addEventListener("click", () => {
        if (cart.length)
            window.location.href = "checkout.html";
    });
    $("#searchOpen").addEventListener("click", openSearch);
    $("#searchClose").addEventListener("click", closeSearch);
    $("#searchInput").addEventListener("input", (e) => renderSearch(e.target.value));
    $("#searchResults").addEventListener("click", (e) => {
        const result = e.target.closest("[data-search-product]");
        if (!result)
            return;
        const p = products.find((x) => x.id === Number(result.dataset.searchProduct));
        if (!p)
            return;
        closeSearch();
        activeFilter = "todos";
        showAllProducts = true;
        renderProducts();
        $("#colecao").scrollIntoView({ behavior: "smooth" });
        setTimeout(() => {
            const card = $(`.product-card[data-id="${p.id}"]`);
            card?.scrollIntoView({ behavior: "smooth", block: "center" });
            card?.animate([
                { transform: "scale(1)" },
                { transform: "scale(1.025)" },
                { transform: "scale(1)" },
            ], { duration: 450 });
        }, 350);
    });
    $("#favoritesJump").addEventListener("click", () => {
        if (!favorites.size) {
            notify("Toque no coração de um produto para favoritar");
            return;
        }
        favoritesOnly = !favoritesOnly;
        activeFilter = "todos";
        showAllProducts = true;
        renderProducts();
        $("#colecao").scrollIntoView({ behavior: "smooth" });
        notify(favoritesOnly
            ? `${favorites.size} produto(s) nos favoritos`
            : "Exibindo todos os produtos");
    });
    $$("[data-footer-filter]").forEach((a) => a.addEventListener("click", () => filterTo(a.dataset.footerFilter)));
    $("#newsletterForm").addEventListener("submit", (e) => {
        e.preventDefault();
        const email = $("#emailInput").value.trim();
        if (!email)
            return;
        notify("Cadastro demonstrativo recebido. Conecte sua API para salvar.");
        e.target.reset();
    });
    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
            closeCart();
            closeSearch();
            closeProductViewer();
        }
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
            e.preventDefault();
            openSearch();
        }
    });
    const observer = new IntersectionObserver((entries) => entries.forEach((entry) => {
        if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            observer.unobserve(entry.target);
        }
    }), { threshold: 0.12 });
    $$(".reveal").forEach((el) => observer.observe(el));
    $("#year").textContent = new Date().getFullYear();
    const scrollDiscover = $("#scrollDiscover"), backToTop = $("#backToTop"), reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    scrollDiscover?.addEventListener("click", () => {
        const target = $(".ticker");
        if (!target)
            return;
        const top = target.getBoundingClientRect().top + window.scrollY;
        window.scrollTo({
            top: Math.max(0, top),
            behavior: reducedMotion.matches ? "auto" : "smooth",
        });
    });
    const updateBackToTop = () => backToTop?.classList.toggle("is-visible", window.scrollY > 320);
    window.addEventListener("scroll", updateBackToTop, { passive: true });
    backToTop?.addEventListener("click", () => window.scrollTo({
        top: 0,
        behavior: reducedMotion.matches ? "auto" : "smooth",
    }));
    updateBackToTop();
    renderProducts();
    updateCart();
    updateFavorites();
    hydrateAccountFavorites();
    loadAllProductReviews();
    fetch("/api/products", {
        headers: { Accept: "application/json" },
        cache: "no-store",
    })
        .then((r) => r.ok ? r.json() : Promise.reject(new Error("Catálogo indisponível")))
        .then((remoteProducts) => {
        const categoryMap = {
            "Dia a dia": "dia-a-dia",
            Caminhada: "caminhada",
            Performance: "performance",
        };
        remoteProducts.forEach((remote) => {
            const local = products.find((p) => p.id === Number(remote.id));
            if (!local)
                return;
            local.name = remote.name || local.name;
            local.price = Number(remote.price);
            local.stock = Number(remote.stock || 0);
            local.category =
                categoryMap[remote.category] || remote.category || local.category;
            if (remote.image && /^https:\/\//i.test(remote.image)) {
                local.image = remote.image;
                local.colors[0] = { ...local.colors[0], image: remote.image };
            }
        });
        cart = readCart();
        renderProducts();
        updateCart();
    })
        .catch(() => { });
    const requestedProduct = Number(new URLSearchParams(location.search).get("produto"));
    if (requestedProduct && products.some((product) => product.id === requestedProduct)) {
        activeFilter = "todos";
        showAllProducts = true;
        renderProducts();
        const card = $(`.product-card[data-id="${requestedProduct}"]`);
        card?.scrollIntoView({ behavior: "smooth", block: "center" });
        const activeColor = Number(card?.querySelector("[data-color-index].active")?.dataset.colorIndex || 0);
        openProductViewer(requestedProduct, activeColor);
        history.replaceState({}, "", location.pathname + location.hash);
    }
})();

