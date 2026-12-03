/* ============================================================================
   Closet By Manu — Interatividade, Motion, Sacola Persistente & Cache Silencioso
   ============================================================================ */

const MANU_CONFIG = {
  storeName: "Closet By Manu",
  instagram: "@Closet.Manu",
  whatsappNumber: "5592994334600",
  displayPhone: "(92) 99433-4600",
  looks: [
    {
      id: 1,
      category: "Réveillon",
      tag: "RÉVEILLON • DESTAQUE",
      name: "Conjunto Saia Midi & Cropped Off-White",
      price: 149.90,
      sizes: ["P", "M", "G"],
      image: "https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=700&q=80",
      desc: "Conjunto sofisticado em tecido texturizado leve com caimento impecável para a virada."
    },
    {
      id: 2,
      category: "Natal",
      tag: "NATAL • MAIS PEDIDO",
      name: "Vestido Drapeado Cereja Festas",
      price: 134.90,
      sizes: ["P", "M", "G"],
      image: "https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=700&q=80",
      desc: "Modelagem que valoriza a cintura com detalhe drapeado frontal e alças reguláveis."
    },
    {
      id: 3,
      category: "Conjuntos",
      tag: "CONJUNTO ALFAIATARIA",
      name: "Conjunto Colete & Short Alfaiataria",
      price: 159.90,
      sizes: ["P", "M", "G", "GG"],
      image: "https://images.unsplash.com/photo-1581044777550-4cfa60707c03?auto=format&fit=crop&w=700&q=80",
      desc: "Versátil para usar junto nas festas ou combinar separado no dia a dia."
    },
    {
      id: 4,
      category: "Presentes",
      tag: "PRESENTE ATÉ R$ 99",
      name: "Body Renda Delicada + Cinto Fino",
      price: 89.90,
      sizes: ["P", "M", "G"],
      image: "https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=700&q=80",
      desc: "Opção certeira para presentear no amigo oculto ou montar produções noturnas."
    },
    {
      id: 5,
      category: "Réveillon",
      tag: "BRILHO SUAVE",
      name: "Vestido Longo Fenda Champanhe",
      price: 179.90,
      sizes: ["M", "G"],
      image: "https://images.unsplash.com/photo-1566174053879-31528523f8ae?auto=format&fit=crop&w=700&q=80",
      desc: "Fluidez e elegância para festas de fim de ano, formaturas e celebrações."
    },
    {
      id: 6,
      category: "Natal",
      tag: "EDIÇÃO LIMITADA",
      name: "Macaquinho Laço Frontal Esmeralda",
      price: 129.90,
      sizes: ["P", "M", "G"],
      image: "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=700&q=80",
      desc: "Conforto e estilo em uma peça única fresca para o clima de Manaus."
    },
    {
      id: 7,
      category: "Conjuntos",
      tag: "TREND DEZEMBRO",
      name: "Conjunto Pantalona & Top Faixa",
      price: 164.90,
      sizes: ["P", "M", "G"],
      image: "https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=700&q=80",
      desc: "Calça pantalona de cintura alta com movimento leve e acabamento premium."
    },
    {
      id: 8,
      category: "Presentes",
      tag: "KIT PRESENTE",
      name: "T-Shirt Bordada + Clutch Festas",
      price: 94.90,
      sizes: ["P", "M", "G", "GG"],
      image: "https://images.unsplash.com/photo-1485968579580-b6d095142e6e?auto=format&fit=crop&w=700&q=80",
      desc: "Acompanha embalagem especial da Closet By Manu pronta para presente."
    }
  ]
};

const BAG_STORAGE_KEY = "closet_manu_bag_v1";
const CACHE_META_KEY = "closet_manu_cache_v1";
const CACHE_BUCKET = "closet-manu-static-v1";

const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

let currentCategory = "Todos";
let chosenSizes = {};
let bagItems = loadBag();
let selectedService = "Reservar para Retirar na Loja";
let activeModalLook = null;

