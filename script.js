const STAFF_PASSWORD = "zipandexe";
const ADMIN_EMAIL = "admin@nexus.local";

const isPreviewHost = window.location.hostname.includes("vercel.app") && window.location.hostname.includes("nexus-site");
const STORAGE_PREFIX = isPreviewHost ? "nexus_preview_" : "nexus_prod_";

const KEYS = {
  products: `${STORAGE_PREFIX}products`,
  cart: `${STORAGE_PREFIX}cart`,
  purchases: `${STORAGE_PREFIX}purchases`,
  accounts: `${STORAGE_PREFIX}accounts`,
  feedback: `${STORAGE_PREFIX}feedback`,
  logs: `${STORAGE_PREFIX}logs`,
  currentUser: `${STORAGE_PREFIX}current_user`,
  currency: `${STORAGE_PREFIX}currency`,
  theme: `${STORAGE_PREFIX}theme`,
  enteredStore: `${STORAGE_PREFIX}entered_store`
};

const CURRENCY_RATES = {
  EUR: { symbol: "€", rate: 1 },
  USD: { symbol: "$", rate: 1.08 }
};

const DEFAULT_PRODUCTS = [
  { id: "s1", name: "Auto Macro Script", category: "SCRIPT", priceEur: 0, description: "Fast script template with smooth timing and clean config." },
  { id: "s2", name: "Workflow Automation Script", category: "SCRIPT", priceEur: 4.9, description: "Automated routine script for repetitive desktop tasks." },
  { id: "sw1", name: "NEXUS Studio Suite", category: "SOFTWARES", priceEur: 9.9, description: "All-in-one desktop software pack for quick project management." },
  { id: "sw2", name: "Lite Media Launcher", category: "SOFTWARES", priceEur: 0, description: "Lightweight software launcher with instant profile switching." },
  { id: "t1", name: "System Tuner Tool", category: "TOOLS", priceEur: 3.9, description: "Practical utility tool for clean setup and quick diagnostics." },
  { id: "t2", name: "Key & Shortcut Helper", category: "TOOLS", priceEur: 0, description: "Free helper tool for fast shortcuts and daily workflows." }
];

const DEFAULT_FEEDBACK = [
  { id: "fb1", name: "Alex", rating: 5, message: "Super clean design and fast color customization!", date: new Date().toLocaleDateString() }
];

function loadData(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveData(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function addLog(action, detail = "") {
  const logs = loadData(KEYS.logs, []);
  logs.unshift({
    id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    action,
    detail,
    time: new Date().toLocaleString()
  });
  saveData(KEYS.logs, logs.slice(0, 120));
}

function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.remove("hidden");
  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(() => {
    toast.classList.add("hidden");
  }, 2800);
}

function getSelectedCurrency() {
  const saved = localStorage.getItem(KEYS.currency);
  return saved === "USD" ? "USD" : "EUR";
}

function formatPrice(eurAmount) {
  const currency = getSelectedCurrency();
  const cfg = CURRENCY_RATES[currency] || CURRENCY_RATES.EUR;
  if (Number(eurAmount) === 0) return "FREE";
  const converted = (Number(eurAmount) * cfg.rate).toFixed(2);
  return `${cfg.symbol}${converted}`;
}

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function closeMobileMenu() {
  document.getElementById("nav-links")?.classList.remove("open");
}

/* LANDING / HOME SCREEN TOGGLE */
function showLandingScreen(animate = true) {
  const landing = document.getElementById("home");
  const storeApp = document.getElementById("store-app");
  if (!landing) return;

  sessionStorage.setItem(KEYS.enteredStore, "0");
  document.body.classList.add("landing-active");
  storeApp?.classList.add("hidden");
  landing.classList.remove("hidden", "landing-exit");

  if (animate) {
    landing.style.opacity = "0";
    requestAnimationFrame(() => {
      landing.style.opacity = "1";
    });
  } else {
    landing.style.opacity = "1";
  }
}

function unlockStore(animate = true) {
  const landing = document.getElementById("home");
  const storeApp = document.getElementById("store-app");

  sessionStorage.setItem(KEYS.enteredStore, "1");
  document.body.classList.remove("landing-active");
  storeApp?.classList.remove("hidden");

  if (landing) {
    if (animate) {
      landing.classList.add("landing-exit");
      setTimeout(() => {
        landing.classList.add("hidden");
      }, 430);
    } else {
      landing.classList.add("hidden");
    }
  }

  window.scrollTo({ top: 0, behavior: "instant" });
  initScrollAnimations();
}

function initLandingGate() {
  const enterBtn = document.getElementById("enter-store-btn");
  const homeBtn = document.getElementById("open-home-btn");

  if (sessionStorage.getItem(KEYS.enteredStore) === "1") {
    unlockStore(false);
  } else {
    showLandingScreen(false);
  }

  enterBtn?.addEventListener("click", () => {
    unlockStore(true);
  });

  homeBtn?.addEventListener("click", () => {
    closeMobileMenu();
    showLandingScreen(true);
  });
}

/* THEME / 6 COLORS */
function applyTheme(themeName) {
  const allowed = ["violet", "crimson", "cyan", "emerald", "amber", "rose"];
  const chosen = allowed.includes(themeName) ? themeName : "violet";
  document.body.setAttribute("data-theme", chosen);
  saveData(KEYS.theme, chosen);

  document.querySelectorAll("[data-theme-choice]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.themeChoice === chosen);
  });
}

