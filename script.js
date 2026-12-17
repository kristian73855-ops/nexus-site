const STAFF_PASSWORD = "zipandexe";
const ADMIN_EMAIL = "admin@nexus.local";
const DISCORD_INVITE_URL = "https://discord.gg/6XqhhdMgA";

// Po jelanie: sloji URL kum tvoy cloud endpoint za sinhronizaciq mejdu razlichni ustroystva (primerno "" ako polzvash samo lokalno)
const CLOUD_SYNC_URL = "https://nexus-sync-api.onrender.com/api/sync";
const CLOUD_SYNC_KEY = "nexus_global_state_v1";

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
  bgMode: `${STORAGE_PREFIX}bg_mode`,
  bgIntensity: `${STORAGE_PREFIX}bg_intensity`,
  enteredStore: `${STORAGE_PREFIX}entered_store`,
  updatedAt: `${STORAGE_PREFIX}updated_at`
};

const CURRENCY_RATES = {
  EUR: { symbol: "€", rate: 1 },
  USD: { symbol: "$", rate: 1.08 }
};

const DEFAULT_PRODUCTS = [
  {
    id: "p1",
    name: "Temp Spoofer",
    badge: "UNBAN",
    category: "TOOLS",
    stockText: "Only 6 keys left",
    priceEur: 25.0,
    version: "v4.2",
    tags: ["HWID", "Instant Key", "Undetected"],
    description: "Temporary spoofer to get you back in the game after a ban."
  },
  {
    id: "p2",
    name: "NEXUS Starter Pack",
    badge: "FREE",
    category: "TOOLS",
    stockText: "Instant access",
    priceEur: 0,
    version: "v2.4",
    tags: ["Starter", "Clean UI", "Instant Setup"],
    description: "Starter bundle with clean templates and core utilities."
  },
  {
    id: "p3",
    name: "Discord Bot Base Kit",
    badge: "SCRIPT",
    category: "SCRIPT",
    stockText: "Only 9 keys left",
    priceEur: 0,
    version: "v3.1",
    tags: ["Node.js", "Commands", "Ready-to-Run"],
    description: "Ready-to-use Node.js bot structure with command handling.",
    plans: [
      { id: "1-time", label: "1 Time Key", priceEur: 0 },
      { id: "lifetime", label: "Lifetime", priceEur: 9.9 }
    ]
  },
  {
    id: "p4",
    name: "FPS & System Optimizer",
    badge: "PAID",
    category: "TOOLS",
    stockText: "Only 11 keys left",
    priceEur: 4.9,
    version: "v4.0",
    tags: ["Low Latency", "Presets", "Performance"],
    description: "Performance presets and clean tuning notes for smoother sessions."
  },
  {
    id: "p5",
    name: "Pro Storefront UI Kit",
    badge: "PAID",
    category: "SOFTWARES",
    stockText: "Only 5 keys left",
    priceEur: 9.9,
    version: "v2.8",
    tags: ["Dark UI", "Responsive", "Components"],
    description: "Modern dark UI components for digital storefronts."
  },
  {
    id: "p6",
    name: "NEXUS VIP Bundle",
    badge: "PAID",
    category: "SOFTWARES",
    stockText: "Only 4 keys left",
    priceEur: 14.9,
    version: "v5.0",
    tags: ["All-in-One", "Priority Updates", "VIP"],
    description: "All paid kits combined with priority updates."
  },
  {
    id: "p7",
    name: "AimBot",
    badge: "SCRIPT",
    category: "SCRIPT",
    stockText: "Only 8 keys left",
    priceEur: 0,
    version: "v1.9",
    tags: ["Script", "Smooth", "Hot-Reload"],
    description: "This is very good thing",
    plans: [
      { id: "1-time", label: "1 Time Key", priceEur: 0 },
      { id: "lifetime", label: "Lifetime", priceEur: 19.9 }
    ]
  }
];

const DEFAULT_FEEDBACK = [
  { id: "fb1", name: "Alex", rating: 5, message: "Super clean design and fast color customization!", date: new Date().toLocaleDateString() }
];

const selectedPlanByProduct = {};

/* CLIENT-SIDE HARDENING & INPUT GUARD */
const STAFF_SESSION_KEY = `${STORAGE_PREFIX}staff_unlocked_v1`;
let staffSessionUnlocked = sessionStorage.getItem(STAFF_SESSION_KEY) === "1";
let lastActionTimestamp = 0;

function setStaffUnlockedState(unlocked) {
  staffSessionUnlocked = Boolean(unlocked);
  if (staffSessionUnlocked) {
    sessionStorage.setItem(STAFF_SESSION_KEY, "1");
  } else {
    sessionStorage.removeItem(STAFF_SESSION_KEY);
  }
}

function isRateLimited(minDelayMs = 800) {
  const now = Date.now();
  if (now - lastActionTimestamp < minDelayMs) {
    return true;
  }
  lastActionTimestamp = now;
  return false;
}

function sanitizeText(value, maxLen = 160) {
  return String(value ?? "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLen);
}

function sanitizePriceNumber(value) {
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) return 0;
  return Math.min(num, 100000);
}

function sanitizeProductObject(raw) {
  if (!raw || typeof raw !== "object") return null;
  const validCategories = ["SCRIPT", "SOFTWARES", "TOOLS"];
  const category = validCategories.includes(raw.category) ? raw.category : "TOOLS";
  const name = sanitizeText(raw.name, 80);
  const description = sanitizeText(raw.description, 300);
  if (!name || !description) return null;

  const item = {
    id: sanitizeText(raw.id || `item_${Date.now()}`, 50),
    name,
    category,
    stockText: sanitizeText(raw.stockText || "Instant access", 50),
    priceEur: sanitizePriceNumber(raw.priceEur),
    version: sanitizeText(raw.version || "v1.0", 20),
    tags: Array.isArray(raw.tags)
      ? raw.tags.map((t) => sanitizeText(t, 24)).filter(Boolean).slice(0, 5)
      : [category, "Instant Access"],
    description
  };

  if (Array.isArray(raw.plans) && raw.plans.length > 0) {
    item.plans = raw.plans.slice(0, 4).map((p, idx) => ({
      id: sanitizeText(p.id || `plan_${idx}`, 30),
      label: sanitizeText(p.label || "Plan", 30),
      priceEur: sanitizePriceNumber(p.priceEur)
    }));
  }

  item.badge = getDisplayBadge(item);
  return item;
}

function getSafeProducts() {
  const existing = loadData(KEYS.products, null);
  if (!Array.isArray(existing) || existing.length === 0) {
    saveData(KEYS.products, DEFAULT_PRODUCTS, false);
    return DEFAULT_PRODUCTS;
  }

  const cleaned = existing.map(sanitizeProductObject).filter(Boolean);
  if (cleaned.length === 0) {
    saveData(KEYS.products, DEFAULT_PRODUCTS, false);
    return DEFAULT_PRODUCTS;
  }

  if (cleaned.length !== existing.length) {
    saveData(KEYS.products, cleaned, false);
  }
  return cleaned;
}

