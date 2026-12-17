const defaultProducts = [
  {
    id: 1,
    name: "NEXUS Starter Pack",
    desc: "Free starter bundle with clean templates and core resources.",
    fullDesc: "Includes clean HTML/CSS/JS starter layouts, ready-made UI snippets, and quick setup notes for rapid prototyping.",
    version: "v1.2.0",
    price: 0,
    type: "free"
  },
  {
    id: 2,
    name: "Discord Bot Template",
    desc: "Ready-to-use Node.js bot with ticket support and basic moderation commands.",
    fullDesc: "Structured Node.js template featuring modular commands, ticket handling, log events, and clear configuration files.",
    version: "v2.0.1",
    price: 0,
    type: "free"
  },
  {
    id: 3,
    name: "FPS Boost Config",
    desc: "Tuned performance settings for higher frame rates and lower input lag.",
    fullDesc: "Carefully tested graphics and system configuration presets focused on frame consistency, responsiveness, and clean revert steps.",
    version: "v1.5.0",
    price: 4.99,
    type: "paid"
  },
  {
    id: 4,
    name: "Pro Shop UI Kit",
    desc: "Modern HTML, CSS, and JS components for your next web project.",
    fullDesc: "Complete dark-mode storefront component pack with responsive cards, modals, toast alerts, and smooth keyframe animations.",
    version: "v1.8.0",
    price: 9.99,
    type: "paid"
  },
  {
    id: 5,
    name: "Icon Pack Vol. 1",
    desc: "Over 100 minimalist icons crafted for dark-mode interfaces.",
    fullDesc: "Crisp minimalist icon set designed to pair seamlessly with neon purple and emerald accents on dark surfaces.",
    version: "v1.0.0",
    price: 0,
    type: "free"
  },
  {
    id: 6,
    name: "NEXUS VIP Bundle",
    desc: "All paid releases plus future updates in a single bundle.",
    fullDesc: "Full access bundle combining all paid NEXUS releases and upcoming updates under one package.",
    version: "v3.0.0",
    price: 14.99,
    type: "paid"
  }
];

const ADMIN_EMAIL = "admin@nexus.local";
const STAFF_PASSWORD = "Nexus.staff2021";

const PRODUCTS_STORAGE_KEY = "nexus_products";
const LOG_STORAGE_KEY = "nexus_system_logs";
const USERS_STORAGE_KEY = "nexus_users";
const SESSION_STORAGE_KEY = "nexus_current_user";
const LOGIN_HISTORY_KEY = "nexus_login_history";
const ORDERS_STORAGE_KEY = "nexus_orders";
const SERVER_API_URL = "http://localhost:3000/api/login-log";

let products = JSON.parse(localStorage.getItem(PRODUCTS_STORAGE_KEY) || "null") || defaultProducts;
let cart = [];
let toastTimeout = null;
let authMode = "login";
let currentFilter = "all";
let searchQuery = "";
let isStaffUnlocked = false;
let currentStaffTab = "purchases";
let editingProductId = null;

let logs = JSON.parse(localStorage.getItem(LOG_STORAGE_KEY) || "[]");
let users = JSON.parse(localStorage.getItem(USERS_STORAGE_KEY) || "[]");
let currentUser = JSON.parse(localStorage.getItem(SESSION_STORAGE_KEY) || "null");
let loginHistory = JSON.parse(localStorage.getItem(LOGIN_HISTORY_KEY) || "[]");
let orders = JSON.parse(localStorage.getItem(ORDERS_STORAGE_KEY) || "[]");

function saveProducts() {
  localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(products));
}

function isAdmin() {
  return Boolean(currentUser && currentUser.email && currentUser.email.toLowerCase() === ADMIN_EMAIL.toLowerCase());
}

function updateAdminVisibility() {
  const logsBtn = document.getElementById("logs-nav-btn");
  const logPanel = document.getElementById("log-panel");
  const allowed = isAdmin();

  if (logsBtn) {
    logsBtn.classList.toggle("hidden", !allowed);
  }
  if (!allowed && logPanel) {
    logPanel.classList.add("hidden");
  }
}

function getActorLabel() {
  return currentUser ? `@${currentUser.username}` : "Guest";
}

