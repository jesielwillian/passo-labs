(() => {
  "use strict";
  const catalog = [
    {
      id: 1,
      name: "Breeze Knit",
      category: "Dia a dia",
      label: "Leve",
      price: 229.9,
      oldPrice: null,
      desc: "Respirabilidade para acompanhar sua rotina.",
      details:
        "O Breeze Knit combina cabedal respirável e construção leve para uma experiência confortável ao longo do dia. Uma escolha versátil para deslocamentos, passeios e momentos de movimento.",
      colors: [
        ["Vermelho", "#e51f2a", "tenis-01.webp"],
        ["Amarelo", "#f4d51d", "tenis-02.webp"],
        ["Cinza", "#8d9197", "tenis-03.webp"],
      ],
      folder: "breeze-knit",
    },
    {
      id: 2,
      name: "Cloud Walk",
      category: "Caminhada",
      label: "Conforto extra",
      price: 319.9,
      oldPrice: null,
      desc: "Amortecimento macio para caminhadas mais confortáveis.",
      details:
        "Pensado para caminhadas e uso prolongado, o Cloud Walk prioriza uma pisada macia e uma sensação de conforto consistente. Seu visual discreto combina com diferentes momentos da rotina.",
      colors: [
        ["Preto", "#171918", "tenis-04.webp"],
        ["Azul", "#1752aa", "tenis-05.webp"],
        ["Branco", "#f4f4f1", "tenis-06.webp"],
      ],
      folder: "cloud-walk",
    },
    {
      id: 3,
      name: "Daily Ease",
      category: "Dia a dia",
      label: "Favorito",
      price: 269.9,
      oldPrice: 299.9,
      desc: "Seu companheiro para todos os dias.",
      details:
        "O Daily Ease foi pensado para acompanhar uma rotina dinâmica. O conjunto de cores e o desenho versátil fazem dele uma opção prática para combinar conforto e estilo casual.",
      colors: [
        ["Rosa", "#ef3d9c", "tenis-07.webp"],
        ["Branco", "#f7f7f4", "tenis-08.webp"],
        ["Amarelo", "#f2cf19", "tenis-09.webp"],
      ],
      folder: "daily-ease",
    },
    {
      id: 4,
      name: "Move Air",
      category: "Caminhada",
      label: "Mais vendido",
      price: 279.9,
      oldPrice: 329.9,
      desc: "Leveza para ir além.",
      details:
        "O Move Air equilibra leveza e versatilidade para acompanhar caminhadas, deslocamentos e atividades do cotidiano. Uma opção para quem procura liberdade de movimento.",
      colors: [
        ["Laranja", "#f47716", "tenis-10.webp"],
        ["Azul", "#1256c5", "tenis-11.webp"],
        ["Vermelho", "#e31d2b", "tenis-12.webp"],
      ],
      folder: "move-air",
    },
    {
      id: 5,
      name: "Pace Pro",
      category: "Performance",
      label: "Performance",
      price: 389.9,
      oldPrice: null,
      desc: "Energia para cada meta.",
      details:
        "O Pace Pro integra a linha de performance da PASSO LABS. Seu visual esportivo foi pensado para quem busca um tênis versátil para treinos e atividades com mais intensidade.",
      colors: [
        ["Roxo", "#6f19d8", "tenis-13.webp"],
        ["Caramelo", "#b9855e", "tenis-14.webp"],
        ["Lima", "#8ee900", "tenis-15.webp"],
      ],
      folder: "pace-pro",
    },
    {
      id: 6,
      name: "Terra Move",
      category: "Performance",
      label: "Edição especial",
      price: 339.9,
      oldPrice: null,
      desc: "Feito para novos caminhos.",
      details:
        "O Terra Move traz uma proposta versátil para explorar novos caminhos. Um modelo da linha performance com identidade visual marcante e opções de cores para diferentes estilos.",
      colors: [
        ["Branco", "#f4f4f2", "tenis-16.webp"],
        ["Preto", "#151716", "tenis-17.webp"],
        ["Vermelho", "#df1e2b", "tenis-18.webp"],
      ],
      folder: "terra-move",
    },
    {
      id: 7,
      name: "Trail Flex",
      category: "Performance",
      label: "Versátil",
      price: 359.9,
      oldPrice: 399.9,
      desc: "Aderência e estabilidade para novos percursos.",
      details:
        "O Trail Flex foi concebido para uma proposta mais aventureira. Seu posicionamento combina versatilidade, aderência e estabilidade para acompanhar diferentes percursos.",
      colors: [
        ["Lima", "#9cf000", "tenis-19.webp"],
        ["Azul", "#078cf2", "tenis-20.webp"],
        ["Rosa", "#f00c8c", "tenis-21.webp"],
      ],
      folder: "trail-flex",
    },
    {
      id: 8,
      name: "Urban Flow",
      category: "Dia a dia",
      label: "Novo",
      price: 249.9,
      oldPrice: null,
      desc: "Do parque à cidade.",
      details:
        "O Urban Flow transita entre momentos casuais e atividades leves. Uma proposta urbana, com cores expressivas e visual fácil de combinar.",
      colors: [
        ["Amarelo", "#f0cc12", "tenis-22.webp"],
        ["Roxo", "#6b20d9", "tenis-23.webp"],
        ["Verde", "#59f000", "tenis-24.webp"],
      ],
      folder: "urban-flow",
    },
  ];
  const $ = (id) => document.getElementById(id);
  const money = (value) =>
    Number(value || 0).toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
    });
  const imagePath = (product, color) =>
    `assets/images/produtos/${product.folder}/${color}`;
  const productId = Number(new URLSearchParams(location.search).get("id"));
  let product = catalog.find((item) => item.id === productId);
  let colorIndex = 0;
  let selectedSize = null;
  let stock = null;
  let variantInventory = [];
  let variantsManaged = false;
  let toastTimer;
  const showToast = (message) => {
    const toast = $("toast");
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2800);
  };
  const getFavorites = () => {
    try {
      const value = JSON.parse(localStorage.getItem("passo:favorites") || "[]");
      return Array.isArray(value) ? value.map(Number) : [];
    } catch {
      return [];
    }
  };
  const setFavoriteState = () => {
    const active = getFavorites().includes(product.id);
    $("favoriteButton").classList.toggle("active", active);
    $("favoriteButton").innerHTML =
      `<i class="${active ? "fa-solid" : "fa-regular"} fa-heart"></i>`;
    $("favoriteButton").setAttribute(
      "aria-label",
      active ? "Remover dos favoritos" : "Adicionar aos favoritos",
    );
  };
  const currentColor = () => product.colors[colorIndex];
  function renderGallery() {
    const color = currentColor();
    const path = imagePath(product, color[2]);
    $("mainImage").src = path;
    $("mainImage").alt = `${product.name} — ${color[0]}`;
    $("selectedColorName").textContent = color[0];
    $("thumbnails").innerHTML = product.colors
      .map(
        (item, index) =>
          `<button class="pd-thumb" type="button" data-thumb="${index}" aria-label="Ver ${item[0]}" aria-pressed="${index === colorIndex}"><img src="${imagePath(product, item[2])}" alt=""></button>`,
      )
      .join("");
    $("colorOptions").innerHTML = product.colors
      .map(
        (item, index) =>
          `<button class="pd-color" type="button" data-color="${index}" aria-label="Cor ${item[0]}" aria-pressed="${index === colorIndex}" style="--swatch:${item[1]}"><span></span></button>`,
      )
      .join("");
  }
  function renderSizes() {
    const sizes = [34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44];
    const available = (size) =>
      !variantsManaged ||
      variantInventory.some(
        (variant) =>
          variant.colorIndex === colorIndex &&
          variant.size === size &&
          variant.stock > 0,
      );
    if (selectedSize && !available(selectedSize)) selectedSize = null;
    $("sizeOptions").innerHTML = sizes
      .map((size) => {
        const inStock = available(size);
        return `<button class="pd-size" type="button" data-size="${size}" aria-pressed="${selectedSize === size}" ${inStock ? "" : 'disabled aria-label="Tamanho ${size} indisponível"'}>${size}</button>`;
      })
      .join("");
  }
  async function loadVariantInventory() {
    try {
      const response = await fetch(`/api/products/${product.id}/variants`, {
        headers: { Accept: "application/json" },
      });
      if (!response.ok) return;
      const result = await response.json();
      variantsManaged = Boolean(result.managed);
      variantInventory = Array.isArray(result.variants) ? result.variants : [];
      renderSizes();
      if (variantsManaged) {
        const total = variantInventory.reduce(
          (sum, variant) => sum + Math.max(0, Number(variant.stock) || 0),
          0,
        );
        $("stockStatus").textContent =
          total > 0
            ? `${total} unidade(s) disponíveis nas variações`
            : "Sem estoque nas variações cadastradas";
        $("addToCart").disabled = total === 0;
      }
    } catch {
      /* O checkout mantém a validação autoritativa do estoque. */
    }
  }
  function renderRelated() {
    const related = catalog
      .filter(
        (item) => item.id !== product.id && item.category === product.category,
      )
      .concat(
        catalog.filter(
          (item) =>
            item.id !== product.id && item.category !== product.category,
        ),
      )
      .slice(0, 4);
    $("relatedGrid").innerHTML = related
      .map(
        (item) =>
          `<a class="pd-related-card" href="produto.html?id=${item.id}"><img src="${imagePath(item, item.colors[0][2])}" alt="Tênis ${item.name}" loading="lazy"><small>${item.category}</small><strong>${item.name}</strong><span>${money(item.price)}</span></a>`,
      )
      .join("");
    $("relatedSection").hidden = false;
  }
  async function loadCatalogData() {
    try {
      const response = await fetch("/api/products", {
        headers: { Accept: "application/json" },
      });
      if (!response.ok) return;
      const remote = (await response.json()).find(
        (item) => Number(item.id) === product.id,
      );
      if (!remote) return;
      if (Number.isFinite(Number(remote.price)) && Number(remote.price) > 0)
        product.price = Number(remote.price);
      if (Number.isFinite(Number(remote.stock))) stock = Number(remote.stock);
      if (remote.name) product.name = String(remote.name);
      $("productPrice").textContent = money(product.price);
      if (!variantsManaged) {
        $("stockStatus").textContent =
          stock === null
            ? "Consulte a disponibilidade no checkout."
            : stock > 0
              ? `${stock} unidade(s) disponível(is) no estoque geral`
              : "Produto temporariamente indisponível";
        $("addToCart").disabled = stock === 0;
      }
    } catch {
      /* O catálogo local mantém a página navegável quando a API não está disponível. */
    }
  }
  async function loadReviews() {
    try {
      const response = await fetch(`/api/products/${product.id}/reviews`, {
        headers: { Accept: "application/json" },
      });
      if (!response.ok) return;
      const { reviews = [] } = await response.json();
      $("reviewsSection").hidden = false;
      const average = reviews.length
        ? reviews.reduce((sum, item) => sum + Number(item.rating || 0), 0) /
          reviews.length
        : 0;
      $("productRating").innerHTML =
        `<span>${"★".repeat(Math.round(average))}${"☆".repeat(5 - Math.round(average))}</span><small>${reviews.length ? `${average.toFixed(1)} · ${reviews.length} avaliação(ões)` : "Ainda sem avaliações"}</small>`;
      $("reviewSummary").textContent = reviews.length
        ? `${average.toFixed(1)} de 5 · ${reviews.length} avaliações`
        : "Seja a primeira pessoa a avaliar";
      $("reviewsList").innerHTML = reviews.length
        ? reviews
            .slice(0, 6)
            .map(
              (review) =>
                `<article class="pd-review"><strong>${escapeHtml(review.author_name || "Cliente PASSO")}</strong><span>${"★".repeat(Number(review.rating) || 0)}${"☆".repeat(5 - (Number(review.rating) || 0))}</span><p>${escapeHtml(review.comment || "Compra verificada.")}</p></article>`,
            )
            .join("")
        : "<p class='pd-review-note'>Este produto ainda não recebeu avaliações.</p>";
    } catch {
      /* Avaliações são complementares e não bloqueiam a compra. */
    }
  }
  function escapeHtml(value) {
    return String(value).replace(
      /[&<>"']/g,
      (char) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[char],
    );
  }
  function addToCart() {
    if (!selectedSize) {
      $("sizeError").textContent = "Selecione uma numeração para continuar.";
      $("sizeOptions").scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    if (variantsManaged) {
      const variant = variantInventory.find(
        (item) => item.colorIndex === colorIndex && item.size === selectedSize,
      );
      if (!variant || variant.stock < 1) {
        showToast("Esta combinação está sem estoque.");
        return;
      }
    } else if (stock === 0) {
      showToast("Produto sem estoque no momento.");
      return;
    }
    let cart = [];
    try {
      const parsed = JSON.parse(localStorage.getItem("passo:cart") || "[]");
      cart = Array.isArray(parsed) ? parsed : [];
    } catch {
      cart = [];
    }
    const item = cart.find(
      (entry) =>
        Number(entry.id) === product.id &&
        Number(entry.colorIndex) === colorIndex &&
        Number(entry.size) === selectedSize,
    );
    if (item) item.qty = Math.min(99, Number(item.qty || 0) + 1);
    else cart.push({ id: product.id, qty: 1, colorIndex, size: selectedSize });
    localStorage.setItem("passo:cart", JSON.stringify(cart));
    localStorage.setItem("passo:cart-version", "2");
    showToast(
      `${product.name} · ${currentColor()[0]} · ${selectedSize} adicionado à sacola`,
    );
  }
  function init() {
    if (!product) {
      $("productState").textContent =
        "Produto não encontrado. Volte à coleção para escolher outro modelo.";
      return;
    }
    $("productState").hidden = true;
    $("productContent").hidden = false;
    document.title = `${product.name} | PASSO LABS`;
    $("breadcrumbProduct").textContent = product.name;
    $("productTag").textContent = product.label;
    $("productCategory").textContent =
      `PASSO LABS / ${product.category.toUpperCase()}`;
    $("productName").textContent = product.name;
    $("productDescription").textContent = product.desc;
    $("longDescription").textContent = product.details;
    $("productPrice").textContent = money(product.price);
    if (product.oldPrice) {
      $("productOldPrice").textContent = money(product.oldPrice);
      $("productOldPrice").hidden = false;
    }
    $("stockStatus").textContent = "Consulte a disponibilidade no checkout.";
    renderGallery();
    renderSizes();
    renderRelated();
    setFavoriteState();
    const viewed = (() => {
      try {
        return JSON.parse(
          localStorage.getItem("passo:recently-viewed") || "[]",
        );
      } catch {
        return [];
      }
    })();
    localStorage.setItem(
      "passo:recently-viewed",
      JSON.stringify(
        [product.id, ...viewed.filter((id) => Number(id) !== product.id)].slice(
          0,
          8,
        ),
      ),
    );
    $("thumbnails").addEventListener("click", (event) => {
      const button = event.target.closest("[data-thumb]");
      if (!button) return;
      colorIndex = Number(button.dataset.thumb);
      renderGallery();
    });
    $("colorOptions").addEventListener("click", (event) => {
      const button = event.target.closest("[data-color]");
      if (!button) return;
      colorIndex = Number(button.dataset.color);
      selectedSize = null;
      renderGallery();
      renderSizes();
    });
    $("sizeOptions").addEventListener("click", (event) => {
      const button = event.target.closest("[data-size]");
      if (!button) return;
      selectedSize = Number(button.dataset.size);
      $("sizeError").textContent = "";
      renderSizes();
    });
    $("favoriteButton").addEventListener("click", () => {
      const favorites = getFavorites();
      const next = favorites.includes(product.id)
        ? favorites.filter((id) => id !== product.id)
        : [...favorites, product.id];
      localStorage.setItem("passo:favorites", JSON.stringify(next));
      setFavoriteState();
      showToast(
        next.includes(product.id)
          ? "Produto adicionado aos favoritos."
          : "Produto removido dos favoritos.",
      );
    });
    $("addToCart").addEventListener("click", addToCart);
    loadCatalogData().finally(() => {
      const offer = {
        "@type": "Offer",
        price: product.price.toFixed(2),
        priceCurrency: "BRL",
        url: location.href,
      };
      if (stock !== null)
        offer.availability =
          stock > 0
            ? "https://schema.org/InStock"
            : "https://schema.org/OutOfStock";
      const structuredData = {
        "@context": "https://schema.org",
        "@type": "Product",
        name: product.name,
        description: product.desc,
        image: product.colors.map(
          (color) => new URL(imagePath(product, color[2]), location.href).href,
        ),
        brand: { "@type": "Brand", name: "PASSO LABS" },
        offers: offer,
      };
      const script = document.createElement("script");
      script.type = "application/ld+json";
      script.textContent = JSON.stringify(structuredData);
      document.head.append(script);
    });
    loadReviews();
    loadVariantInventory();
  }
  init();
})();