function requireStaffSession() {
  if (!staffSessionUnlocked) {
    showToast("Staff session is locked.");
    return false;
  }
  return true;
}

/* AUTO-SAVE & OPTIONAL CLOUD SYNC */
function buildSharedSnapshot() {
  return {
    key: CLOUD_SYNC_KEY,
    updatedAt: Date.now(),
    products: getSafeProducts(),
    purchases: loadData(KEYS.purchases, []),
    feedback: getFeedbackList(),
    logs: loadData(KEYS.logs, [])
  };
}

async function pushSnapshotToCloud() {
  if (!CLOUD_SYNC_URL) return;
  try {
    await fetch(CLOUD_SYNC_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildSharedSnapshot())
    });
  } catch {
    // Lokalnoto zapazvane v localStorage ostava aktivno i bez vruzka
  }
}

async function pullSnapshotFromCloud() {
  if (!CLOUD_SYNC_URL) return;
  try {
    const res = await fetch(`${CLOUD_SYNC_URL}?key=${encodeURIComponent(CLOUD_SYNC_KEY)}`, {
      method: "GET",
      cache: "no-store"
    });
    if (!res.ok) return;
    const remote = await res.json();
    if (!remote || typeof remote !== "object") return;

    const localUpdatedAt = Number(localStorage.getItem(KEYS.updatedAt) || 0);
    const remoteUpdatedAt = Number(remote.updatedAt || 0);
    if (!remoteUpdatedAt || remoteUpdatedAt <= localUpdatedAt) return;

    if (Array.isArray(remote.products) && remote.products.length > 0) {
      const cleanedProducts = remote.products.map(sanitizeProductObject).filter(Boolean);
      if (cleanedProducts.length > 0) {
        localStorage.setItem(KEYS.products, JSON.stringify(cleanedProducts));
      }
    }
    if (Array.isArray(remote.purchases)) {
      localStorage.setItem(KEYS.purchases, JSON.stringify(remote.purchases));
    }
    if (Array.isArray(remote.feedback)) {
      localStorage.setItem(KEYS.feedback, JSON.stringify(remote.feedback));
    }
    if (Array.isArray(remote.logs)) {
      localStorage.setItem(KEYS.logs, JSON.stringify(remote.logs.slice(0, 150)));
    }

    localStorage.setItem(KEYS.updatedAt, String(remoteUpdatedAt));
    renderProducts();
    renderFeedback();
  } catch {
    // Ignorirame mrejovi greshki pri fonovo polzvane
  }
}

function syncStaffStateNow(toastText = "") {
  const nowTs = Date.now();
  localStorage.setItem(KEYS.updatedAt, String(nowTs));
  pushSnapshotToCloud();
  if (toastText) {
    showToast(toastText);
  }
}

function loadData(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveData(key, value, markUpdated = true) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    if (markUpdated) {
      localStorage.setItem(KEYS.updatedAt, String(Date.now()));
    }
  } catch {
    showToast("Storage limit reached.");
  }
}

function addLog(action, detail = "") {
  const logs = loadData(KEYS.logs, []);
  logs.unshift({
    id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    action: sanitizeText(action, 60),
    detail: sanitizeText(detail, 200),
    time: new Date().toLocaleString()
  });
  saveData(KEYS.logs, logs.slice(0, 150));
}

function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = sanitizeText(message, 140);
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
  const cleanEur = sanitizePriceNumber(eurAmount);
  if (cleanEur === 0) return "FREE";
  const converted = (cleanEur * cfg.rate).toFixed(2);
  return `${cfg.symbol}${converted}`;
}

function formatAddToCartPrice(eurAmount) {
  const currency = getSelectedCurrency();
  const cfg = CURRENCY_RATES[currency] || CURRENCY_RATES.EUR;
  const cleanEur = sanitizePriceNumber(eurAmount);
  if (cleanEur === 0) return "FREE";
  const converted = (cleanEur * cfg.rate).toFixed(2);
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

/* BACKGROUND & WEATHER CANVAS (RAIN / SNOW / GRID) */
let weatherParticles = [];
let currentBgMode = "none";
let currentBgIntensity = 2;

function createWeatherParticles(mode, intensity) {
  const canvas = document.getElementById("nexus-bg-canvas");
  if (!canvas) return [];
  const w = canvas.width || window.innerWidth;
  const h = canvas.height || window.innerHeight;
  const mult = intensity === 1 ? 0.55 : intensity === 3 ? 1.85 : 1;

  if (mode === "rain") {
    const count = Math.round(90 * mult);
    return Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      len: 12 + Math.random() * 14,
      speedY: 10 + Math.random() * 8,
      speedX: -1.4 + Math.random() * 0.6,
      alpha: 0.25 + Math.random() * 0.4
    }));
  }

  if (mode === "snow") {
    const count = Math.round(70 * mult);
    return Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 1.8 + Math.random() * 3.2,
      speedY: 1.1 + Math.random() * 1.9,
      drift: Math.random() * Math.PI * 2,
      driftSpeed: 0.015 + Math.random() * 0.02,
      alpha: 0.45 + Math.random() * 0.45
    }));
  }

  return [];
}

function renderWeatherFrame() {
  const canvas = document.getElementById("nexus-bg-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  if (currentBgMode === "rain") {
    ctx.lineCap = "round";
    for (const p of weatherParticles) {
      ctx.strokeStyle = `rgba(186, 215, 255, ${p.alpha})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x + p.speedX * 2.2, p.y + p.len);
      ctx.stroke();

      p.x += p.speedX;
      p.y += p.speedY;

      if (p.y > canvas.height + 20) {
        p.y = -20;
        p.x = Math.random() * canvas.width;
      }
      if (p.x < -20) p.x = canvas.width + 20;
    }
  } else if (currentBgMode === "snow") {
    for (const p of weatherParticles) {
      ctx.fillStyle = `rgba(255, 255, 255, ${p.alpha})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();

      p.drift += p.driftSpeed;
      p.x += Math.sin(p.drift) * 0.75;
      p.y += p.speedY;

      if (p.y > canvas.height + 12) {
        p.y = -12;
        p.x = Math.random() * canvas.width;
      }
      if (p.x < -12) p.x = canvas.width + 12;
      if (p.x > canvas.width + 12) p.x = -12;
    }
  }

  requestAnimationFrame(renderWeatherFrame);
}

function syncWeatherCanvasSize() {
  const canvas = document.getElementById("nexus-bg-canvas");
  if (!canvas) return;
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}

function applyBackgroundSettings(mode, intensity) {
  const allowedModes = ["none", "rain", "snow", "grid"];
  currentBgMode = allowedModes.includes(mode) ? mode : "none";
  currentBgIntensity = [1, 2, 3].includes(Number(intensity)) ? Number(intensity) : 2;

  saveData(KEYS.bgMode, currentBgMode);
  saveData(KEYS.bgIntensity, currentBgIntensity);

  document.body.classList.toggle("bg-grid-active", currentBgMode === "grid");

  document.querySelectorAll("[data-bg-mode]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.bgMode === currentBgMode);
  });

  const rangeEl = document.getElementById("weather-intensity-range");
  const labelEl = document.getElementById("weather-intensity-label");
  if (rangeEl) rangeEl.value = String(currentBgIntensity);
  if (labelEl) {
    labelEl.textContent =
      currentBgIntensity === 1 ? "Light" : currentBgIntensity === 3 ? "Heavy" : "Medium";
  }

  weatherParticles = createWeatherParticles(currentBgMode, currentBgIntensity);
}