function addLog(type, message) {
  const now = new Date();
  const time = now.toLocaleTimeString("en-GB", { hour12: false });

  logs.unshift({
    id: Date.now() + Math.random(),
    type,
    message: `[${getActorLabel()}] ${message}`,
    time
  });

  if (logs.length > 50) logs.pop();
  localStorage.setItem(LOG_STORAGE_KEY, JSON.stringify(logs));
  renderLogs();
}

function renderLogs() {
  const logList = document.getElementById("log-list");
  const logCount = document.getElementById("log-count");
  if (logCount) logCount.textContent = logs.length;
  if (!logList || !isAdmin()) return;

  if (logs.length === 0) {
    logList.innerHTML = `<p style="color:#71717a; text-align:center; margin-top:20px;">No logs recorded yet.</p>`;
    return;
  }

  logList.innerHTML = logs.map(entry => `
    <div class="log-entry">
      <div class="log-meta">
        <span class="log-badge log-${entry.type}">[${entry.type}]</span>
        <span>${entry.time}</span>
      </div>
      <div class="log-msg">${entry.message}</div>
    </div>
  `).join("");
}

function toggleLogPanel() {
  if (!isAdmin()) return;
  const panel = document.getElementById("log-panel");
  if (!panel) return;
  panel.classList.toggle("hidden");
}

function clearLogs() {
  if (!isAdmin()) return;
  logs = [];
  localStorage.removeItem(LOG_STORAGE_KEY);
  renderLogs();
  addLog("system", "Log history cleared.");
}

function recordLoginEvent(user, action) {
  loginHistory.push({
    username: user.username,
    email: user.email,
    action,
    loggedInAt: new Date().toISOString()
  });
  localStorage.setItem(LOGIN_HISTORY_KEY, JSON.stringify(loginHistory));

  fetch(SERVER_API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      username: user.username,
      email: user.email,
      action
    })
  }).catch(() => {});
}