function initThemeCustomizer() {
  applyTheme(loadData(KEYS.theme, "violet"));

  document.getElementById("open-customize-btn")?.addEventListener("click", () => {
    closeMobileMenu();
    openModal("customize-modal");
  });

  document.getElementById("hero-customize-btn")?.addEventListener("click", () => {
    openModal("customize-modal");
  });

  document.querySelectorAll("[data-theme-choice]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const theme = btn.dataset.themeChoice;
      applyTheme(theme);
      addLog("Theme changed", theme);
      showToast(`Theme switched to ${theme}`);
    });
  });
}

/* LOADING SCREEN */
function initNexusLoader() {
  const loader = document.getElementById("nexus-loader");
  const bar = document.getElementById("nexus-loader-bar");
  const percent = document.getElementById("nexus-loader-percent");
  const skip = document.getElementById("skip-loader-btn");
  if (!loader || !bar || !percent) return;

  let value = 0;
  let done = false;

  const closeLoader = () => {
    if (done) return;
    done = true;
    bar.style.width = "100%";
    percent.textContent = "100%";
    setTimeout(() => {
      loader.classList.add("hide");
      setTimeout(() => loader.remove(), 430);
    }, 150);
  };

  skip?.addEventListener("click", closeLoader);

  const timer = setInterval(() => {
    value += 16;
    if (value >= 100) {
      clearInterval(timer);
      closeLoader();
    } else {
      bar.style.width = `${value}%`;
      percent.textContent = `${value}%`;
    }
  }, 95);

  window.addEventListener("load", () => setTimeout(closeLoader, 350));
}

/* SCROLL REVEAL */
function initScrollAnimations() {
  const targets = document.querySelectorAll(".product-card, .feedback-item");
  targets.forEach((el, idx) => {
    el.classList.add("reveal-item");
    el.style.transitionDelay = `${Math.min(idx * 55, 280)}ms`;
  });

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.08 }
  );

  targets.forEach((el) => observer.observe(el));
}

/* PRODUCTS & CATEGORY NAVIGATION */
let activeCategory = "ALL";
let searchQuery = "";

function getProducts() {
  const existing = loadData(KEYS.products, null);
  if (!existing) {
    saveData(KEYS.products, DEFAULT_PRODUCTS);
    return DEFAULT_PRODUCTS;
  }
  return existing;
}