function formatBRL(v) {
  return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function loadBag() {
  try {
    const raw = localStorage.getItem(BAG_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveBag() {
  try {
    localStorage.setItem(BAG_STORAGE_KEY, JSON.stringify(bagItems));
  } catch {
    // Ignore storage quota errors
  }
}

/* --------------------------------------------------------------------------
   1. Scroll Progress, Glasmorfismo no Header & Parallax GPU (rAF)
   -------------------------------------------------------------------------- */
function initScrollEffects() {
  const header = document.getElementById("site-header");
  const progressBar = document.getElementById("scroll-progress");
  const parallaxEls = Array.from(document.querySelectorAll("[data-parallax]"));

  let ticking = false;

  const updateOnScroll = () => {
    const y = window.scrollY || window.pageYOffset || 0;

    if (header) {
      header.classList.toggle("is-scrolled", y > 20);
    }

    if (progressBar) {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const ratio = Math.min(1, Math.max(0, y / maxScroll));
      progressBar.style.transform = `scaleX(${ratio})`;
    }

    if (!prefersReducedMotion && parallaxEls.length > 0) {
      parallaxEls.forEach((el) => {
        const speed = Number(el.getAttribute("data-parallax")) || 0;
        const offset = Math.round(y * speed * 100) / 100;
        el.style.transform = `translate3d(0, ${offset}px, 0)`;
      });
    }

    ticking = false;
  };

  window.addEventListener("scroll", () => {
    if (!ticking) {
      window.requestAnimationFrame(updateOnScroll);
      ticking = true;
    }
  }, { passive: true });

  updateOnScroll();
}

/* --------------------------------------------------------------------------
   2. IntersectionObserver Staggered Reveal
   -------------------------------------------------------------------------- */
function initRevealObserver(root = document) {
  const targets = root.querySelectorAll("[data-reveal]");
  if (targets.length === 0) return;

  if (prefersReducedMotion || !("IntersectionObserver" in window)) {
    targets.forEach((el) => el.classList.add("is-visible"));
    return;
  }

  const observer = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          obs.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.1, rootMargin: "0px 0px -32px 0px" }
  );

  targets.forEach((el) => observer.observe(el));
}

/* --------------------------------------------------------------------------
   3. Hero Ken Burns Crossfade
   -------------------------------------------------------------------------- */
function initHeroKenBurns() {
  const slides = Array.from(document.querySelectorAll(".hero-slide"));
  if (slides.length <= 1 || prefersReducedMotion) return;

  let activeIdx = 0;
  window.setInterval(() => {
    slides[activeIdx].classList.remove("is-active");
    activeIdx = (activeIdx + 1) % slides.length;
    slides[activeIdx].classList.add("is-active");
  }, 6500);
}

/* --------------------------------------------------------------------------
   4. Menu Hambúrguer Acessível (Mobile)
   -------------------------------------------------------------------------- */
function initMobileMenu() {
  const btn = document.getElementById("mobile-menu-btn");
  const drawer = document.getElementById("mobile-nav-drawer");
  if (!btn || !drawer) return;

  const setOpen = (isOpen) => {
    btn.setAttribute("aria-expanded", String(isOpen));
    btn.setAttribute("aria-label", isOpen ? "Fechar menu de navegação" : "Abrir menu de navegação");
    drawer.classList.toggle("hidden", !isOpen);
  };

  btn.addEventListener("click", () => {
    const currentlyOpen = btn.getAttribute("aria-expanded") === "true";
    setOpen(!currentlyOpen);
  });

  drawer.querySelectorAll(".mobile-nav-link").forEach((link) => {
    link.addEventListener("click", () => setOpen(false));
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && btn.getAttribute("aria-expanded") === "true") {
      setOpen(false);
      btn.focus();
    }
  });
}

/* --------------------------------------------------------------------------
   5. Renderização de Cards com Bordas Animadas & Catálogo
   -------------------------------------------------------------------------- */
function buildLookCard(look, index) {
  if (!chosenSizes[look.id]) chosenSizes[look.id] = look.sizes[0];

  const tile = document.createElement("article");
  tile.className = "animated-border-card lookbook-tile";
  tile.setAttribute("data-reveal", "");
  tile.style.transitionDelay = `${(index % 4) * 70}ms`;

  const sizeChips = look.sizes
    .map((sz) => {
      const active = chosenSizes[look.id] === sz;
      return `
        <button
          type="button"
          data-id="${look.id}"
          data-sz="${sz}"
          aria-label="Selecionar tamanho ${sz} para ${look.name}"
          class="tile-size-btn touch-target w-11 h-11 rounded-xl border border-manuLine font-mono text-xs font-bold transition cursor-pointer ${
            active ? "size-chip-active" : "bg-manuStone text-manuBlack hover:border-manuBlack"
          }"
        >
          ${sz}
        </button>
      `;
    })
    .join("");

  tile.innerHTML = `
    <div class="animated-border-inner overflow-hidden flex flex-col justify-between">
      <div>
        <button
          type="button"
          data-look-id="${look.id}"
          aria-label="Ampliar detalhes de ${look.name}"
          class="open-modal-trigger relative w-full aspect-[3/3.6] bg-manuStone overflow-hidden cursor-pointer block text-left"
        >
          <img
            src="${look.image}"
            alt="${look.name} — ${look.category} Closet By Manu"
            loading="lazy"
            onerror="this.onerror=null;this.src='https://placehold.co/600x720/F4F3F1/0B0B0C?text=CLOSET+BY+MANU';"
            class="w-full h-full object-cover"
          />
          <span class="absolute top-3 left-3 bg-white/95 backdrop-blur-xs text-manuBlack font-mono text-[10px] font-bold uppercase px-2.5 py-1 rounded-lg">
            ${look.tag}
          </span>
          <span class="absolute bottom-3 right-3 bg-manuBlack/85 text-white font-mono text-[10px] font-bold uppercase px-2.5 py-1 rounded-lg">
            Ampliar +
          </span>
        </button>

        <div class="p-4 pb-2">
          <h3 class="font-display font-bold text-lg text-manuBlack leading-snug">
            ${look.name}
          </h3>
          <p class="font-mono font-extrabold text-base text-manuAccent mt-1">
            ${formatBRL(look.price)}
          </p>
        </div>
      </div>

      <div class="p-4 pt-2 space-y-3">
        <div class="flex items-center justify-between gap-2">
          <span class="font-mono text-[10px] font-bold uppercase text-stone-500">TAM:</span>
          <div class="flex flex-wrap gap-1.5">${sizeChips}</div>
        </div>

        <button
          type="button"
          data-reserve-id="${look.id}"
          class="tile-reserve-btn touch-target w-full rounded-xl bg-manuBlack hover:bg-manuAccent text-white font-bold text-xs uppercase tracking-wider py-3 px-4 transition cursor-pointer"
        >
          + Reservar (${chosenSizes[look.id]})
        </button>
      </div>
    </div>
  `;

  return tile;
}

function bindCardEvents(container) {
  container.querySelectorAll(".tile-size-btn").forEach((b) => {
    b.addEventListener("click", () => {
      const id = Number(b.getAttribute("data-id"));
      chosenSizes[id] = b.getAttribute("data-sz");
      renderCurrentGrid();
    });
  });

  container.querySelectorAll(".tile-reserve-btn").forEach((b) => {
    b.addEventListener("click", () => {
      const id = Number(b.getAttribute("data-reserve-id"));
      addLookToBag(id, chosenSizes[id]);
    });
  });

  container.querySelectorAll(".open-modal-trigger").forEach((el) => {
    el.addEventListener("click", () => {
      const id = Number(el.getAttribute("data-look-id"));
      openQuickView(id);
    });
  });
}

function renderCategoryBar() {
  const categoryBar = document.getElementById("category-bar");
  if (!categoryBar) return;

  const categories = ["Todos", ...new Set(MANU_CONFIG.looks.map((l) => l.category))];
  categoryBar.innerHTML = "";

  categories.forEach((cat) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `touch-target shrink-0 whitespace-nowrap rounded-xl border border-manuLine px-4 sm:px-5 py-2.5 text-xs font-bold uppercase tracking-wider transition cursor-pointer ${
      currentCategory === cat ? "pill-active" : "bg-manuStone text-manuBlack hover:border-manuBlack"
    }`;
    btn.textContent = cat === "Todos" ? "Todos os Looks" : cat;
    btn.addEventListener("click", () => {
      currentCategory = cat;
      renderCategoryBar();
      renderCurrentGrid();
    });
    categoryBar.appendChild(btn);
  });
}