function exportLoggedUsers() {
  if (!isAdmin()) return;
  const uniqueUsers = [...new Map(loginHistory.map(u => [u.email, u])).values()];
  const payload = {
    exportedAt: new Date().toISOString(),
    totalLoginEvents: loginHistory.length,
    uniqueUsersCount: uniqueUsers.length,
    uniqueUsers,
    history: loginHistory
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: "application/json"
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "nexus-logged-users.json";
  link.click();
  URL.revokeObjectURL(url);

  addLog("auth", `Exported ${loginHistory.length} login events to nexus-logged-users.json.`);
  showToast("Exported nexus-logged-users.json!");
}

/* Staff Panel */
function openStaffAccess() {
  if (isStaffUnlocked) {
    renderStaffContent();
    document.getElementById("staff-panel-modal")?.classList.remove("hidden");
    return;
  }

  const errEl = document.getElementById("staff-error");
  if (errEl) {
    errEl.textContent = "";
    errEl.classList.add("hidden");
  }
  const input = document.getElementById("staff-password-input");
  if (input) input.value = "";
  document.getElementById("staff-login-modal")?.classList.remove("hidden");
  setTimeout(() => input?.focus(), 50);
}

function closeStaffLoginModal() {
  document.getElementById("staff-login-modal")?.classList.add("hidden");
}

function handleStaffLogin(event) {
  event.preventDefault();
  const input = document.getElementById("staff-password-input");
  const errEl = document.getElementById("staff-error");
  const entered = input?.value || "";

  if (entered !== STAFF_PASSWORD) {
    if (errEl) {
      errEl.textContent = "Invalid staff password.";
      errEl.classList.remove("hidden");
    }
    addLog("auth", "Failed staff panel password attempt.");
    return;
  }

  isStaffUnlocked = true;
  currentStaffTab = "purchases";
  editingProductId = null;
  closeStaffLoginModal();
  updateStaffTabButtons();
  renderStaffContent();
  document.getElementById("staff-panel-modal")?.classList.remove("hidden");
  addLog("auth", "Unlocked Staff panel.");
  showToast("Staff panel unlocked!");
}

function lockStaffPanel() {
  isStaffUnlocked = false;
  editingProductId = null;
  document.getElementById("staff-panel-modal")?.classList.add("hidden");
}

function switchStaffTab(tab) {
  currentStaffTab = tab;
  if (tab !== "manage") editingProductId = null;
  updateStaffTabButtons();
  renderStaffContent();
}

function updateStaffTabButtons() {
  document.getElementById("staff-tab-purchases")?.classList.toggle("active", currentStaffTab === "purchases");
  document.getElementById("staff-tab-accounts")?.classList.toggle("active", currentStaffTab === "accounts");
  document.getElementById("staff-tab-manage")?.classList.toggle("active", currentStaffTab === "manage");
  document.getElementById("staff-tab-add")?.classList.toggle("active", currentStaffTab === "add");
}

function renderStaffContent() {
  if (!isStaffUnlocked) return;
  if (currentStaffTab === "purchases") {
    renderStaffPurchases();
  } else if (currentStaffTab === "accounts") {
    renderStaffAccounts();
  } else if (currentStaffTab === "manage") {
    renderStaffProductsManage();
  } else if (currentStaffTab === "add") {
    renderStaffAddProduct();
  }
}

function renderStaffPurchases() {
  const container = document.getElementById("staff-tab-content");
  if (!container) return;

  const totalRevenue = orders.reduce((sum, o) => sum + Number(o.total), 0).toFixed(2);

  const headerBar = `
    <div class="dash-profile">
      <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; font-size:0.9rem; flex-wrap:wrap;">
        <span>Total Orders: <strong>${orders.length}</strong></span>
        <span>Total Revenue: <strong style="color:#10b981;">${totalRevenue} €</strong></span>
        <button class="log-clear-btn" onclick="clearAllOrders()">Clear Orders</button>
      </div>
    </div>
  `;

  if (orders.length === 0) {
    container.innerHTML = headerBar + `<p style="color:#a1a1aa; text-align:center;">No purchases recorded yet.</p>`;
    return;
  }

  const rowsHtml = orders.map(o => {
    const buyer = o.username ? `@${o.username}` : "Guest";
    const emailText = o.email ? ` (${o.email})` : "";
    return `
      <div class="dash-order">
        <div class="dash-order-top">
          <span><span class="buyer-badge">${buyer}</span>${emailText}</span>
          <span style="color:#10b981;">${Number(o.total).toFixed(2)} €</span>
        </div>
        <div style="color:#e4e4e7; margin-bottom:4px;">Bought: <strong>${escapeHtml(o.items.join(", "))}</strong></div>
        <small style="color:#71717a;">Order #${o.id} • ${new Date(o.createdAt).toLocaleString()}</small>
      </div>
    `;
  }).join("");

  container.innerHTML = headerBar + rowsHtml;
}

function renderStaffAccounts() {
  const container = document.getElementById("staff-tab-content");
  if (!container) return;

  const summary = `
    <div class="dash-profile">
      <div style="display:flex; justify-content:space-between; font-size:0.9rem; flex-wrap:wrap; gap:8px;">
        <span>Registered Accounts: <strong>${users.length}</strong></span>
        <span>Login Events: <strong>${loginHistory.length}</strong></span>
      </div>
    </div>
  `;

  const accountsHtml = users.length === 0
    ? `<p style="color:#a1a1aa; text-align:center;">No registered accounts yet.</p>`
    : users.map(u => {
        const userLogins = loginHistory.filter(h => h.email === u.email);
        const lastLogin = userLogins.length > 0
          ? new Date(userLogins[userLogins.length - 1].loggedInAt).toLocaleString()
          : "Never";
        return `
          <div class="dash-order">
            <div class="dash-order-top">
              <span><span class="buyer-badge">@${escapeHtml(u.username)}</span></span>
              <span style="color:#a78bfa; font-size:0.8rem;">Logins: ${userLogins.length}</span>
            </div>
            <div style="color:#e4e4e7; margin-bottom:4px;">Email: ${escapeHtml(u.email)}</div>
            <small style="color:#71717a;">Last login: ${lastLogin}</small>
          </div>
        `;
      }).join("");

  container.innerHTML = summary + `<h4 style="color:#d4d4d8;">Registered Users</h4>` + accountsHtml;
}

function renderStaffProductsManage() {
  const container = document.getElementById("staff-tab-content");
  if (!container) return;

  const topBar = `
    <div class="dash-profile">
      <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap;">
        <span>Catalog Items: <strong>${products.length}</strong></span>
        <button class="reset-mini-btn" onclick="resetDefaultProducts()">Reset Default Catalog</button>
      </div>
    </div>
  `;

  if (products.length === 0) {
    container.innerHTML = topBar + `<p style="color:#a1a1aa; text-align:center;">No products in catalog.</p>`;
    return;
  }

  const listHtml = products.map(p => {
    const isFree = p.type === "free" || p.price === 0;
    const priceLabel = isFree ? "FREE" : `${Number(p.price).toFixed(2)} €`;

    if (editingProductId === p.id) {
      return `
        <form class="dash-order" onsubmit="saveEditedProduct(event, ${p.id})">
          <div class="form-group">
            <label>Name</label>
            <input type="text" id="edit-name-${p.id}" value="${escapeAttr(p.name)}" required>
          </div>
          <div class="form-row-2">
            <div class="form-group">
              <label>Price (€)</label>
              <input type="number" id="edit-price-${p.id}" step="0.01" min="0" value="${Number(p.price)}" required>
            </div>
            <div class="form-group">
              <label>Version</label>
              <input type="text" id="edit-version-${p.id}" value="${escapeAttr(p.version || "v1.0.0")}">
            </div>
          </div>
          <div class="form-group">
            <label>Short Description</label>
            <input type="text" id="edit-desc-${p.id}" value="${escapeAttr(p.desc)}" required>
          </div>
          <div class="form-group">
            <label>Full Description</label>
            <textarea id="edit-fulldesc-${p.id}" rows="2">${escapeHtml(p.fullDesc || p.desc)}</textarea>
          </div>
          <div class="staff-item-actions">
            <button type="submit" class="buy-btn paid">Save Changes</button>
            <button type="button" class="reset-mini-btn" onclick="cancelEditProduct()">Cancel</button>
          </div>
        </form>
      `;
    }

    return `
      <div class="dash-order">
        <div class="dash-order-top">
          <span><strong>${escapeHtml(p.name)}</strong> <small style="color:#a1a1aa;">(${escapeHtml(p.version || "v1.0.0")})</small></span>
          <span style="color:${isFree ? "#10b981" : "#a78bfa"};">${priceLabel}</span>
        </div>
        <p style="color:#a1a1aa; font-size:0.84rem; margin-bottom:10px;">${escapeHtml(p.desc)}</p>
        <div class="staff-item-actions">
          <button class="edit-mini-btn" onclick="startEditProduct(${p.id})">Edit</button>
          <button class="remove-btn" onclick="deleteProduct(${p.id})">Delete</button>
        </div>
      </div>
    `;
  }).join("");

  container.innerHTML = topBar + listHtml;
}

function startEditProduct(id) {
  editingProductId = id;
  renderStaffProductsManage();
}

function cancelEditProduct() {
  editingProductId = null;
  renderStaffProductsManage();
}

function saveEditedProduct(event, id) {
  event.preventDefault();
  const idx = products.findIndex(p => p.id === id);
  if (idx === -1) return;

  const name = document.getElementById(`edit-name-${id}`)?.value.trim() || "";
  const rawPrice = parseFloat(document.getElementById(`edit-price-${id}`)?.value || "0");
  const version = document.getElementById(`edit-version-${id}`)?.value.trim() || "v1.0.0";
  const desc = document.getElementById(`edit-desc-${id}`)?.value.trim() || "";
  const fullDesc = document.getElementById(`edit-fulldesc-${id}`)?.value.trim() || desc;

  if (!name || !desc || Number.isNaN(rawPrice) || rawPrice < 0) {
    showToast("Invalid product data!");
    return;
  }

  const price = Number(rawPrice.toFixed(2));
  const type = price === 0 ? "free" : "paid";

  products[idx] = {
    ...products[idx],
    name,
    price,
    type,
    version,
    desc,
    fullDesc
  };

  editingProductId = null;
  saveProducts();
  renderProducts(currentFilter, searchQuery);
  renderStaffProductsManage();
  addLog("info", `Staff updated product "${name}" (${price === 0 ? "FREE" : price.toFixed(2) + " €"}).`);
  showToast(`Updated "${name}"!`);
}

function deleteProduct(id) {
  const target = products.find(p => p.id === id);
  if (!target) return;

  products = products.filter(p => p.id !== id);
  if (editingProductId === id) editingProductId = null;
  saveProducts();
  renderProducts(currentFilter, searchQuery);
  renderStaffProductsManage();
  addLog("info", `Staff deleted product "${target.name}".`);
  showToast(`Deleted "${target.name}"`);
}

function resetDefaultProducts() {
  products = JSON.parse(JSON.stringify(defaultProducts));
  editingProductId = null;
  saveProducts();
  renderProducts(currentFilter, searchQuery);
  renderStaffProductsManage();
  addLog("system", "Staff restored default catalog products.");
  showToast("Default catalog restored!");
}

function renderStaffAddProduct() {
  const container = document.getElementById("staff-tab-content");
  if (!container) return;

  container.innerHTML = `
    <form class="dash-profile" onsubmit="handleAddProductSubmit(event)">
      <div class="form-group">
        <label for="new-prod-name">Product Name</label>
        <input type="text" id="new-prod-name" placeholder="e.g. NEXUS Aim Config" required>
      </div>

      <div class="form-row-2">
        <div class="form-group">
          <label for="new-prod-price">Price (€)</label>
          <input type="number" id="new-prod-price" step="0.01" min="0" placeholder="0 for FREE, or 5.99" required>
        </div>

        <div class="form-group">
          <label for="new-prod-type">Category</label>
          <select id="new-prod-type">
            <option value="auto">Auto (0 € = FREE, > 0 € = Paid)</option>
            <option value="free">Free</option>
            <option value="paid">Paid</option>
          </select>
        </div>
      </div>

      <div class="form-group">
        <label for="new-prod-version">Version</label>
        <input type="text" id="new-prod-version" value="v1.0.0" placeholder="v1.0.0">
      </div>

      <div class="form-group">
        <label for="new-prod-desc">Short Description (Card)</label>
        <input type="text" id="new-prod-desc" placeholder="Short description shown on the product card" required>
      </div>

      <div class="form-group">
        <label for="new-prod-full-desc">Full Description (Details Modal)</label>
        <textarea id="new-prod-full-desc" rows="3" placeholder="Detailed description shown when clicking Details..."></textarea>
      </div>

      <p id="add-prod-error" class="auth-error hidden"></p>
      <button type="submit" class="btn-primary full-width">Add Product to Store</button>
    </form>
  `;
}

function handleAddProductSubmit(event) {
  event.preventDefault();

  const name = document.getElementById("new-prod-name")?.value.trim() || "";
  const rawPrice = parseFloat(document.getElementById("new-prod-price")?.value || "0");
  const selectedType = document.getElementById("new-prod-type")?.value || "auto";
  const version = document.getElementById("new-prod-version")?.value.trim() || "v1.0.0";
  const desc = document.getElementById("new-prod-desc")?.value.trim() || "";
  const fullDescInput = document.getElementById("new-prod-full-desc")?.value.trim() || "";
  const errEl = document.getElementById("add-prod-error");

  if (!name || !desc || Number.isNaN(rawPrice) || rawPrice < 0) {
    if (errEl) {
      errEl.textContent = "Please fill in a valid name, short description, and price (0 or higher).";
      errEl.classList.remove("hidden");
    }
    return;
  }

  if (errEl) {
    errEl.textContent = "";
    errEl.classList.add("hidden");
  }

  const price = Number(rawPrice.toFixed(2));
  let type = selectedType;
  if (type === "auto") {
    type = price === 0 ? "free" : "paid";
  }

  const newProduct = {
    id: Date.now(),
    name,
    desc,
    fullDesc: fullDescInput || desc,
    version,
    price: type === "free" ? 0 : price,
    type
  };

  products.push(newProduct);
  saveProducts();
  renderProducts(currentFilter, searchQuery);
  event.target.reset();
  document.getElementById("new-prod-version").value = "v1.0.0";

  addLog("info", `Staff added new product "${newProduct.name}" (${newProduct.type === "free" ? "FREE" : newProduct.price.toFixed(2) + " €"}).`);
  showToast(`Added "${newProduct.name}" to NEXUS!`);
}

function clearAllOrders() {
  if (!isStaffUnlocked) return;
  orders = [];
  localStorage.removeItem(ORDERS_STORAGE_KEY);
  renderStaffContent();
  addLog("order", "Staff cleared all recorded customer orders.");
  showToast("All orders cleared.");
}

/* Helpers for safe HTML strings */
function escapeHtml(str) {
  return String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function escapeAttr(str) {
  return escapeHtml(str).replaceAll("'", "&#39;");
}

/* Auth system */
function updateAuthUI() {
  const authBtn = document.getElementById("auth-btn");
  if (authBtn) {
    if (currentUser) {
      authBtn.textContent = `${currentUser.username} (Logout)`;
    } else {
      authBtn.textContent = "Login";
    }
  }
  updateAdminVisibility();
}

function toggleAuthModal() {
  if (currentUser) {
    const loggedOutName = currentUser.username;
    currentUser = null;
    localStorage.removeItem(SESSION_STORAGE_KEY);
    updateAuthUI();
    showToast(`Logged out of ${loggedOutName}`);
    addLog("auth", `User "${loggedOutName}" logged out.`);
    return;
  }

  const modal = document.getElementById("auth-modal");
  if (!modal) return;
  hideAuthError();
  modal.classList.toggle("hidden");
}

function switchAuthMode(mode) {
  authMode = mode;
  hideAuthError();

  const tabLogin = document.getElementById("tab-login");
  const tabRegister = document.getElementById("tab-register");
  const usernameField = document.getElementById("username-field");
  const title = document.getElementById("auth-title");
  const submitBtn = document.getElementById("auth-submit-btn");

  const isRegister = mode === "register";
  tabLogin?.classList.toggle("active", !isRegister);
  tabRegister?.classList.toggle("active", isRegister);
  usernameField?.classList.toggle("hidden", !isRegister);

  if (title) title.textContent = isRegister ? "Create NEXUS Account" : "Login to NEXUS";
  if (submitBtn) submitBtn.textContent = isRegister ? "Register" : "Login";
}

function showAuthError(msg) {
  const errEl = document.getElementById("auth-error");
  if (!errEl) return;
  errEl.textContent = msg;
  errEl.classList.remove("hidden");
}

function hideAuthError() {
  const errEl = document.getElementById("auth-error");
  if (!errEl) return;
  errEl.textContent = "";
  errEl.classList.add("hidden");
}

function handleAuthSubmit(event) {
  event.preventDefault();
  hideAuthError();

  const usernameInput = document.getElementById("auth-username");
  const emailInput = document.getElementById("auth-email");
  const passwordInput = document.getElementById("auth-password");

  const email = emailInput?.value.trim().toLowerCase() || "";
  const password = passwordInput?.value || "";
  const username = usernameInput?.value.trim() || "";

  if (authMode === "register") {
    if (!username || username.length < 2) {
      showAuthError("Please enter a username (at least 2 characters).");
      return;
    }
    if (password.length < 4) {
      showAuthError("Password must be at least 4 characters.");
      return;
    }

    const emailExists = users.some(u => u.email === email);
    if (emailExists) {
      showAuthError("An account with this email already exists.");
      return;
    }

    const newUser = { username, email, password };
    users.push(newUser);
    localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));

    currentUser = { username, email };
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(currentUser));
    recordLoginEvent(currentUser, "register");

    updateAuthUI();
    document.getElementById("auth-modal")?.classList.add("hidden");
    event.target.reset();
    showToast(`Welcome to NEXUS, ${username}!`);
    addLog("auth", `New account registered & signed in (${email}).`);
  } else {
    const found = users.find(u => u.email === email && u.password === password);
    if (!found) {
      showAuthError("Invalid email or password.");
      addLog("auth", `Failed login attempt for "${email}".`);
      return;
    }

    currentUser = { username: found.username, email: found.email };
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(currentUser));
    recordLoginEvent(currentUser, "login");

    updateAuthUI();
    document.getElementById("auth-modal")?.classList.add("hidden");
    event.target.reset();
    showToast(`Signed in as ${found.username}`);
    addLog("auth", `Signed in (${found.email}).`);
  }
}