function setCategory(category) {
  activeCategory = category;

  document.querySelectorAll(".filter-pill").forEach((pill) => {
    pill.classList.toggle("active", pill.dataset.category === category);
  });

  document.querySelectorAll(".category-nav").forEach((nav) => {
    nav.classList.toggle("active", nav.dataset.category === category);
  });

  const banner = document.getElementById("script-motion-banner");
  const hint = document.getElementById("active-section-hint");

  if (category === "SCRIPT") {
    banner.classList.add("script-highlight");
    hint.textContent = "Showing Script items with live motion & execution highlights.";
  } else if (category === "SOFTWARES") {
    banner.classList.remove("script-highlight");
    hint.textContent = "Showing Softwares.";
  } else if (category === "TOOLS") {
    banner.classList.remove("script-highlight");
    hint.textContent = "Showing Tools.";
  } else {
    banner.classList.remove("script-highlight");
    hint.textContent = "Showing all scripts, softwares, and tools.";
  }

  renderProducts();
}

function renderProducts() {
  const grid = document.getElementById("products-grid");
  if (!grid) return;
  const products = getProducts();

  const filtered = products.filter((item) => {
    const matchesCategory = activeCategory === "ALL" || item.category === activeCategory;
    const matchesSearch =
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.category.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  if (filtered.length === 0) {
    grid.innerHTML = `<p class="section-desc">No items found for this filter.</p>`;
    return;
  }

  grid.innerHTML = filtered
    .map(
      (item) => `
      <article class="product-card" data-cat="${escapeHtml(item.category)}">
        <div>
          <span class="product-badge anim-icon">${escapeHtml(item.category)}</span>
          <h3 class="product-title">${escapeHtml(item.name)}</h3>
          <p class="product-desc">${escapeHtml(item.description)}</p>
        </div>
        <div class="product-bottom">
          <span class="product-price">${formatPrice(item.priceEur)}</span>
          <button type="button" class="add-cart-btn" data-add-id="${item.id}">
            <span class="anim-icon">🛒</span>
            <span>Add to cart</span>
          </button>
        </div>
      </article>
    `
    )
    .join("");

  grid.querySelectorAll("[data-add-id]").forEach((btn) => {
    btn.addEventListener("click", () => addToCart(btn.dataset.addId));
  });

  initScrollAnimations();
}

/* FEEDBACK */
function getFeedbackList() {
  const existing = loadData(KEYS.feedback, null);
  if (!existing) {
    saveData(KEYS.feedback, DEFAULT_FEEDBACK);
    return DEFAULT_FEEDBACK;
  }
  return existing;
}

function renderFeedback() {
  const listEl = document.getElementById("feedback-list");
  if (!listEl) return;
  const items = getFeedbackList();

  if (!items.length) {
    listEl.innerHTML = `<p class="section-desc">No feedback yet. Be the first to post!</p>`;
    return;
  }

  listEl.innerHTML = items
    .map((fb) => {
      const stars = "★".repeat(Number(fb.rating) || 5) + "☆".repeat(5 - (Number(fb.rating) || 5));
      return `
        <article class="feedback-item">
          <div class="feedback-item-top">
            <strong>${escapeHtml(fb.name)}</strong>
            <span class="feedback-stars">${stars}</span>
          </div>
          <p class="product-desc">${escapeHtml(fb.message)}</p>
          <div class="section-desc" style="margin-top: 8px; font-size: 0.76rem;">${escapeHtml(fb.date)}</div>
        </article>
      `;
    })
    .join("");

  initScrollAnimations();
}

function initFeedback() {
  const user = loadData(KEYS.currentUser, null);
  const nameInput = document.getElementById("feedback-name");
  if (user?.name && nameInput) {
    nameInput.value = user.name;
  }

  document.getElementById("feedback-form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("feedback-name").value.trim();
    const rating = Number(document.getElementById("feedback-rating").value) || 5;
    const message = document.getElementById("feedback-message").value.trim();
    if (!name || !message) return;

    const updated = [
      {
        id: `fb_${Date.now()}`,
        name,
        rating,
        message,
        date: new Date().toLocaleDateString()
      },
      ...getFeedbackList()
    ];

    saveData(KEYS.feedback, updated);
    document.getElementById("feedback-message").value = "";
    addLog("Feedback posted", `${name} (${rating}/5)`);
    renderFeedback();
    showToast("Thanks for your feedback!");
  });
}

/* CART */
function updateCartBadge(animate = false) {
  const cart = loadData(KEYS.cart, []);
  const count = cart.reduce((sum, item) => sum + item.qty, 0);
  const countEl = document.getElementById("cart-count");
  const cartBtn = document.getElementById("cart-btn");
  if (countEl) countEl.textContent = String(count);

  if (animate && cartBtn) {
    cartBtn.classList.remove("bump");
    void cartBtn.offsetWidth;
    cartBtn.classList.add("bump");
  }
}

function addToCart(productId) {
  const products = getProducts();
  const product = products.find((p) => p.id === productId);
  if (!product) return;

  const cart = loadData(KEYS.cart, []);
  const existing = cart.find((c) => c.id === productId);
  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({ id: product.id, name: product.name, priceEur: product.priceEur, qty: 1 });
  }
  saveData(KEYS.cart, cart);
  updateCartBadge(true);
  showToast(`Added "${product.name}" to cart`);
}