function setSettingsTab(tabName) {
  const cleanTab = tabName === "customize" ? "customize" : "background";
  document.querySelectorAll("[data-settings-tab]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.settingsTab === cleanTab);
  });
  document.getElementById("settings-tab-background")?.classList.toggle("hidden", cleanTab !== "background");
  document.getElementById("settings-tab-customize")?.classList.toggle("hidden", cleanTab !== "customize");
}

function initSettingsModal() {
  syncWeatherCanvasSize();
  window.addEventListener("resize", () => {
    syncWeatherCanvasSize();
    weatherParticles = createWeatherParticles(currentBgMode, currentBgIntensity);
  });

  const savedMode = loadData(KEYS.bgMode, "none");
  const savedIntensity = loadData(KEYS.bgIntensity, 2);
  applyBackgroundSettings(savedMode, savedIntensity);
  requestAnimationFrame(renderWeatherFrame);

  document.getElementById("open-settings-btn")?.addEventListener("click", () => {
    closeMobileMenu();
    setSettingsTab("background");
    openModal("settings-modal");
  });

  document.querySelectorAll("[data-settings-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      setSettingsTab(btn.dataset.settingsTab);
    });
  });

  document.querySelectorAll("[data-bg-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const mode = btn.dataset.bgMode;
      applyBackgroundSettings(mode, currentBgIntensity);
      addLog("Background mode", `${mode} (x${currentBgIntensity})`);
      showToast(`Background set to ${mode}`);
    });
  });

  document.getElementById("weather-intensity-range")?.addEventListener("input", (e) => {
    const val = Number(e.target.value) || 2;
    applyBackgroundSettings(currentBgMode, val);
  });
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

/* THEME / 7 COLORS (INCLUDING WHITE) */
function applyTheme(themeName) {
  const allowed = ["violet", "crimson", "cyan", "emerald", "amber", "rose", "white"];
  const chosen = allowed.includes(themeName) ? themeName : "violet";
  document.body.setAttribute("data-theme", chosen);
  saveData(KEYS.theme, chosen);

  document.querySelectorAll("[data-theme-choice]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.themeChoice === chosen);
  });
}