/* Dashboard */
function toggleDashboardModal() {
  const modal = document.getElementById("dashboard-modal");
  if (!modal) return;
  const opening = modal.classList.contains("hidden");
  if (opening) {
    renderDashboard();
    addLog("info", "Opened User Dashboard.");
  }
  modal.classList.toggle("hidden");
}

function renderDashboard() {
  const container = document.getElementById("dashboard-content");
  if (!container) return;

  if (!currentUser) {
    container.innerHTML = `
      <div class="dash-profile">
        <p style="color:#a1a1aa; margin-bottom:12px;">You are browsing as <strong>Guest</strong>. Log in to view your saved profile and order history.</p>
        <button class="btn-primary" onclick="toggleDashboardModal(); toggleAuthModal();">Login / Register</button>
      </div>
    `;
    return;
  }

  const userOrders = orders.filter(o => o.email === currentUser.email);
  const totalSpent = userOrders.reduce((sum, o) => sum + Number(o.total), 0).toFixed(2);

  const ordersHtml = userOrders.length === 0
    ? `<p style="color:#a1a1aa; text-align:center;">No completed orders yet.</p>`
    : userOrders.map(o => `
        <div class="dash-order">
          <div class="dash-order-top">
            <span>Order #${o.id}</span>
            <span style="color:#10b981;">${Number(o.total).toFixed(2)} €</span>
          </div>
          <div style="color:#a1a1aa; margin-bottom:4px;">Items: ${escapeHtml(o.items.join(", "))}</div>
          <small style="color:#71717a;">${new Date(o.createdAt).toLocaleString()}</small>
        </div>
      `).join("");

  container.innerHTML = `
    <div class="dash-profile">
      <h3 style="margin-bottom:4px;">@${escapeHtml(currentUser.username)}</h3>
      <p style="color:#a1a1aa; font-size:0.88rem; margin-bottom:10px;">${escapeHtml(currentUser.email)}</p>
      <div style="display:flex; gap:18px; font-size:0.88rem; flex-wrap:wrap;">
        <span>Orders: <strong>${userOrders.length}</strong></span>
        <span>Total Spent: <strong style="color:#10b981;">${totalSpent} €</strong></span>
      </div>
    </div>
    <h4 style="color:#d4d4d8;">Order History</h4>
    ${ordersHtml}
  `;
}