function renderCartModal() {
  const container = document.getElementById("cart-items");
  const totalEl = document.getElementById("cart-total");
  const cart = loadData(KEYS.cart, []);

  if (cart.length === 0) {
    container.innerHTML = `<p class="section-desc">Your cart is empty.</p>`;
    totalEl.textContent = formatPrice(0);
    return;
  }

  let totalEur = 0;
  container.innerHTML = cart
    .map((item) => {
      totalEur += Number(item.priceEur) * item.qty;
      return `
        <div class="staff-list-item">
          <div>
            <strong>${escapeHtml(item.name)}</strong>
            <div class="section-desc">Qty: ${item.qty} • ${formatPrice(item.priceEur)}</div>
          </div>
          <button type="button" class="mini-btn danger" data-remove-cart="${item.id}">Remove</button>
        </div>
      `;
    })
    .join("");

  totalEl.textContent = totalEur === 0 ? "FREE" : formatPrice(totalEur);

  container.querySelectorAll("[data-remove-cart]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const nextCart = loadData(KEYS.cart, []).filter((i) => i.id !== btn.dataset.removeCart);
      saveData(KEYS.cart, nextCart);
      updateCartBadge();
      renderCartModal();
    });
  });
}

/* AUTH */
function updateAuthButton() {
  const user = loadData(KEYS.currentUser, null);
  const authBtn = document.getElementById("auth-btn");
  if (authBtn) authBtn.textContent = user ? user.name : "Sign in";
}

function initAuth() {
  document.getElementById("auth-btn")?.addEventListener("click", () => {
    closeMobileMenu();
    openModal("auth-modal");
  });

  document.getElementById("auth-form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const email = document.getElementById("auth-email").value.trim();
    const name = document.getElementById("auth-name").value.trim();
    if (!email || !name) return;

    saveData(KEYS.currentUser, { email, name });
    const accounts = loadData(KEYS.accounts, []);
    if (!accounts.some((a) => a.email.toLowerCase() === email.toLowerCase())) {
      accounts.push({ email, name, createdAt: new Date().toLocaleDateString() });
      saveData(KEYS.accounts, accounts);
    }

    const fbName = document.getElementById("feedback-name");
    if (fbName) fbName.value = name;
    addLog("User sign-in", `${name} (${email})`);
    updateAuthButton();
    closeModal("auth-modal");
    showToast(`Signed in as ${name}`);
  });
}

/* STAFF PANEL */
let activeStaffTab = "purchases";