function initThemeCustomizer() {
  applyTheme(loadData(KEYS.theme, "violet"));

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
    el.style.transitionDelay = `${Math.min(idx * 45, 240)}ms`;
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
let activeCategory = "SCRIPT";
let searchQuery = "";

function parsePriceValue(rawVal, fallback = 0) {
  if (rawVal === undefined || rawVal === null || String(rawVal).trim() === "") return 0;
  const num = Number(rawVal);
  if (!Number.isFinite(num) || num <= 0) return fallback === 0 ? 0 : sanitizePriceNumber(num);
  return sanitizePriceNumber(num);
}

function isItemFree(item) {
  if (Array.isArray(item.plans) && item.plans.length > 0) {
    return item.plans.some((plan) => sanitizePriceNumber(plan.priceEur) <= 0);
  }
  return sanitizePriceNumber(item.priceEur) <= 0;
}

function getEffectiveFreePrice(item) {
  if (Array.isArray(item.plans) && item.plans.length > 0) {
    const freePlan = item.plans.find((plan) => sanitizePriceNumber(plan.priceEur) <= 0);
    return freePlan ? sanitizePriceNumber(freePlan.priceEur) : 0;
  }
  return sanitizePriceNumber(item.priceEur);
}

function getProducts() {
  return getSafeProducts();
}

function getDisplayBadge(item) {
  if (isItemFree(item)) return "FREE";
  if (item.category === "SCRIPT") return "SCRIPT";
  return "PAID";
}

function hasScriptKeyPlans(item, forceFreeOnly = false) {
  if (forceFreeOnly) return false;
  return item.category === "SCRIPT" && Array.isArray(item.plans) && item.plans.length > 0;
}

function getActivePlan(item) {
  const plans = getProductPlans(item);
  const chosenId = selectedPlanByProduct[item.id];
  return plans.find((p) => p.id === chosenId) || plans[0];
}

function getProductPlans(item) {
  return Array.isArray(item.plans) ? item.plans : [];
}

function setCategory(category) {
  const validCategories = ["SCRIPT", "SOFTWARES", "TOOLS", "FREE"];
  activeCategory = validCategories.includes(category) ? category : "SCRIPT";

  document.querySelectorAll(".filter-pill").forEach((pill) => {
    pill.classList.toggle("active", pill.dataset.category === activeCategory);
  });

  const banner = document.getElementById("script-motion-banner");
  const hint = document.getElementById("active-section-hint");

  if (activeCategory === "SCRIPT") {
    banner.classList.add("script-highlight");
    hint.textContent = "Showing Script items with live motion & execution highlights.";
  } else if (activeCategory === "SOFTWARES") {
    banner.classList.remove("script-highlight");
    hint.textContent = "Showing Softwares.";
  } else if (activeCategory === "TOOLS") {
    banner.classList.remove("script-highlight");
    hint.textContent = "Showing Tools.";
  } else if (activeCategory === "FREE") {
    banner.classList.remove("script-highlight");
    hint.textContent = "Showing all free scripts, softwares, and tools.";
  }

  renderProducts();
}

function triggerCardClickAnimation(card, clientX, clientY) {
  if (!card) return;
  const rect = card.getBoundingClientRect();
  const x = typeof clientX === "number" ? clientX - rect.left : rect.width / 2;
  const y = typeof clientY === "number" ? clientY - rect.top : rect.height / 2;

  card.classList.remove("card-clicked");
  void card.offsetWidth;
  card.classList.add("card-clicked");

  const wave = document.createElement("span");
  wave.className = "card-click-wave";
  wave.style.left = `${x}px`;
  wave.style.top = `${y}px`;
  card.appendChild(wave);

  setTimeout(() => {
    wave.remove();
    card.classList.remove("card-clicked");
  }, 560);
}

function openProductDetailsModal(productId, forceFreeOnly = false) {
  const product = getProducts().find((p) => p.id === productId);
  if (!product) return;

  const badge = getDisplayBadge(product);
  const usesPlans = hasScriptKeyPlans(product, forceFreeOnly);
  const activePlan = usesPlans ? getActivePlan(product) : null;
  const effectivePrice = forceFreeOnly
    ? getEffectiveFreePrice(product)
    : usesPlans
      ? activePlan.priceEur
      : product.priceEur;

  const tags = Array.isArray(product.tags) && product.tags.length
    ? product.tags
    : [product.category, badge, "Instant Access"];

  document.getElementById("detail-prod-title").textContent = product.name;
  document.getElementById("detail-prod-body").innerHTML = `
    <div class="product-top-row" style="display:flex; justify-content:space-between; align-items:center;">
      <span class="detail-tag-chip">${escapeHtml(badge)} • ${escapeHtml(product.category)}</span>
      <span class="section-desc">${escapeHtml(product.version || "v1.0")}</span>
    </div>
    <p class="product-desc" style="font-size: 0.96rem; margin-top: 4px;">${escapeHtml(product.description)}</p>
    <div class="section-desc" style="color: #f59e0b; font-weight: 700;">🔥 ${escapeHtml(product.stockText || "Instant stock")}</div>
    <div class="detail-tags-row">
      ${tags.map((t) => `<span class="detail-tag-chip">#${escapeHtml(t)}</span>`).join("")}
    </div>
    <div class="cart-total-row" style="margin-top: 10px; margin-bottom: 0;">
      <span>${usesPlans ? `Selected Plan (${escapeHtml(activePlan.label)}):` : "Price:"}</span>
      <strong>${formatPrice(effectivePrice)}</strong>
    </div>
  `;

  document.getElementById("detail-prod-footer").innerHTML = `
    <button type="button" class="showcase-add-btn" id="detail-add-cart-btn">
      <span>Add to cart – ${formatAddToCartPrice(effectivePrice)}</span>
    </button>
  `;

  document.getElementById("detail-add-cart-btn")?.addEventListener("click", () => {
    closeModal("product-detail-modal");
    const chosenPlan = forceFreeOnly
      ? (product.plans || []).find((p) => sanitizePriceNumber(p.priceEur) <= 0) || null
      : activePlan;
    addToCart(product.id, chosenPlan, forceFreeOnly);
  });

  openModal("product-detail-modal");
}

function renderProducts() {
  const grid = document.getElementById("products-grid");
  if (!grid) return;
  const products = getProducts();
  const isFreeTab = activeCategory === "FREE";
  const q = sanitizeText(searchQuery, 80).toLowerCase();

  const filtered = products.filter((item) => {
    const matchesCategory = isFreeTab ? isItemFree(item) : item.category === activeCategory;
    const matchesSearch =
      !q ||
      item.name.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q) ||
      getDisplayBadge(item).toLowerCase().includes(q) ||
      (isItemFree(item) && "free".includes(q));
    return matchesCategory && matchesSearch;
  });

  if (filtered.length === 0) {
    grid.innerHTML = `<p class="section-desc">No items found for this filter.</p>`;
    return;
  }

  grid.innerHTML = filtered
    .map((item) => {
      const badge = getDisplayBadge(item);
      const usesPlans = hasScriptKeyPlans(item, isFreeTab);
      const plans = usesPlans ? getProductPlans(item) : [];
      const activePlan = usesPlans ? getActivePlan(item) : null;
      const effectivePrice = isFreeTab
        ? getEffectiveFreePrice(item)
        : usesPlans
          ? activePlan.priceEur
          : item.priceEur;
      const stockLabel = item.stockText || "Only 6 keys left";

      const tiersHtml = usesPlans
        ? `
          <div class="product-tiers-grid">
            ${plans
              .map((plan) => {
                const isSelected = plan.id === activePlan.id;
                return `
                  <button
                    type="button"
                    class="tier-option-btn ${isSelected ? "active" : ""}"
                    data-select-plan="${item.id}"
                    data-plan-id="${plan.id}"
                  >
                    <span class="tier-label">${escapeHtml(plan.label)}</span>
                    <span class="tier-price">${formatPrice(plan.priceEur)}</span>
                  </button>
                `;
              })
              .join("")}
          </div>
        `
        : `
          <div class="product-tiers-grid" style="grid-template-columns: 1fr;">
            <div class="tier-option-btn active" style="cursor: default;">
              <span class="tier-label">${escapeHtml(isFreeTab ? `${item.category} • FREE` : item.category)}</span>
              <span class="tier-price">${formatPrice(effectivePrice)}</span>
            </div>
          </div>
        `;

      return `
      <article class="product-card" data-cat="${escapeHtml(item.category)}" data-card-id="${item.id}">
        <div class="product-media-box">
          <div class="product-media-grid"></div>
          <span class="product-media-badge">${escapeHtml(badge)}</span>
          <div class="product-media-watermark">${escapeHtml(item.name)}</div>
        </div>

        <div class="product-info-block">
          <h3 class="product-title">${escapeHtml(item.name)}</h3>
          <div class="product-stock-row">🔥 ${escapeHtml(stockLabel)}</div>
          <p class="product-desc">${escapeHtml(item.description)}</p>
        </div>

        ${tiersHtml}

        <button type="button" class="showcase-add-btn" data-add-id="${item.id}">
          <span class="add-btn-label">Add to cart – ${formatAddToCartPrice(effectivePrice)}</span>
        </button>

        <button type="button" class="view-product-link" data-detail-id="${item.id}">
          <span>View product</span>
          <span>→</span>
        </button>
      </article>
    `;
    })
    .join("");

  grid.querySelectorAll(".product-card").forEach((card) => {
    card.addEventListener("mousemove", (e) => {
      const rect = card.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 100;
      const y = ((e.clientY - rect.top) / rect.height) * 100;
      card.style.setProperty("--mx", `${x}%`);
      card.style.setProperty("--my", `${y}%`);
    });

    card.addEventListener("click", (e) => {
      if (
        e.target.closest("[data-add-id]") ||
        e.target.closest("[data-detail-id]") ||
        e.target.closest("[data-select-plan]")
      ) {
        return;
      }
      triggerCardClickAnimation(card, e.clientX, e.clientY);
    });
  });

  grid.querySelectorAll("[data-select-plan]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const prodId = btn.dataset.selectPlan;
      const planId = btn.dataset.planId;
      selectedPlanByProduct[prodId] = planId;
      const card = btn.closest(".product-card");
      triggerCardClickAnimation(card, e.clientX, e.clientY);
      renderProducts();
    });
  });

  grid.querySelectorAll("[data-detail-id]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const card = btn.closest(".product-card");
      triggerCardClickAnimation(card, e.clientX, e.clientY);
      openProductDetailsModal(btn.dataset.detailId, isFreeTab);
    });
  });

  grid.querySelectorAll("[data-add-id]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const prodId = btn.dataset.addId;
      const product = getProducts().find((p) => p.id === prodId);
      if (!product) return;

      const usesPlans = hasScriptKeyPlans(product, isFreeTab);
      const activePlan = isFreeTab
        ? (product.plans || []).find((p) => sanitizePriceNumber(p.priceEur) <= 0) || null
        : usesPlans
          ? getActivePlan(product)
          : null;
      const effectivePrice = isFreeTab
        ? getEffectiveFreePrice(product)
        : usesPlans
          ? activePlan.priceEur
          : product.priceEur;

      const card = btn.closest(".product-card");
      triggerCardClickAnimation(card, e.clientX, e.clientY);

      const label = btn.querySelector(".add-btn-label");
      btn.classList.add("added-flash");
      if (label) label.textContent = "Added ✓";
      setTimeout(() => {
        btn.classList.remove("added-flash");
        if (label) {
          label.textContent = `Add to cart – ${formatAddToCartPrice(effectivePrice)}`;
        }
      }, 650);

      addToCart(product.id, activePlan, isFreeTab);
    });
  });

  initScrollAnimations();
}

/* FEEDBACK */
function getFeedbackList() {
  const existing = loadData(KEYS.feedback, null);
  if (!Array.isArray(existing)) {
    saveData(KEYS.feedback, DEFAULT_FEEDBACK, false);
    return DEFAULT_FEEDBACK;
  }
  return existing
    .filter((fb) => fb && typeof fb === "object")
    .map((fb) => ({
      id: sanitizeText(fb.id || `fb_${Date.now()}`, 50),
      name: sanitizeText(fb.name || "User", 50),
      rating: Math.min(5, Math.max(1, Number(fb.rating) || 5)),
      message: sanitizeText(fb.message || "", 350),
      date: sanitizeText(fb.date || "", 40)
    }))
    .filter((fb) => fb.message.length > 0);
}

function syncFeedbackAuthorName() {
  const user = getRegisteredUser();
  const nameInput = document.getElementById("feedback-name");
  if (user?.name && nameInput && !nameInput.value.trim()) {
    nameInput.value = user.name;
  }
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
  syncFeedbackAuthorName();

  document.getElementById("feedback-form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    if (isRateLimited(900)) {
      showToast("Please wait a moment before posting again.");
      return;
    }

    const name = sanitizeText(document.getElementById("feedback-name").value, 50);
    const rating = Math.min(5, Math.max(1, Number(document.getElementById("feedback-rating").value) || 5));
    const message = sanitizeText(document.getElementById("feedback-message").value, 350);
    if (!name || !message) return;

    const newReview = {
      id: `fb_${Date.now()}`,
      name,
      rating,
      message,
      date: new Date().toLocaleString()
    };

    const updated = [newReview, ...getFeedbackList()].slice(0, 100);
    saveData(KEYS.feedback, updated);
    document.getElementById("feedback-message").value = "";

    addLog("Feedback saved", `${name} (${rating}/5): "${message}"`);
    pushSnapshotToCloud();
    renderFeedback();
    showToast("Feedback saved!");
  });
}

/* AUTH */
let isRegisterMode = false;

function getRegisteredUser() {
  const user = loadData(KEYS.currentUser, null);
  if (!user || !user.email || !user.name || !user.password) return null;
  const accounts = loadData(KEYS.accounts, []);
  const exists = accounts.some(
    (a) => a.email.toLowerCase() === String(user.email).toLowerCase()
  );
  return exists ? user : null;
}

function setAuthMode(registerMode) {
  isRegisterMode = registerMode;
  const titleEl = document.getElementById("auth-modal-title");
  const extraFields = document.getElementById("register-extra-fields");
  const nameInput = document.getElementById("auth-name");
  const submitBtn = document.getElementById("auth-submit-btn");
  const switchHint = document.getElementById("auth-switch-hint");
  const toggleBtn = document.getElementById("toggle-register-btn");
  const errorEl = document.getElementById("auth-error-msg");
  const logoutBtn = document.getElementById("logout-btn");

  errorEl?.classList.add("hidden");

  if (registerMode) {
    if (titleEl) titleEl.textContent = "Register Account";
    extraFields?.classList.remove("hidden");
    if (nameInput) nameInput.required = true;
    if (submitBtn) submitBtn.textContent = "Create Account";
    if (switchHint) switchHint.textContent = "Already have an account?";
    if (toggleBtn) toggleBtn.textContent = "Sign In";
  } else {
    if (titleEl) titleEl.textContent = "Sign In to NEXUS";
    extraFields?.classList.add("hidden");
    if (nameInput) nameInput.required = false;
    if (submitBtn) submitBtn.textContent = "Sign In";
    if (switchHint) switchHint.textContent = "Don't have an account?";
    if (toggleBtn) toggleBtn.textContent = "Register";
  }

  const activeUser = getRegisteredUser();
  if (logoutBtn) {
    logoutBtn.classList.toggle("hidden", !activeUser);
  }
}

function updateAuthButton() {
  const user = getRegisteredUser();
  const authBtn = document.getElementById("auth-btn");
  if (authBtn) authBtn.textContent = user ? user.name : "Sign in";
  syncFeedbackAuthorName();
}

function promptRegistrationRequired(message = "You must register or sign in to shop!") {
  showToast(message);
  setAuthMode(true);
  const err = document.getElementById("auth-error-msg");
  if (err) {
    err.textContent = message;
    err.classList.remove("hidden");
  }
  openModal("auth-modal");
}

function initAuth() {
  document.getElementById("auth-btn")?.addEventListener("click", () => {
    closeMobileMenu();
    setAuthMode(false);
    openModal("auth-modal");
  });

  document.getElementById("toggle-register-btn")?.addEventListener("click", () => {
    setAuthMode(!isRegisterMode);
  });

  document.getElementById("logout-btn")?.addEventListener("click", () => {
    localStorage.removeItem(KEYS.currentUser);
    updateAuthButton();
    setAuthMode(false);
    closeModal("auth-modal");
    showToast("Signed out.");
  });

  document.getElementById("auth-form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    if (isRateLimited(700)) return;

    const email = sanitizeText(document.getElementById("auth-email").value, 120).toLowerCase();
    const password = String(document.getElementById("auth-password").value || "");
    const nameInput = document.getElementById("auth-name");
    const err = document.getElementById("auth-error-msg");

    if (!email || !password) return;

    const accounts = loadData(KEYS.accounts, []);

    if (isRegisterMode) {
      const name = sanitizeText(nameInput?.value, 40);
      if (!name) {
        if (err) {
          err.textContent = "Please enter your display name to register.";
          err.classList.remove("hidden");
        }
        return;
      }

      const alreadyTaken = accounts.some((a) => a.email.toLowerCase() === email);
      if (alreadyTaken) {
        if (err) {
          err.textContent = "This email is already registered. Please sign in.";
          err.classList.remove("hidden");
        }
        return;
      }

      const newAccount = {
        email,
        name,
        password,
        createdAt: new Date().toLocaleDateString()
      };

      accounts.push(newAccount);
      saveData(KEYS.accounts, accounts);
      saveData(KEYS.currentUser, newAccount);

      const fbName = document.getElementById("feedback-name");
      if (fbName) fbName.value = name;
      document.getElementById("auth-password").value = "";

      addLog("Account registered", `${name} (${email})`);
      updateAuthButton();
      closeModal("auth-modal");
      showToast(`Registered and signed in as ${name}! You can now shop.`);
      return;
    }

    const match = accounts.find(
      (a) => a.email.toLowerCase() === email && a.password === password
    );

    if (!match) {
      if (err) {
        err.textContent = "Account not found or wrong password. Click Register below to create one.";
        err.classList.remove("hidden");
      }
      return;
    }

    saveData(KEYS.currentUser, match);
    const fbName = document.getElementById("feedback-name");
    if (fbName) fbName.value = match.name;
    document.getElementById("auth-password").value = "";

    addLog("User sign-in", `${match.name} (${match.email})`);
    updateAuthButton();
    closeModal("auth-modal");
    showToast(`Welcome back, ${match.name}!`);
  });
}

/* CART & CHECKOUT */
function updateCartBadge(animate = false) {
  const cart = loadData(KEYS.cart, []);
  const count = cart.reduce((sum, item) => sum + (Number(item.qty) || 0), 0);
  const countEl = document.getElementById("cart-count");
  const cartBtn = document.getElementById("cart-btn");
  if (countEl) countEl.textContent = String(count);

  if (animate && cartBtn) {
    cartBtn.classList.remove("bump");
    void cartBtn.offsetWidth;
    cartBtn.classList.add("bump");
  }
}

function addToCart(productId, planOverride = null, forceFreeOnly = false) {
  const user = getRegisteredUser();
  if (!user) {
    promptRegistrationRequired("You need a registered account to shop! Register below first.");
    return;
  }

  const products = getProducts();
  const product = products.find((p) => p.id === productId);
  if (!product) return;

  const usesPlans = hasScriptKeyPlans(product, forceFreeOnly);
  const plan = usesPlans ? (planOverride || getActivePlan(product)) : null;
  const cartKey = forceFreeOnly
    ? `${product.id}__free`
    : usesPlans
      ? `${product.id}__${plan.id}`
      : product.id;
  const displayName = forceFreeOnly
    ? `${product.name} (Free)`
    : usesPlans
      ? `${product.name} (${plan.label})`
      : product.name;
  const unitPrice = forceFreeOnly
    ? getEffectiveFreePrice(product)
    : usesPlans
      ? sanitizePriceNumber(plan.priceEur)
      : sanitizePriceNumber(product.priceEur);

  const cart = loadData(KEYS.cart, []);
  const existing = cart.find((c) => (c.cartKey || c.id) === cartKey);
  if (existing) {
    existing.qty = Math.min(20, (Number(existing.qty) || 1) + 1);
  } else {
    cart.push({
      id: product.id,
      cartKey,
      name: displayName,
      priceEur: unitPrice,
      qty: 1
    });
  }
  saveData(KEYS.cart, cart);
  updateCartBadge(true);
  showToast(`Added "${displayName}" to cart`);
}

function getCartTotalEur(cart) {
  return cart.reduce(
    (sum, item) => sum + sanitizePriceNumber(item.priceEur) * Math.max(1, Number(item.qty) || 1),
    0
  );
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

  const totalEur = getCartTotalEur(cart);
  container.innerHTML = cart
    .map((item, idx) => {
      const keyVal = item.cartKey || `${item.id}_${idx}`;
      return `
        <div class="staff-list-item">
          <div>
            <strong>${escapeHtml(item.name)}</strong>
            <div class="section-desc">Qty: ${item.qty} • ${formatPrice(item.priceEur)}</div>
          </div>
          <button type="button" class="mini-btn danger" data-remove-cart="${escapeHtml(keyVal)}">Remove</button>
        </div>
      `;
    })
    .join("");

  totalEl.textContent = totalEur === 0 ? "FREE" : formatPrice(totalEur);

  container.querySelectorAll("[data-remove-cart]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetKey = btn.dataset.removeCart;
      const nextCart = loadData(KEYS.cart, []).filter(
        (i, idx) => (i.cartKey || `${i.id}_${idx}`) !== targetKey
      );
      saveData(KEYS.cart, nextCart);
      updateCartBadge();
      renderCartModal();
    });
  });
}

function openCheckoutEmailModal() {
  const user = getRegisteredUser();
  if (!user) {
    closeModal("cart-modal");
    promptRegistrationRequired("You must have a registered account to complete an order!");
    return;
  }

  const cart = loadData(KEYS.cart, []);
  if (!cart.length) {
    showToast("Your cart is empty.");
    return;
  }

  const totalEur = getCartTotalEur(cart);
  const totalEl = document.getElementById("checkout-modal-total");
  const emailInput = document.getElementById("checkout-delivery-email");
  const errorEl = document.getElementById("checkout-email-error");

  if (totalEl) {
    totalEl.textContent = totalEur === 0 ? "FREE" : formatPrice(totalEur);
  }
  if (emailInput) {
    emailInput.value = user.email || "";
  }
  if (errorEl) {
    errorEl.classList.add("hidden");
  }

  closeModal("cart-modal");
  openModal("checkout-email-modal");
}

function initCheckoutEmailForm() {
  document.getElementById("checkout-email-form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    if (isRateLimited(900)) {
      showToast("Please wait a moment.");
      return;
    }

    const user = getRegisteredUser();
    if (!user) {
      closeModal("checkout-email-modal");
      promptRegistrationRequired("You must register or sign in first!");
      return;
    }

    const cart = loadData(KEYS.cart, []);
    if (!cart.length) {
      showToast("Your cart is empty.");
      closeModal("checkout-email-modal");
      return;
    }

    const deliveryEmail = sanitizeText(document.getElementById("checkout-delivery-email").value, 120).toLowerCase();
    const errorEl = document.getElementById("checkout-email-error");
    const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(deliveryEmail);

    if (!deliveryEmail || !emailValid) {
      if (errorEl) {
        errorEl.textContent = "Please enter a valid current email address to receive your order details.";
        errorEl.classList.remove("hidden");
      }
      return;
    }

    const totalEur = getCartTotalEur(cart);
    const purchases = loadData(KEYS.purchases, []);
    const orderId = Math.floor(100000 + Math.random() * 900000);
    const createdAt = new Date().toLocaleString();

    purchases.unshift({
      id: orderId,
      buyer: `${user.name} (${user.email})`,
      deliveryEmail,
      items: cart,
      totalEur,
      createdAt,
      status: "Ready / Details sent to current email"
    });

    saveData(KEYS.purchases, purchases);
    saveData(KEYS.cart, []);
    updateCartBadge();
    renderCartModal();
    closeModal("checkout-email-modal");

    addLog(
      "Order completed & email submitted",
      `Order #${orderId} | Account: ${user.email} | Delivery Email: ${deliveryEmail} | Total: ${formatPrice(totalEur)}`
    );
    pushSnapshotToCloud();
    showToast(`Order #${orderId} confirmed! Details sent to ${deliveryEmail}`);
  });
}