function renderCurrentGrid() {
  const featuredGrid = document.getElementById("featured-grid");
  const lookbookGrid = document.getElementById("lookbook-grid");

  if (featuredGrid) {
    featuredGrid.innerHTML = "";
    MANU_CONFIG.looks.slice(0, 4).forEach((look, idx) => {
      featuredGrid.appendChild(buildLookCard(look, idx));
    });
    bindCardEvents(featuredGrid);
    initRevealObserver(featuredGrid);
  }

  if (lookbookGrid) {
    const list =
      currentCategory === "Todos"
        ? MANU_CONFIG.looks
        : MANU_CONFIG.looks.filter((l) => l.category === currentCategory);

    lookbookGrid.innerHTML = "";
    list.forEach((look, idx) => {
      lookbookGrid.appendChild(buildLookCard(look, idx));
    });
    bindCardEvents(lookbookGrid);
    initRevealObserver(lookbookGrid);
  }
}

/* --------------------------------------------------------------------------
   6. Sacola & Checkout WhatsApp
   -------------------------------------------------------------------------- */
function addLookToBag(id, size) {
  const look = MANU_CONFIG.looks.find((l) => l.id === id);
  if (!look) return;

  const existing = bagItems.find((item) => item.id === id && item.size === size);
  if (existing) {
    existing.qty += 1;
  } else {
    bagItems.push({ id: look.id, name: look.name, size, price: look.price, qty: 1 });
  }

  saveBag();
  renderBag();

  const provadorEl = document.getElementById("provador");
  if (provadorEl) {
    provadorEl.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth" });
  }
}