function initStaff() {
  document.getElementById("open-staff-btn")?.addEventListener("click", () => {
    closeMobileMenu();
    document.getElementById("staff-password-input").value = "";
    document.getElementById("staff-login-error").classList.add("hidden");
    openModal("staff-auth-modal");
  });

  document.getElementById("staff-login-form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const pass = document.getElementById("staff-password-input").value;
    if (pass === STAFF_PASSWORD) {
      closeModal("staff-auth-modal");
      addLog("Staff unlocked", ADMIN_EMAIL);
      renderStaffTab(activeStaffTab);
      openModal("staff-panel-modal");
    } else {
      document.getElementById("staff-login-error").classList.remove("hidden");
    }
  });

  document.querySelectorAll(".staff-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      document.querySelectorAll(".staff-tab").forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      activeStaffTab = tab.dataset.staffTab;
      renderStaffTab(activeStaffTab);
    });
  });
}

function renderStaffTab(tab) {
  const box = document.getElementById("staff-tab-content");

  if (tab === "purchases") {
    const purchases = loadData(KEYS.purchases, []);
    box.innerHTML = purchases.length
      ? purchases
          .map(
            (p) => `
          <div class="staff-list-item">
            <div>
              <strong>Order #${p.id}</strong> — ${escapeHtml(p.buyer)}
              <div class="section-desc">${p.items.map((i) => `${escapeHtml(i.name)} x${i.qty}`).join(", ")}</div>
            </div>
            <span>${formatPrice(p.totalEur)}</span>
          </div>
        `
          )
          .join("")
      : `<p class="section-desc">No purchases yet.</p>`;
  }

  if (tab === "accounts") {
    const accounts = loadData(KEYS.accounts, []);
    box.innerHTML = accounts.length
      ? accounts
          .map(
            (a) => `
          <div class="staff-list-item">
            <div>
              <strong>${escapeHtml(a.name)}</strong>
              <div class="section-desc">${escapeHtml(a.email)}</div>
            </div>
            <span class="section-desc">${escapeHtml(a.createdAt)}</span>
          </div>
        `
          )
          .join("")
      : `<p class="section-desc">No accounts yet.</p>`;
  }

  if (tab === "products") {
    const products = getProducts();
    box.innerHTML = products
      .map(
        (p) => `
        <div class="staff-list-item">
          <div>
            <strong>${escapeHtml(p.name)}</strong> [${escapeHtml(p.category)}] — ${formatPrice(p.priceEur)}
            <div class="section-desc">${escapeHtml(p.description)}</div>
          </div>
          <div class="toolbar-controls">
            <button type="button" class="mini-btn" data-edit-prod="${p.id}">Edit</button>
            <button type="button" class="mini-btn danger" data-del-prod="${p.id}">Delete</button>
          </div>
        </div>
      `
      )
      .join("");

    box.querySelectorAll("[data-del-prod]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const next = getProducts().filter((item) => item.id !== btn.dataset.delProd);
        saveData(KEYS.products, next);
        addLog("Item deleted", btn.dataset.delProd);
        renderProducts();
        renderStaffTab("products");
      });
    });

    box.querySelectorAll("[data-edit-prod]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const current = getProducts().find((item) => item.id === btn.dataset.editProd);
        if (!current) return;
        const newName = prompt("New item name:", current.name);
        if (!newName) return;
        const newCat = prompt("Category (SCRIPT, SOFTWARES, TOOLS):", current.category) || current.category;
        const cleanCat = ["SCRIPT", "SOFTWARES", "TOOLS"].includes(newCat.toUpperCase())
          ? newCat.toUpperCase()
          : current.category;
        const newPrice = prompt("Price in EUR (0 for FREE):", String(current.priceEur));
        const parsedPrice = Math.max(0, Number(newPrice ?? current.priceEur));
        const updated = getProducts().map((item) =>
          item.id === current.id ? { ...item, name: newName.trim(), category: cleanCat, priceEur: parsedPrice } : item
        );
        saveData(KEYS.products, updated);
        addLog("Item edited", newName.trim());
        renderProducts();
        renderStaffTab("products");
      });
    });
  }

  if (tab === "add") {
    box.innerHTML = `
      <form id="add-product-form" class="form-stack">
        <label class="field-label">
          Item Name
          <input type="text" id="new-prod-name" class="field-input" required />
        </label>
        <label class="field-label">
          Menu Category
          <select id="new-prod-cat" class="field-input">
            <option value="SCRIPT">SCRIPT</option>
            <option value="SOFTWARES">SOFTWARES</option>
            <option value="TOOLS">TOOLS</option>
          </select>
        </label>
        <label class="field-label">
          Price (EUR)
          <input type="number" step="0.01" min="0" id="new-prod-price" class="field-input" value="0" required />
        </label>
        <label class="field-label">
          Description
          <input type="text" id="new-prod-desc" class="field-input" required />
        </label>
        <button type="submit" class="hero-btn-main full-width">Add Item</button>
      </form>
    `;

    document.getElementById("add-product-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const name = document.getElementById("new-prod-name").value.trim();
      const category = document.getElementById("new-prod-cat").value;
      const priceEur = Math.max(0, Number(document.getElementById("new-prod-price").value));
      const description = document.getElementById("new-prod-desc").value.trim();

      const next = [
        ...getProducts(),
        { id: `item_${Date.now()}`, name, category, priceEur, description }
      ];
      saveData(KEYS.products, next);
      addLog("Item created", `${name} (${category})`);
      renderProducts();
      showToast(`Added "${name}" to ${category}`);
      renderStaffTab("products");
    });
  }

  if (tab === "feedback") {
    const items = getFeedbackList();
    box.innerHTML = items.length
      ? items
          .map(
            (fb) => `
          <div class="staff-list-item">
            <div>
              <strong>${escapeHtml(fb.name)}</strong> (${fb.rating}/5)
              <div class="section-desc">${escapeHtml(fb.message)}</div>
            </div>
            <button type="button" class="mini-btn danger" data-del-fb="${fb.id}">Delete</button>
          </div>
        `
          )
          .join("")
      : `<p class="section-desc">No feedback entries.</p>`;

    box.querySelectorAll("[data-del-fb]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const next = getFeedbackList().filter((item) => item.id !== btn.dataset.delFb);
        saveData(KEYS.feedback, next);
        addLog("Feedback deleted", btn.dataset.delFb);
        renderFeedback();
        renderStaffTab("feedback");
      });
    });
  }

  if (tab === "stats") {
    const products = getProducts();
    const purchases = loadData(KEYS.purchases, []);
    const accounts = loadData(KEYS.accounts, []);
    const feedback = getFeedbackList();
    const totalEur = purchases.reduce((sum, p) => sum + Number(p.totalEur || 0), 0);

    box.innerHTML = `
      <div class="staff-list-item"><div><strong>Total Items</strong></div><span>${products.length}</span></div>
      <div class="staff-list-item"><div><strong>Total Orders</strong></div><span>${purchases.length}</span></div>
      <div class="staff-list-item"><div><strong>Total Accounts</strong></div><span>${accounts.length}</span></div>
      <div class="staff-list-item"><div><strong>Total Feedback</strong></div><span>${feedback.length}</span></div>
      <div class="staff-list-item"><div><strong>Total Revenue</strong></div><span>${formatPrice(totalEur)}</span></div>
      <div class="toolbar-controls" style="margin-top: 14px;">
        <button type="button" class="mini-btn danger" id="staff-clear-logs">Clear Logs</button>
        <button type="button" class="mini-btn danger" id="staff-reset-defaults">Reset Default Catalog</button>
      </div>
    `;

    document.getElementById("staff-clear-logs")?.addEventListener("click", () => {
      saveData(KEYS.logs, []);
      showToast("Logs cleared");
      renderStaffTab("stats");
    });

    document.getElementById("staff-reset-defaults")?.addEventListener("click", () => {
      saveData(KEYS.products, DEFAULT_PRODUCTS);
      addLog("Default catalog restored", ADMIN_EMAIL);
      renderProducts();
      showToast("Default catalog restored");
      renderStaffTab("stats");
    });
  }

  if (tab === "logs") {
    const logs = loadData(KEYS.logs, []);
    box.innerHTML = logs.length
      ? logs
          .map(
            (l) => `
          <div class="staff-list-item">
            <div>
              <strong>${escapeHtml(l.action)}</strong> — <span class="section-desc">${escapeHtml(l.detail)}</span>
            </div>
            <span class="section-desc">${escapeHtml(l.time)}</span>
          </div>
        `
          )
          .join("")
      : `<p class="section-desc">No logs yet.</p>`;
  }
}