/* STAFF PANEL & NICE EDIT MODAL */
let activeStaffTab = "purchases";

function syncEditCategoryFields() {
  const catVal = document.getElementById("edit-prod-cat")?.value;
  const isScript = catVal === "SCRIPT";
  const scriptBox = document.getElementById("edit-script-plans-fields");
  const standardBox = document.getElementById("edit-standard-price-field");
  const oneTimeInput = document.getElementById("edit-prod-one-time");
  const lifetimeInput = document.getElementById("edit-prod-lifetime");
  const priceInput = document.getElementById("edit-prod-price");

  scriptBox?.classList.toggle("hidden", !isScript);
  standardBox?.classList.toggle("hidden", isScript);
  if (oneTimeInput) oneTimeInput.required = false;
  if (lifetimeInput) lifetimeInput.required = false;
  if (priceInput) priceInput.required = false;
}

function openEditProductModal(productId) {
  if (!requireStaffSession()) return;
  const current = getProducts().find((item) => item.id === productId);
  if (!current) return;

  document.getElementById("edit-prod-id").value = current.id;
  document.getElementById("edit-prod-name").value = current.name || "";
  document.getElementById("edit-prod-cat").value = current.category || "TOOLS";
  document.getElementById("edit-prod-desc").value = current.description || "";
  document.getElementById("edit-prod-price").value = String(sanitizePriceNumber(current.priceEur));

  const plans = Array.isArray(current.plans) ? current.plans : [];
  const oneTimePlan = plans.find((p) => p.id === "1-time") || plans[0];
  const lifetimePlan = plans.find((p) => p.id === "lifetime") || plans[1];

  document.getElementById("edit-prod-one-time").value = String(
    sanitizePriceNumber(oneTimePlan ? oneTimePlan.priceEur : current.priceEur)
  );
  document.getElementById("edit-prod-lifetime").value = String(
    sanitizePriceNumber(lifetimePlan ? lifetimePlan.priceEur : 0)
  );

  syncEditCategoryFields();
  openModal("edit-product-modal");
}