function renderBag() {
  const listEl = document.getElementById("bag-list");
  const totalEl = document.getElementById("bag-total-price");
  const badgeEl = document.getElementById("nav-bag-badge");
  const mobileLabel = document.getElementById("mobile-bag-label");
  const mobileVal = document.getElementById("mobile-bag-value");
  const clearBtn = document.getElementById("clear-bag-btn");

  const count = bagItems.reduce((s, i) => s + i.qty, 0);
  const total = bagItems.reduce((s, i) => s + i.price * i.qty, 0);

  if (badgeEl) badgeEl.textContent = String(count);
  if (mobileLabel) mobileLabel.textContent = `${count} ${count === 1 ? "PEÇA" : "PEÇAS"} NA SACOLA`;
  if (totalEl) totalEl.textContent = formatBRL(total);
  if (mobileVal) mobileVal.textContent = formatBRL(total);

  if (!listEl || !clearBtn) return;

  if (bagItems.length === 0) {
    clearBtn.classList.add("hidden");
    listEl.innerHTML = `<div class="rounded-2xl border border-white/15 bg-white/5 p-4 text-sm text-stone-300">Sua sacola está vazia. Toque em <strong>"+ Reservar"</strong> em qualquer look acima.</div>`;
    return;
  }

  clearBtn.classList.remove("hidden");
  listEl.innerHTML = "";
  bagItems.forEach((item, idx) => {
    const div = document.createElement("div");
    div.className = "rounded-2xl border border-white/15 bg-white/10 p-3.5 flex items-center justify-between gap-3";
    div.innerHTML = `
      <div>
        <span class="font-bold text-sm text-white block">${item.qty}x ${item.name}</span>
        <span class="font-mono text-xs text-pink-300">Tam: ${item.size} • ${formatBRL(item.price * item.qty)}</span>
      </div>
      <button type="button" aria-label="Remover ${item.name} da sacola" class="touch-target font-mono text-xs text-stone-300 hover:text-white underline px-2 cursor-pointer">Remover</button>
    `;
    div.querySelector("button").addEventListener("click", () => {
      bagItems.splice(idx, 1);
      saveBag();
      renderBag();
    });
    listEl.appendChild(div);
  });
}