/* Product Details Modal */
function openDetailsModal(id) {
  const product = products.find(p => p.id === id);
  const modal = document.getElementById("details-modal");
  const titleEl = document.getElementById("details-title");
  const bodyEl = document.getElementById("details-body");
  const actionBtn = document.getElementById("details-action-btn");
  if (!product || !modal || !titleEl || !bodyEl || !actionBtn) return;

  const isFree = product.type === "free" || product.price === 0;
  titleEl.textContent = product.name;
  bodyEl.innerHTML = `
    <p>${escapeHtml(product.fullDesc || product.desc)}</p>
    <div class="details-meta">
      <span>Version: ${escapeHtml(product.version || "v1.0.0")}</span>
      <span class="${isFree ? "free-price" : ""}">${isFree ? "FREE" : Number(product.price).toFixed(2) + " €"}</span>
    </div>
  `;
  actionBtn.textContent = isFree ? "Claim Free Item" : "Add to Cart";
  actionBtn.onclick = () => {
    addToCart(product.id);
    closeDetailsModal();
  };

  modal.classList.remove("hidden");
  addLog("info", `Viewed details for "${product.name}".`);
}

function closeDetailsModal() {
  document.getElementById("details-modal")?.classList.add("hidden");
}

/* Store & Cart */
function renderProducts(filter = currentFilter, query = searchQuery) {
  const grid = document.getElementById("product-grid");
  if (!grid) return;

  grid.innerHTML = "";
  const normalizedQuery = query.trim().toLowerCase();

  const filtered = products.filter(p => {
    const matchesType = filter === "all" || p.type === filter;
    const matchesSearch =
      !normalizedQuery ||
      p.name.toLowerCase().includes(normalizedQuery) ||
      p.desc.toLowerCase().includes(normalizedQuery);
    return matchesType && matchesSearch;
  });

  if (filtered.length === 0) {
    grid.innerHTML = `<p style="color:#a1a1aa; text-align:center; grid-column:1/-1;">No matching products found.</p>`;
    return;
  }

  filtered.forEach((product, idx) => {
    const isFree = product.type === "free" || product.price === 0;
    const card = document.createElement("div");
    card.className = "card";
    card.style.animationDelay = `${Math.min(idx * 60, 300)}ms`;

    card.innerHTML = `
      <div>
        <div class="card-top">
          <span class="card-tag ${isFree ? "tag-free" : "tag-paid"}">
            ${isFree ? "FREE" : "PREMIUM"}
          </span>
          <button class="details-link" onclick="openDetailsModal(${product.id})">Details</button>
        </div>
        <h3>${escapeHtml(product.name)}</h3>
        <p>${escapeHtml(product.desc)}</p>
      </div>
      <div class="card-footer">
        <span class="price ${isFree ? "free-price" : ""}">
          ${isFree ? "FREE" : Number(product.price).toFixed(2) + " €"}
        </span>
        <button class="buy-btn ${isFree ? "free" : "paid"}" onclick="addToCart(${product.id})">
          ${isFree ? "Claim" : "Add"}
        </button>
      </div>
    `;
    grid.appendChild(card);
  });
}