function initEditProductModal() {
  document.getElementById("edit-prod-cat")?.addEventListener("change", syncEditCategoryFields);

  document.getElementById("edit-product-form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!requireStaffSession()) return;

    const id = sanitizeText(document.getElementById("edit-prod-id").value, 50);
    const newName = sanitizeText(document.getElementById("edit-prod-name").value, 80);
    const cleanCat = document.getElementById("edit-prod-cat").value;
    const newDesc = sanitizeText(document.getElementById("edit-prod-desc").value, 300);
    if (!id || !newName || !newDesc) return;

    const isScript = cleanCat === "SCRIPT";
    let parsedPrice = 0;
    let updatedPlans = undefined;

    if (isScript) {
      const oneTimeEur = parsePriceValue(document.getElementById("edit-prod-one-time").value, 0);
      const lifetimeEur = parsePriceValue(document.getElementById("edit-prod-lifetime").value, 0);
      parsedPrice = oneTimeEur;
      updatedPlans = [
        { id: "1-time", label: "1 Time Key", priceEur: oneTimeEur },
        { id: "lifetime", label: "Lifetime", priceEur: lifetimeEur }
      ];
    } else {
      parsedPrice = parsePriceValue(document.getElementById("edit-prod-price").value, 0);
    }

    const updated = getProducts().map((item) => {
      if (item.id !== id) return item;
      const nextItem = {
        ...item,
        name: newName,
        category: cleanCat,
        priceEur: parsedPrice,
        description: newDesc
      };
      if (updatedPlans) {
        nextItem.plans = updatedPlans;
      } else {
        delete nextItem.plans;
      }
      nextItem.badge = getDisplayBadge(nextItem);
      return sanitizeProductObject(nextItem);
    }).filter(Boolean);

    saveData(KEYS.products, updated);
    const savedItem = updated.find((i) => i.id === id);
    const freeNotice = savedItem && isItemFree(savedItem) ? " -> FREE zone" : "";
    addLog("Item edited", `${newName} (${cleanCat}${freeNotice})`);
    syncStaffStateNow();
    closeModal("edit-product-modal");
    renderProducts();
    renderStaffTab("products");
    showToast(`Saved "${newName}"${freeNotice}`);
  });
}