function initCheckout() {
  const directMsg = encodeURIComponent(
    `Olá, *${MANU_CONFIG.storeName}*! Vi o lookbook de fim de ano e gostaria de atendimento.`
  );
  const directUrl = `https://wa.me/${MANU_CONFIG.whatsappNumber}?text=${directMsg}`;

  const heroWaBtn = document.getElementById("hero-wa-btn");
  const footerWaLink = document.getElementById("footer-wa-link");
  if (heroWaBtn) heroWaBtn.href = directUrl;
  if (footerWaLink) footerWaLink.href = directUrl;

  const clearBtn = document.getElementById("clear-bag-btn");
  if (clearBtn) {
    clearBtn.addEventListener("click", () => {
      bagItems = [];
      saveBag();
      renderBag();
    });
  }

  const serviceBtns = document.querySelectorAll(".service-pill");
  const neighborhoodBox = document.getElementById("buyer-neighborhood-box");
  serviceBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      serviceBtns.forEach((b) => b.classList.remove("pill-active"));
      btn.classList.add("pill-active");
      selectedService = btn.getAttribute("data-service") || selectedService;
      if (neighborhoodBox) {
        neighborhoodBox.classList.toggle("hidden", !selectedService.startsWith("Delivery"));
      }
    });
  });

  const sendBtn = document.getElementById("send-whatsapp-btn");
  if (sendBtn) {
    sendBtn.addEventListener("click", () => {
      const warn = document.getElementById("checkout-warning");
      const buyerName = document.getElementById("buyer-name")?.value.trim() || "";
      const buyerNeighborhood = document.getElementById("buyer-neighborhood")?.value.trim() || "";

      if (bagItems.length === 0) {
        if (warn) {
          warn.textContent = "Selecione pelo menos 1 peça no lookbook antes de enviar sua reserva.";
          warn.classList.remove("hidden");
        }
        return;
      }
      if (warn) warn.classList.add("hidden");

      const total = bagItems.reduce((s, i) => s + i.price * i.qty, 0);
      const itemsText = bagItems.map(
        (i) => `• ${i.qty}x *${i.name}* (Tam: *${i.size}*) — ${formatBRL(i.price * i.qty)}`
      );

      const messageLines = [
        `Olá, *${MANU_CONFIG.storeName}*! Vim pelo lookbook online e quero reservar:`,
        `--------------------------------`,
        ...itemsText,
        `--------------------------------`,
        `*Total estimado:* ${formatBRL(total)}`,
        `*Atendimento:* ${selectedService}`,
        buyerName ? `*Cliente:* ${buyerName}` : null,
        selectedService.startsWith("Delivery") && buyerNeighborhood ? `*Bairro:* ${buyerNeighborhood}` : null,
        `--------------------------------`,
        `Pode confirmar a disponibilidade pra mim?`
      ].filter(Boolean);

      window.open(
        `https://wa.me/${MANU_CONFIG.whatsappNumber}?text=${encodeURIComponent(messageLines.join("\n"))}`,
        "_blank",
        "noopener,noreferrer"
      );
    });
  }
}

/* --------------------------------------------------------------------------
   7. Modal Quick-View
   -------------------------------------------------------------------------- */