function filterProducts(type) {
  currentFilter = type;
  document.querySelectorAll(".filter-btn").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.filter === type);
  });
  renderProducts(currentFilter, searchQuery);
  addLog("filter", `Filtered catalog view → "${type.toUpperCase()}"`);
}

function handleSearch(value) {
  searchQuery = value;
  renderProducts(currentFilter, searchQuery);
}

function addToCart(id) {
  const product = products.find(p => p.id === id);
  if (!product) return;

  cart.push(product);
  updateCartUI();
  addLog("cart", `Added "${product.name}" (${product.price === 0 ? "FREE" : Number(product.price).toFixed(2) + " €"}) to cart.`);
  showToast(
    product.type === "free" || product.price === 0
      ? `Claimed ${product.name} (FREE)!`
      : `Added ${product.name} to cart!`
  );
}

function removeFromCart(index) {
  const removed = cart[index];
  cart.splice(index, 1);
  updateCartUI();
  if (removed) {
    addLog("cart", `Removed "${removed.name}" from cart.`);
  }
}

function updateCartUI() {
  const countEl = document.getElementById("cart-count");
  const itemsDiv = document.getElementById("cart-items");
  const totalEl = document.getElementById("cart-total");

  if (countEl) countEl.textContent = cart.length;
  if (!itemsDiv) return;

  itemsDiv.innerHTML = "";
  let total = 0;

  if (cart.length === 0) {
    itemsDiv.innerHTML = `<p style="color:#a1a1aa; text-align:center;">Your cart is empty.</p>`;
  } else {
    cart.forEach((item, index) => {
      total += Number(item.price) || 0;
      const el = document.createElement("div");
      el.className = "cart-item";
      el.innerHTML = `
        <div>
          <strong>${escapeHtml(item.name)}</strong><br>
          <small style="color:#a1a1aa;">${item.price === 0 ? "FREE" : Number(item.price).toFixed(2) + " €"}</small>
        </div>
        <button class="remove-btn" onclick="removeFromCart(${index})">Remove</button>
      `;
      itemsDiv.appendChild(el);
    });
  }

  if (totalEl) totalEl.textContent = total.toFixed(2) + " €";
}