function removeProductById(productId) {
  if (!requireStaffSession()) return;
  const currentList = getProducts();
  const target = currentList.find((item) => item.id === productId);
  if (!target) return;

  const nextProducts = currentList.filter((item) => item.id !== productId);
  saveData(KEYS.products, nextProducts);

  const nextCart = loadData(KEYS.cart, []).filter((cartItem) => cartItem.id !== productId);
  saveData(KEYS.cart, nextCart);
  updateCartBadge();

  addLog("Item deleted", `${target.name} (${target.id})`);
  syncStaffStateNow(`Removed and saved "${target.name}"`);
  renderProducts();
  renderStaffTab("products");
}

function initStaff() {
  document.getElementById("open-staff-btn")?.addEventListener("click", () => {
    closeMobileMenu();
    document.getElementById("staff-password-input").value = "";
    document.getElementById("staff-login-error").classList.add("hidden");
    openModal("staff-auth-modal");
  });

  document.getElementById("staff-login-form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    if (isRateLimited(700)) return;
    const pass = String(document.getElementById("staff-password-input").value || "");
    if (pass === STAFF_PASSWORD) {
      setStaffUnlockedState(true);
      closeModal("staff-auth-modal");
      addLog("Staff unlocked", ADMIN_EMAIL);
      syncStaffStateNow();
      renderStaffTab(activeStaffTab);
      openModal("staff-panel-modal");
    } else {
      setStaffUnlockedState(false);
      document.getElementById("staff-login-error").classList.remove("hidden");
    }
  });

  document.querySelectorAll(".staff-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      if (!requireStaffSession()) return;
      document.querySelectorAll(".staff-tab").forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      activeStaffTab = tab.dataset.staffTab;
      renderStaffTab(activeStaffTab);
    });
  });
}

function deleteCompletedOrder(orderId, currentTab) {
  if (!requireStaffSession()) return;
  const purchases = loadData(KEYS.purchases, []);
  const target = purchases.find((p) => String(p.id) === String(orderId));
  const nextPurchases = purchases.filter((p) => String(p.id) !== String(orderId));
  saveData(KEYS.purchases, nextPurchases);

  addLog(
    "Completed order deleted",
    target
      ? `Order #${target.id} (${target.deliveryEmail || target.buyer})`
      : `Order #${orderId}`
  );
  syncStaffStateNow(`Order #${orderId} deleted & saved`);
  renderStaffTab(currentTab);
}