function openQuickView(id) {
  const modal = document.getElementById("quickview-modal");
  const look = MANU_CONFIG.looks.find((l) => l.id === id);
  if (!modal || !look) return;

  activeModalLook = look;
  const img = document.getElementById("modal-img");
  img.src = look.image;
  img.alt = look.name;
  document.getElementById("modal-tag").textContent = look.tag;
  document.getElementById("modal-title").textContent = look.name;
  document.getElementById("modal-price").textContent = formatBRL(look.price);
  document.getElementById("modal-desc").textContent = look.desc;

  renderModalSizes();
  modal.classList.remove("hidden");
}

function renderModalSizes() {
  if (!activeModalLook) return;
  const box = document.getElementById("modal-sizes");
  if (!box) return;

  box.innerHTML = "";
  activeModalLook.sizes.forEach((sz) => {
    const active = chosenSizes[activeModalLook.id] === sz;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.ariaLabel = `Escolher tamanho ${sz}`;
    btn.className = `touch-target w-11 h-11 rounded-xl border border-manuLine font-mono text-xs font-bold cursor-pointer transition ${
      active ? "size-chip-active" : "bg-manuStone text-manuBlack hover:border-manuBlack"
    }`;
    btn.textContent = sz;
    btn.addEventListener("click", () => {
      chosenSizes[activeModalLook.id] = sz;
      renderModalSizes();
      renderCurrentGrid();
    });
    box.appendChild(btn);
  });
}

function initModal() {
  const modal = document.getElementById("quickview-modal");
  const closeBtn = document.getElementById("close-modal-btn");
  const addBtn = document.getElementById("modal-add-btn");
  if (!modal) return;

  const closeModal = () => modal.classList.add("hidden");

  if (closeBtn) closeBtn.addEventListener("click", closeModal);
  modal.addEventListener("click", (e) => {
    if (e.target === modal) closeModal();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !modal.classList.contains("hidden")) {
      closeModal();
    }
  });

  if (addBtn) {
    addBtn.addEventListener("click", () => {
      if (!activeModalLook) return;
      closeModal();
      addLookToBag(activeModalLook.id, chosenSizes[activeModalLook.id]);
    });
  }
}

/* --------------------------------------------------------------------------
   8. Cache Silencioso (localStorage + CacheStorage API)
   -------------------------------------------------------------------------- */
async function warmSilentCache() {
  try {
    const now = Date.now();
    const metaRaw = localStorage.getItem(CACHE_META_KEY);
    const meta = metaRaw ? JSON.parse(metaRaw) : null;
    const ttlMs = 1000 * 60 * 60 * 12;

    if (meta && now - meta.updatedAt < ttlMs) {
      return;
    }

    if ("caches" in window) {
      const cache = await caches.open(CACHE_BUCKET);
      const localAssets = ["/", "/catalogo", "/styles/main.css", "/scripts/app.js", "/assets/favicon.svg"];

      await Promise.allSettled(
        localAssets.map((url) =>
          fetch(url, { cache: "no-cache" }).then((res) => (res.ok ? cache.put(url, res) : null))
        )
      );

      const externalUrls = MANU_CONFIG.looks.map((l) => l.image);
      await Promise.allSettled(
        externalUrls.map((url) =>
          fetch(url, { mode: "no-cors" }).then((res) => cache.put(url, res))
        )
      );
    }

    localStorage.setItem(CACHE_META_KEY, JSON.stringify({ version: 1, updatedAt: now }));
  } catch {
    // Silent fallback when CacheStorage or localStorage is unavailable
  }
}

/* --------------------------------------------------------------------------
   Boot
   -------------------------------------------------------------------------- */
document.addEventListener("DOMContentLoaded", () => {
  initScrollEffects();
  initHeroKenBurns();
  initMobileMenu();
  renderCategoryBar();
  renderCurrentGrid();
  renderBag();
  initCheckout();
  initModal();
  initRevealObserver(document);
  warmSilentCache();
});