function toggleCart() {
  const modal = document.getElementById("cart-modal");
  if (!modal) return;
  modal.classList.toggle("hidden");
  updateCartUI();
}

function checkout() {
  if (cart.length === 0) {
    showToast("Your cart is empty!");
    addLog("info", "Checkout attempted with empty cart.");
    return;
  }

  const total = cart.reduce((sum, item) => sum + (Number(item.price) || 0), 0).toFixed(2);
  const count = cart.length;

  orders.unshift({
    id: Math.floor(100000 + Math.random() * 900000),
    email: currentUser ? currentUser.email : "",
    username: currentUser ? currentUser.username : "Guest",
    items: cart.map(i => i.name),
    total,
    createdAt: new Date().toISOString()
  });
  localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders));

  if (isStaffUnlocked) {
    renderStaffContent();
  }

  addLog("order", `Order completed! Items: ${count} | Total: ${total} €`);
  alert("Order placed successfully! Thank you for shopping at NEXUS.");
  cart = [];
  updateCartUI();
  toggleCart();
}

function showToast(message) {
  const toast = document.getElementById("toast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.remove("hidden");

  if (toastTimeout) clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    toast.classList.add("hidden");
  }, 2500);
}

document.addEventListener("DOMContentLoaded", () => {
  renderProducts("all", "");
  updateAuthUI();
  renderLogs();
  addLog("system", "NEXUS Store session initialized.");
});