function renderStaffTab(tab) {
  if (!requireStaffSession()) return;
  const box = document.getElementById("staff-tab-content");

  if (tab === "purchases" || tab === "orders") {
    const purchases = loadData(KEYS.purchases, []);
    box.innerHTML = purchases.length
      ? purchases
          .map(
            (p) => `
          <div class="staff-list-item">
            <div>
              <strong>Order #${p.id}</strong> — ${escapeHtml(p.buyer)}
              <div class="section-desc"><strong>Delivery Email:</strong> ${escapeHtml(p.deliveryEmail || "Not provided")}</div>
              <div class="section-desc"><strong>Items:</strong> ${p.items.map((i) => `${escapeHtml(i.name)} x${i.qty}`).join(", ")}</div>
              <div class="section-desc" style="font-size: 0.78rem;">${escapeHtml(p.createdAt || "")} • ${escapeHtml(p.status || "Ready")}</div>
            </div>
            <div class="staff-order-actions">
              <strong>${formatPrice(p.totalEur)}</strong>
              <button type="button" class="mini-btn danger" data-del-order="${p.id}">Delete</button>
            </div>
          </div>
        `
          )
          .join("")
      : `<p class="section-desc">No completed orders yet.</p>`;

    box.querySelectorAll("[data-del-order]").forEach((btn) => {
      btn.addEventListener("click", () => {
        deleteCompletedOrder(btn.dataset.delOrder, tab);
      });
    });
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
    box.innerHTML = products.length
      ? products
          .map((p) => {
            const freeTag = isItemFree(p) ? " • FREE" : "";
            return `
          <div class="staff-list-item">
            <div>
              <strong>${escapeHtml(p.name)}</strong> [${escapeHtml(p.category)}${escapeHtml(freeTag)}] — ${formatPrice(p.priceEur)}
              <div class="section-desc">${escapeHtml(p.description)}</div>
            </div>
            <div class="toolbar-controls">
              <button type="button" class="mini-btn" data-edit-prod="${p.id}">Edit</button>
              <button type="button" class="mini-btn danger" data-del-prod="${p.id}">Remove</button>
            </div>
          </div>
        `;
          })
          .join("")
      : `<p class="section-desc">No items in catalog.</p>`;

    box.querySelectorAll("[data-del-prod]").forEach((btn) => {
      btn.addEventListener("click", () => {
        removeProductById(btn.dataset.delProd);
      });
    });

    box.querySelectorAll("[data-edit-prod]").forEach((btn) => {
      btn.addEventListener("click", () => {
        openEditProductModal(btn.dataset.editProd);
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
            <option value="SOFTWARES" selected>SOFTWARES</option>
            <option value="TOOLS">TOOLS</option>
          </select>
        </label>

        <div id="script-plans-fields" class="form-stack hidden">
          <label class="field-label">
            1 Time Key Price (EUR) — enter 0 for Free
            <input type="number" step="0.01" min="0" id="new-prod-one-time" class="field-input" value="0" />
          </label>
          <label class="field-label">
            Lifetime Price (EUR) — enter 0 for Free
            <input type="number" step="0.01" min="0" id="new-prod-lifetime" class="field-input" value="0" />
          </label>
        </div>

        <div id="standard-price-field" class="form-stack">
          <label class="field-label">
            Price (EUR) — enter 0 for Free
            <input type="number" step="0.01" min="0" id="new-prod-price" class="field-input" value="0" />
          </label>
        </div>

        <label class="field-label">
          Description
          <input type="text" id="new-prod-desc" class="field-input" required />
        </label>
        <button type="submit" class="hero-btn-main full-width">Add Item</button>
      </form>
    `;

    const catSelect = document.getElementById("new-prod-cat");
    const scriptPlansBox = document.getElementById("script-plans-fields");
    const standardPriceBox = document.getElementById("standard-price-field");
    const oneTimeInput = document.getElementById("new-prod-one-time");
    const lifetimeInput = document.getElementById("new-prod-lifetime");
    const standardPriceInput = document.getElementById("new-prod-price");

    const syncCategoryAddFields = () => {
      const isScript = catSelect.value === "SCRIPT";
      scriptPlansBox.classList.toggle("hidden", !isScript);
      standardPriceBox.classList.toggle("hidden", isScript);
      oneTimeInput.required = false;
      lifetimeInput.required = false;
      standardPriceInput.required = false;
    };

    syncCategoryAddFields();
    catSelect.addEventListener("change", syncCategoryAddFields);

    document.getElementById("add-product-form").addEventListener("submit", (e) => {
      e.preventDefault();
      if (!requireStaffSession()) return;

      const name = sanitizeText(document.getElementById("new-prod-name").value, 80);
      const category = catSelect.value;
      const description = sanitizeText(document.getElementById("new-prod-desc").value, 300);
      if (!name || !description) return;

      const isScript = category === "SCRIPT";
      let priceEur = 0;
      let plans = undefined;

      if (isScript) {
        const oneTimeEur = parsePriceValue(oneTimeInput.value, 0);
        const lifetimeEur = parsePriceValue(lifetimeInput.value, 0);
        priceEur = oneTimeEur;
        plans = [
          { id: "1-time", label: "1 Time Key", priceEur: oneTimeEur },
          { id: "lifetime", label: "Lifetime", priceEur: lifetimeEur }
        ];
      } else {
        priceEur = parsePriceValue(standardPriceInput.value, 0);
      }

      const rawItem = {
        id: `item_${Date.now()}`,
        name,
        badge: "PAID",
        category,
        stockText: "Instant access",
        priceEur,
        version: "v1.0",
        tags: [category, "Instant Access"],
        description
      };

      if (plans) {
        rawItem.plans = plans;
      }

      rawItem.badge = getDisplayBadge(rawItem);
      if (isItemFree(rawItem) && !rawItem.tags.includes("FREE")) {
        rawItem.tags.push("FREE");
      }

      const newItem = sanitizeProductObject(rawItem);
      if (!newItem) return;

      const next = [...getProducts(), newItem];
      saveData(KEYS.products, next);
      const freeNotice = isItemFree(newItem) ? " -> added to FREE zone" : "";
      addLog("Item created", `${name} (${category}${freeNotice})`);
      syncStaffStateNow();
      renderProducts();
      showToast(`Added & saved "${name}" to ${category}${freeNotice}`);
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
              <strong>${escapeHtml(fb.name)}</strong> (${fb.rating}/5) — <span class="section-desc">${escapeHtml(fb.date || "")}</span>
              <div class="section-desc" style="margin-top: 4px;">${escapeHtml(fb.message)}</div>
            </div>
            <button type="button" class="mini-btn danger" data-del-fb="${fb.id}">Delete</button>
          </div>
        `
          )
          .join("")
      : `<p class="section-desc">No feedback entries.</p>`;

    box.querySelectorAll("[data-del-fb]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (!requireStaffSession()) return;
        const next = getFeedbackList().filter((item) => item.id !== btn.dataset.delFb);
        saveData(KEYS.feedback, next);
        addLog("Feedback deleted", btn.dataset.delFb);
        syncStaffStateNow("Feedback deleted & saved");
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
    const totalEur = purchases.reduce((sum, p) => sum + sanitizePriceNumber(p.totalEur), 0);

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
      if (!requireStaffSession()) return;
      saveData(KEYS.logs, []);
      syncStaffStateNow("Logs cleared & saved");
      renderStaffTab("stats");
    });

    document.getElementById("staff-reset-defaults")?.addEventListener("click", () => {
      if (!requireStaffSession()) return;
      saveData(KEYS.products, DEFAULT_PRODUCTS);
      addLog("Default catalog restored", ADMIN_EMAIL);
      syncStaffStateNow("Default catalog restored & saved");
      renderProducts();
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
  initSettingsModal();
  initThemeCustomizer();
  initNexusLoader();
  initLandingGate();
  renderProducts();
  renderFeedback();
  initFeedback();
  updateCartBadge();
  updateAuthButton();
  initAuth();
  initCheckoutEmailForm();
  initStaff();
  initEditProductModal();
  pullSnapshotFromCloud();

  document.getElementById("script-motion-banner")?.addEventListener("click", () => {
    setCategory(activeCategory === "SCRIPT" ? "FREE" : "SCRIPT");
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
    searchQuery = sanitizeText(e.target.value, 80);
    renderProducts();
  });

  document.getElementById("cart-btn")?.addEventListener("click", () => {
    closeMobileMenu();
    renderCartModal();
    openModal("cart-modal");
  });

  document.getElementById("checkout-btn")?.addEventListener("click", () => {
    openCheckoutEmailModal();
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