/* MODALS & EVENTS */
function openModal(id) {
  document.getElementById(id)?.classList.remove("hidden");
}

function closeModal(id) {
  document.getElementById(id)?.classList.add("hidden");
}

document.addEventListener("DOMContentLoaded", () => {
  initThemeCustomizer();
  initNexusLoader();
  initLandingGate();
  renderProducts();
  renderFeedback();
  initFeedback();
  updateCartBadge();
  updateAuthButton();
  initAuth();
  initStaff();

  document.querySelectorAll(".category-nav").forEach((link) => {
    link.addEventListener("click", () => {
      setCategory(link.dataset.category);
      closeMobileMenu();
    });
  });

  document.querySelectorAll(".nav-item[data-nav]").forEach((link) => {
    link.addEventListener("click", () => {
      document.querySelectorAll(".nav-item[data-nav]").forEach((el) => el.classList.remove("active"));
      link.classList.add("active");
      closeMobileMenu();
    });
  });

  document.querySelectorAll(".filter-pill").forEach((pill) => {
    pill.addEventListener("click", () => {
      setCategory(pill.dataset.category);
    });
  });

  document.getElementById("search-input")?.addEventListener("input", (e) => {
    searchQuery = e.target.value;
    renderProducts();
  });

  document.getElementById("cart-btn")?.addEventListener("click", () => {
    closeMobileMenu();
    renderCartModal();
    openModal("cart-modal");
  });

  document.getElementById("checkout-btn")?.addEventListener("click", () => {
    const cart = loadData(KEYS.cart, []);
    if (!cart.length) {
      showToast("Your cart is empty.");
      return;
    }

    const user = loadData(KEYS.currentUser, null);
    if (!user || !user.email || !user.name) {
      showToast("You need an account to buy! Please sign in first.");
      closeModal("cart-modal");
      openModal("auth-modal");
      return;
    }

    const totalEur = cart.reduce((sum, item) => sum + Number(item.priceEur) * item.qty, 0);
    const purchases = loadData(KEYS.purchases, []);
    const orderId = Math.floor(100000 + Math.random() * 900000);

    purchases.unshift({
      id: orderId,
      buyer: `${user.name} (${user.email})`,
      items: cart,
      totalEur
    });

    saveData(KEYS.purchases, purchases);
    saveData(KEYS.cart, []);
    updateCartBadge();
    renderCartModal();
    addLog("Order completed", `#${orderId} by ${user.email}`);
    showToast(`Order #${orderId} completed for ${user.name}!`);
  });

  document.querySelectorAll("[data-close]").forEach((btn) => {
    btn.addEventListener("click", () => closeModal(btn.dataset.close));
  });

  document.querySelectorAll(".modal-backdrop").forEach((backdrop) => {
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) backdrop.classList.add("hidden");
    });
  });

  const currencySelect = document.getElementById("currency-select");
  if (currencySelect) {
    const initialCurrency = getSelectedCurrency();
    localStorage.setItem(KEYS.currency, initialCurrency);
    currencySelect.value = initialCurrency;
    currencySelect.addEventListener("change", () => {
      const nextCurrency = currencySelect.value === "USD" ? "USD" : "EUR";
      localStorage.setItem(KEYS.currency, nextCurrency);
      renderProducts();
    });
  }

  document.getElementById("mobile-menu-toggle")?.addEventListener("click", () => {
    document.getElementById("nav-links")?.classList.toggle("open");
  });
});