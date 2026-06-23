// ==========================================================================
// LAUNDRYPRO APP LOGIC - DATA STATE & SIMULATION ENGINE
// ==========================================================================

// --- DEFAULT INITIAL DATABASE STATE ---
const INITIAL_DATABASE = {
  users: {
    customers: [
      { name: "Zaidan", email: "zaidan@gmail.com", password: "12345", phone: "08123456789" },
      { name: "Amryad", email: "amryad@gmail.com", password: "12345", phone: "08119876543" },
      { name: "Naufal", email: "naufal@gmail.com", password: "12345", phone: "08561234567" }
    ],
    employees: [
      { name: "Erlin", id: "EMP01", rating: 4.8, speed: "96%", completed: 12 },
      { name: "Monika", id: "EMP02", rating: 4.6, speed: "88%", completed: 18 }
    ]
  },
  transactions: [
    {
      id: "TR4001",
      customerName: "Zaidan",
      customerPhone: "08123456789",
      weight: 5.0,
      service: "Reguler",
      laundryType: "Cuci + Setrika",
      totalPrice: 35000,
      paymentStatus: "Lunas",
      paymentMethod: "Bank Transfer",
      dateIn: "2026-06-20T09:00:00",
      dateOut: "2026-06-22T10:00:00",
      status: "Selesai",
      logs: {
        Masuk: "20/06/2026 09:00",
        Dicuci: "20/06/2026 14:00",
        Disetrika: "21/06/2026 10:00",
        Selesai: "22/06/2026 10:00"
      },
      employee: "Erlin"
    },
    {
      id: "TR4002",
      customerName: "Amryad",
      customerPhone: "08119876543",
      weight: 3.0,
      service: "Ekspres",
      laundryType: "Cuci Saja",
      totalPrice: 30000,
      paymentStatus: "Lunas",
      paymentMethod: "QRIS",
      dateIn: "2026-06-22T08:30:00",
      dateOut: "",
      status: "Dicuci",
      logs: {
        Masuk: "22/06/2026 08:30",
        Dicuci: "22/06/2026 11:00"
      },
      employee: "Monika"
    },
    {
      id: "TR4003",
      customerName: "Zaidan",
      customerPhone: "08123456789",
      weight: 5.0,
      service: "Reguler",
      laundryType: "Cuci + Setrika",
      totalPrice: 35000,
      paymentStatus: "Menunggu Konfirmasi",
      paymentMethod: "Bank Transfer",
      dateIn: "2026-06-22T15:00:00",
      dateOut: "",
      status: "Masuk",
      logs: {
        Masuk: "22/06/2026 15:00"
      },
      employee: "Erlin"
    },
    {
      id: "TR4004",
      customerName: "Naufal",
      customerPhone: "08561234567",
      weight: 4.0,
      service: "Reguler",
      laundryType: "Cuci + Setrika",
      totalPrice: 28000,
      paymentStatus: "Lunas",
      paymentMethod: "Cash",
      dateIn: "2026-06-21T09:30:00",
      dateOut: "2026-06-23T14:00:00",
      status: "Selesai",
      logs: {
        Masuk: "21/06/2026 09:30",
        Dicuci: "21/06/2026 13:00",
        Disetrika: "22/06/2026 09:00",
        Selesai: "23/06/2026 14:00"
      },
      employee: "Erlin"
    },
    {
      id: "TR4005",
      customerName: "Amryad",
      customerPhone: "08119876543",
      weight: 5.0,
      service: "Ekspres",
      laundryType: "Cuci + Setrika",
      totalPrice: 50000,
      paymentStatus: "Belum Bayar",
      paymentMethod: "",
      dateIn: "2026-06-23T08:00:00",
      dateOut: "",
      status: "Masuk",
      logs: {
        Masuk: "23/06/2026 08:00"
      },
      employee: "Monika"
    }
  ],
  simulationLogs: [
    { type: "system", text: "Sistem diinisialisasi dengan data default." }
  ]
};

// Global variables to hold active session & DB
let db = {};
let currentUser = null; // Customer
let currentEmployee = "Erlin"; // Logged in Employee
let activeRole = "customer"; // customer | employee | admin
let selectedTransactionId = null; // for details views
let currentVerifFilter = "pending"; // pending | all
let currentTransactionsTab = "Semua"; // status tab filter for employee

// --- DATE FORMATTER ---
function getFormattedDateTime(date = new Date()) {
  const d = new Date(date);
  const pad = (n) => n.toString().padStart(2, "0");
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// --- INIT APP ---
window.onload = function() {
  initDatabase();
  startClock();
  
  // Register PWA Service Worker
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js')
      .then(() => console.log('PWA Service Worker Terdaftar'))
      .catch(err => console.error('Registrasi Service Worker Gagal:', err));
  }
  
  // Simulation: splash screen fades out after 1.5s
  setTimeout(() => {
    const splash = document.getElementById("screen-splash");
    if (splash.classList.contains("active")) {
      showScreen("screen-welcome");
    }
  }, 1500);

  // Set default login form details
  currentUser = db.users.customers[0]; // Default is Zaidan
  
  // Render views initial states
  refreshAllViews();
  logSim("system", "Simulator siap. Silakan operasikan aplikasi melalui handphone.");
};

// --- DATABASE MANAGERS ---
function initDatabase() {
  const localDB = localStorage.getItem("laundry_db");
  if (!localDB) {
    db = JSON.parse(JSON.stringify(INITIAL_DATABASE));
    saveDatabase();
  } else {
    db = JSON.parse(localDB);
  }
}

function saveDatabase() {
  localStorage.setItem("laundry_db", JSON.stringify(db));
}

function resetDatabase() {
  if (confirm("Reset ulang seluruh transaksi dan data pengguna ke versi awal?")) {
    db = JSON.parse(JSON.stringify(INITIAL_DATABASE));
    saveDatabase();
    currentUser = db.users.customers[0];
    selectedTransactionId = null;
    refreshAllViews();
    logSim("system", "Database telah di-reset ke data default awal.");
    showScreen("screen-welcome");
    showNotification("Reset Berhasil", "Sistem kembali ke konfigurasi awal.", "♻️");
  }
}

// --- CLOCK ---
function startClock() {
  const timeEl = document.getElementById("status-time");
  setInterval(() => {
    const now = new Date();
    const hours = now.getHours().toString().padStart(2, "0");
    const minutes = now.getMinutes().toString().padStart(2, "0");
    timeEl.textContent = `${hours}:${minutes}`;
  }, 1000);
}

// --- SIMULATION LOGGING ---
function logSim(type, text) {
  const logsContainer = document.getElementById("sim-logs");
  const logItem = document.createElement("div");
  logItem.className = `log-item ${type}`;
  
  const now = new Date();
  const timeStr = `${now.getHours().toString().padStart(2, "0")}:${now.getMinutes().toString().padStart(2, "0")}:${now.getSeconds().toString().padStart(2, "0")}`;
  
  logItem.textContent = `[${timeStr}] ${text}`;
  logsContainer.appendChild(logItem);
  logsContainer.scrollTop = logsContainer.scrollHeight;
  
  // Save log in db
  if (!db.simulationLogs) db.simulationLogs = [];
  db.simulationLogs.push({ type, text, time: timeStr });
  saveDatabase();
}

// --- SCREEN NAVIGATION ---
function showScreen(screenId) {
  // Hide all screens
  const screens = document.querySelectorAll(".screen");
  screens.forEach(s => s.classList.remove("active"));
  
  // Show specified screen
  const target = document.getElementById(screenId);
  if (target) {
    target.classList.add("active");
  }
  
  // Special screen checks
  if (screenId === "screen-customer-home") {
    renderCustomerHome();
  } else if (screenId === "screen-customer-status-list") {
    renderCustomerStatusList();
  } else if (screenId === "screen-customer-status-detail") {
    renderCustomerStatusDetail();
  } else if (screenId === "screen-employee-home") {
    renderEmployeeHome();
  } else if (screenId === "screen-employee-verification") {
    renderEmployeeVerification();
  } else if (screenId === "screen-employee-transactions") {
    renderEmployeeTransactions();
  } else if (screenId === "screen-employee-detail") {
    renderEmployeeDetail();
  } else if (screenId === "screen-admin-dashboard") {
    renderAdminDashboard();
  }
}

// Sidebar Role Switcher
function switchRole(role) {
  activeRole = role;
  
  // Update active button state
  document.querySelectorAll(".role-btn").forEach(b => b.classList.remove("active"));
  document.getElementById(`btn-role-${role}`).classList.add("active");
  
  logSim("system", `Mengalihkan tampilan emulator ke peran: ${role.toUpperCase()}`);
  
  if (role === "customer") {
    if (currentUser) {
      showScreen("screen-customer-home");
    } else {
      showScreen("screen-login");
    }
  } else if (role === "employee") {
    showScreen("screen-employee-home");
  } else if (role === "admin") {
    showScreen("screen-admin-dashboard");
  }
  
  refreshAllViews();
}

function showWelcomeScreenDirect() {
  currentUser = null;
  showScreen("screen-welcome");
}

function bypassToAdmin() {
  currentUser = null;
  // Show login screen
  showScreen("screen-login");
  // Pre-fill with admin
  document.getElementById("login-username").value = "admin";
  document.getElementById("login-password").value = "";
  document.getElementById("login-password").placeholder = "Sandi: admin123";
  document.getElementById("login-password").focus();
}

// --- AUTHENTICATION ---
function handleLogin(e) {
  e.preventDefault();
  const username = document.getElementById("login-username").value.trim();
  const passwordInput = document.getElementById("login-password").value.trim();
  
  if (username.toLowerCase() === "admin") {
    if (passwordInput === "admin123") {
      logSim("admin", "Admin login via form login.");
      showNotification("Login Admin", "Akses administratif diberikan.", "🔑");
      switchRole("admin");
    } else {
      alert("Sandi Admin salah! (Gunakan sandi default: admin123)");
      logSim("admin", "Gagal login admin: Sandi salah.");
    }
  } else if (username.toLowerCase() === "erlin" || username.toLowerCase() === "monika") {
    if (passwordInput === "pegawai123") {
      currentEmployee = username.charAt(0).toUpperCase() + username.slice(1).toLowerCase();
      logSim("emp", `Pegawai '${currentEmployee}' login via form login.`);
      showNotification("Login Pegawai", `Pegawai ${currentEmployee} masuk ke sistem.`, "👔");
      switchRole("employee");
    } else {
      alert(`Sandi Pegawai '${username}' salah! (Gunakan sandi default: pegawai123)`);
      logSim("emp", `Gagal login pegawai '${username}': Sandi salah.`);
    }
  } else {
    // Simple validation for mock users (Customers)
    const customer = db.users.customers.find(c => c.name.toLowerCase() === username.toLowerCase());
    
    if (customer) {
      const validPassword = customer.password || "12345";
      if (passwordInput === validPassword || passwordInput === "12345") {
        currentUser = customer;
        logSim("cust", `Pelanggan '${currentUser.name}' berhasil login.`);
        showNotification("Selamat Datang!", `Halo ${currentUser.name}, senang melihat Anda kembali.`, "👤");
        switchRole("customer");
      } else {
        alert("Sandi Pelanggan salah! (Gunakan sandi Anda atau default: 12345)");
        logSim("cust", `Gagal login pelanggan '${username}': Sandi salah.`);
      }
    } else {
      alert("Nama pengguna tidak ditemukan! Silakan daftar akun baru terlebih dahulu.");
      logSim("system", `Gagal login: nama pengguna '${username}' tidak terdaftar.`);
    }
  }
}

function handleRegister(e) {
  e.preventDefault();
  const name = document.getElementById("reg-name").value.trim();
  const email = document.getElementById("reg-email").value.trim();
  const password = document.getElementById("reg-password").value;
  
  const existing = db.users.customers.find(c => c.name.toLowerCase() === name.toLowerCase());
  if (existing) {
    alert("Nama pengguna sudah terdaftar.");
    return;
  }
  
  const newCust = { name, email, password, phone: "0812-xxxx-xxxx" };
  db.users.customers.push(newCust);
  saveDatabase();
  currentUser = newCust;
  
  logSim("cust", `Pelanggan baru terdaftar: ${name} (${email})`);
  showNotification("Pendaftaran Berhasil", `Selamat datang ${name}!`, "🎉");
  switchRole("customer");
}

function logout(e) {
  if (e) e.preventDefault();
  logSim("system", "Pengguna melakukan logout.");
  currentUser = null;
  showScreen("screen-welcome");
}

// --- REFRESH VIEWS ---
function refreshAllViews() {
  if (activeRole === "customer" && currentUser) {
    renderCustomerHome();
    renderCustomerStatusList();
    if (selectedTransactionId) renderCustomerStatusDetail();
  } else if (activeRole === "employee") {
    renderEmployeeHome();
    renderEmployeeVerification();
    renderEmployeeTransactions();
    if (selectedTransactionId) renderEmployeeDetail();
  } else if (activeRole === "admin") {
    renderAdminDashboard();
  }
}

// --- NOTIFICATION TOAST GENERATOR ---
function showNotification(title, message, icon = "🔔") {
  const container = document.getElementById("notification-container");
  const notif = document.createElement("div");
  notif.className = "toast-notif";
  
  notif.innerHTML = `
    <div class="toast-icon">${icon}</div>
    <div class="toast-content">
      <h4>${title}</h4>
      <p>${message}</p>
    </div>
  `;
  
  container.appendChild(notif);
  
  // Slide in
  setTimeout(() => {
    notif.classList.add("show");
  }, 100);
  
  // Slide out and remove
  setTimeout(() => {
    notif.classList.remove("show");
    setTimeout(() => {
      notif.remove();
    }, 400);
  }, 4000);
}

// ==========================================================================
// ACTOR 1: PELANGGAN (CUSTOMER) FLOWS
// ==========================================================================

function navToCustomerTab(tab, event) {
  if (event) event.preventDefault();
  
  // Update nav UI active status
  const navTabs = document.querySelectorAll(".role-customer .bottom-nav .nav-tab");
  navTabs.forEach(t => t.classList.remove("active"));
  
  if (tab === "home") {
    if (event) event.currentTarget.classList.add("active");
    showScreen("screen-customer-home");
  } else if (tab === "status") {
    if (event) event.currentTarget.classList.add("active");
    showScreen("screen-customer-status-list");
  }
}

function renderCustomerHome() {
  document.getElementById("cust-name-display").textContent = currentUser.name;
  
  // Filter active and history transactions of current customer
  const myTrs = db.transactions.filter(t => t.customerName.toLowerCase() === currentUser.name.toLowerCase());
  
  // Render notification box with latest completed order if any
  const latestFinished = myTrs.find(t => t.status === "Selesai");
  const notifBox = document.getElementById("cust-home-notif");
  const notifMsg = document.getElementById("cust-home-notif-msg");
  
  if (latestFinished) {
    notifBox.style.display = "flex";
    notifMsg.textContent = `Cucian siap diambil! ${latestFinished.id} (${latestFinished.weight} kg, ${latestFinished.service.toLowerCase()})`;
    document.getElementById("cust-notif-dot").classList.remove("hidden");
  } else {
    notifBox.style.display = "none";
    document.getElementById("cust-notif-dot").classList.add("hidden");
  }
  
  // Render active orders
  const activeOrdersList = document.getElementById("cust-active-orders");
  activeOrdersList.innerHTML = "";
  
  const activeTrs = myTrs.filter(t => t.status !== "Selesai");
  
  if (activeTrs.length === 0) {
    activeOrdersList.innerHTML = `
      <div class="empty-state" style="padding: 20px; text-align: center; color: var(--text-muted); font-size: 12px; background: white; border-radius: 12px;">
        Belum ada cucian yang sedang diproses.
      </div>
    `;
  } else {
    activeTrs.forEach(t => {
      const card = document.createElement("div");
      card.className = "order-card";
      card.onclick = () => {
        selectedTransactionId = t.id;
        showScreen("screen-customer-status-detail");
      };
      
      const badgeClass = t.paymentStatus === "Lunas" ? "badge-paid" : "badge-unpaid";
      
      card.innerHTML = `
        <div class="order-card-left">
          <span class="tr-id">${t.id} <span class="badge ${badgeClass}">${t.paymentStatus}</span></span>
          <span class="tr-desc">${t.laundryType} • ${t.weight} kg • ${t.service}</span>
        </div>
        <div class="order-card-right">
          <span class="order-price">Rp ${(t.totalPrice).toLocaleString("id-ID")}</span>
          <span class="badge badge-status">${t.status}</span>
        </div>
      `;
      activeOrdersList.appendChild(card);
    });
  }
}

function showCustNotifications() {
  const myTrs = db.transactions.filter(t => t.customerName.toLowerCase() === currentUser.name.toLowerCase());
  const finished = myTrs.filter(t => t.status === "Selesai");
  
  if (finished.length > 0) {
    alert(`Notifikasi Laundry:\n\n` + finished.map(f => `📢 Cucian dengan No. Transaksi ${f.id} seberat ${f.weight}kg (${f.service}) SUDAH SELESAI dan siap diambil. Silakan lunasi pembayaran.`).join("\n\n"));
    document.getElementById("cust-notif-dot").classList.add("hidden");
  } else {
    alert("Tidak ada notifikasi baru saat ini.");
  }
}

function renderCustomerStatusList() {
  const container = document.getElementById("cust-status-list");
  container.innerHTML = "";
  
  const myTrs = db.transactions.filter(t => t.customerName.toLowerCase() === currentUser.name.toLowerCase());
  
  if (myTrs.length === 0) {
    container.innerHTML = `
      <div class="empty-state" style="padding: 40px; text-align: center; color: var(--text-muted); font-size: 13px;">
        🚗 Tidak ada riwayat transaksi ditemukan.
      </div>
    `;
    return;
  }
  
  myTrs.forEach(t => {
    const card = document.createElement("div");
    card.className = "order-card";
    card.onclick = () => {
      selectedTransactionId = t.id;
      showScreen("screen-customer-status-detail");
    };
    
    const payBadge = t.paymentStatus === "Lunas" ? "badge-paid" : "badge-unpaid";
    const serviceBadge = t.service === "Ekspres" ? "badge-expres" : "badge-status";
    
    card.innerHTML = `
      <div class="order-card-left">
        <span class="tr-id">${t.id}</span>
        <span class="tr-desc">${t.laundryType} • ${t.weight} kg</span>
        <span class="tr-desc" style="font-size: 9px;">Masuk: ${t.logs.Masuk || "-"}</span>
      </div>
      <div class="order-card-right">
        <span class="order-price">Rp ${(t.totalPrice).toLocaleString("id-ID")}</span>
        <div style="display:flex; gap: 4px; margin-top:4px;">
          <span class="badge ${payBadge}">${t.paymentStatus}</span>
          <span class="badge ${serviceBadge}">${t.status}</span>
        </div>
      </div>
    `;
    container.appendChild(card);
  });
}

function renderCustomerStatusDetail() {
  const t = db.transactions.find(tr => tr.id === selectedTransactionId);
  if (!t) return;
  
  document.getElementById("cust-detail-tr-id").textContent = `#${t.id}`;
  document.getElementById("cust-detail-service").textContent = `${t.service}`;
  document.getElementById("cust-detail-weight").textContent = `${t.weight} Kg`;
  document.getElementById("cust-detail-laundry-type").textContent = `${t.laundryType}`;
  document.getElementById("cust-detail-date-in").textContent = t.logs.Masuk;
  
  const payBadge = document.getElementById("cust-detail-payment-status");
  payBadge.textContent = t.paymentStatus;
  payBadge.className = `badge ${t.paymentStatus === "Lunas" ? "badge-paid" : "badge-unpaid"}`;
  
  document.getElementById("cust-detail-total").textContent = `Rp ${(t.totalPrice).toLocaleString("id-ID")}`;
  
  // Tracker Steps Setup
  setupTimelineTracker("cust", t);
  
  // Payment Action Area
  const actionArea = document.getElementById("cust-payment-action-area");
  if (t.paymentStatus === "Belum Bayar") {
    actionArea.innerHTML = `<button class="btn btn-primary" onclick="custPayOrder()">Proses Pembayaran</button>`;
  } else if (t.paymentStatus === "Menunggu Konfirmasi") {
    actionArea.innerHTML = `
      <div class="payment-details-box" style="text-align: center; background: var(--yellow-light); border-color: var(--yellow);">
        <strong style="color:var(--yellow); font-size:12px;">⏳ Menunggu Verifikasi Kasir</strong>
        <p style="font-size:10px; color:var(--text-main); margin-top:2px;">Bukti pembayaran Anda sedang diproses oleh staf kami.</p>
      </div>
    `;
  } else {
    actionArea.innerHTML = `
      <div class="payment-details-box" style="text-align: center; background: var(--green-light); border-color: var(--green);">
        <strong style="color:var(--green); font-size:12px;">✓ Lunas</strong>
        <p style="font-size:10px; color:var(--text-main); margin-top:2px;">Metode: ${t.paymentMethod}</p>
      </div>
    `;
  }
}

function setupTimelineTracker(prefix, t) {
  const steps = ["Masuk", "Dicuci", "Disetrika", "Selesai"];
  const currentStatus = t.status; // Masuk | Dicuci | Disetrika | Selesai
  
  let currentActiveIndex = steps.indexOf(currentStatus);
  
  steps.forEach((step, idx) => {
    const el = document.getElementById(`step-${prefix}-${step.toLowerCase()}`);
    const timeEl = document.getElementById(`time-${prefix}-${step.toLowerCase()}`);
    
    el.className = "timeline-item";
    
    if (idx < currentActiveIndex) {
      el.classList.add("completed");
      timeEl.textContent = t.logs[step] || "Selesai";
    } else if (idx === currentActiveIndex) {
      el.classList.add("active-step");
      timeEl.textContent = t.logs[step] || "Sedang berlangsung...";
    } else {
      timeEl.textContent = "Menunggu...";
    }
  });
}

function custPayOrder() {
  const t = db.transactions.find(tr => tr.id === selectedTransactionId);
  if (!t) return;
  
  document.getElementById("cust-pay-amount").textContent = `Rp ${(t.totalPrice).toLocaleString("id-ID")}`;
  showScreen("screen-customer-payment");
}

function backFromPayment() {
  showScreen("screen-customer-status-detail");
}

function submitPayment() {
  const t = db.transactions.find(tr => tr.id === selectedTransactionId);
  if (!t) return;
  
  const method = document.querySelector('input[name="payment-method"]:checked').value;
  
  t.paymentStatus = "Menunggu Konfirmasi";
  t.paymentMethod = method;
  saveDatabase();
  
  logSim("cust", `Pelanggan ${currentUser.name} mengajukan pembayaran ${method} untuk ${t.id}.`);
  showNotification("Menunggu Konfirmasi", "Pembayaran Anda sedang diproses oleh kasir.", "⏳");
  
  // Render Waiting page
  const box = document.getElementById("waiting-details-box");
  box.innerHTML = `
    <div><strong>No. Transaksi:</strong> ${t.id}</div>
    <div><strong>Metode Bayar:</strong> ${method}</div>
    <div><strong>Total Tagihan:</strong> Rp ${(t.totalPrice).toLocaleString("id-ID")}</div>
    <div><strong>Waktu Kirim:</strong> ${getFormattedDateTime()}</div>
  `;
  
  showScreen("screen-customer-payment-waiting");
}

function custQuickOrder(category) {
  logSim("cust", `Pelanggan ${currentUser.name} berminat melakukan pemesanan kategori ${category}.`);
  alert(`Simulasi Pemesanan ${category}:\n\nSilakan hubungi kasir atau minta pegawai untuk mendaftarkan pesanan ini di panel Registrasi Pegawai.`);
}


// ==========================================================================
// ACTOR 2: PEGAWAI (EMPLOYEE) FLOWS
// ==========================================================================

function navToEmployeeTab(tab, event) {
  if (event) event.preventDefault();
  
  const navTabs = document.querySelectorAll(".role-employee .bottom-nav .nav-tab");
  navTabs.forEach(t => t.classList.remove("active"));
  
  if (tab === "home") {
    if (event) event.currentTarget.classList.add("active");
    showScreen("screen-employee-home");
  } else if (tab === "verify") {
    if (event) event.currentTarget.classList.add("active");
    showScreen("screen-employee-verification");
  } else if (tab === "register") {
    if (event) event.currentTarget.classList.add("active");
    showScreen("screen-employee-register-customer");
  } else if (tab === "transactions") {
    if (event) event.currentTarget.classList.add("active");
    showScreen("screen-employee-transactions");
  }
}

function renderEmployeeHome() {
  // Update employee name display dynamically
  document.getElementById("emp-name-display").textContent = currentEmployee;
  
  // Count active process queues (status: Masuk, Dicuci, Disetrika)
  const activeQueues = db.transactions.filter(t => t.status !== "Selesai");
  document.getElementById("emp-queue-count").textContent = `Ada ${activeQueues.length} Antrean laundry hari ini.`;
  
  // Process cards
  const pendingContainer = document.getElementById("emp-pending-process");
  pendingContainer.innerHTML = "";
  
  if (activeQueues.length === 0) {
    pendingContainer.innerHTML = `
      <div style="font-size: 11px; color: var(--text-muted); padding: 10px;">
        Semua antrean selesai diproses!
      </div>
    `;
  } else {
    activeQueues.forEach(q => {
      const qCard = document.createElement("div");
      qCard.className = "queue-card";
      qCard.onclick = () => {
        selectedTransactionId = q.id;
        showScreen("screen-employee-detail");
      };
      
      qCard.innerHTML = `
        <h4>${q.customerName}</h4>
        <p>${q.id} • ${q.weight} kg</p>
        <div class="queue-status">${q.status}</div>
      `;
      pendingContainer.appendChild(qCard);
    });
  }
  
  // Recent transactions (show latest 4)
  const recentList = document.getElementById("emp-recent-transactions");
  recentList.innerHTML = "";
  
  const sorted = [...db.transactions].sort((a, b) => b.id.localeCompare(a.id)).slice(0, 4);
  sorted.forEach(t => {
    const card = document.createElement("div");
    card.className = "order-card";
    card.onclick = () => {
      selectedTransactionId = t.id;
      showScreen("screen-employee-detail");
    };
    
    const payBadge = t.paymentStatus === "Lunas" ? "badge-paid" : "badge-unpaid";
    
    card.innerHTML = `
      <div class="order-card-left">
        <span class="tr-id">${t.id} <span class="badge ${payBadge}">${t.paymentStatus}</span></span>
        <span class="tr-desc">${t.customerName} • ${t.laundryType} • ${t.weight} kg</span>
      </div>
      <div class="order-card-right">
        <span class="order-price">Rp ${(t.totalPrice).toLocaleString("id-ID")}</span>
        <span class="badge badge-status">${t.status}</span>
      </div>
    `;
    recentList.appendChild(card);
  });
}

function filterVerif(type) {
  currentVerifFilter = type;
  const tabs = document.querySelectorAll(".verif-tabs .v-tab");
  tabs[0].classList.toggle("active", type === "pending");
  tabs[1].classList.toggle("active", type === "all");
  
  renderEmployeeVerification();
}

function renderEmployeeVerification() {
  const container = document.getElementById("emp-verif-list");
  container.innerHTML = "";
  
  let list = db.transactions;
  
  if (currentVerifFilter === "pending") {
    list = db.transactions.filter(t => t.paymentStatus === "Menunggu Konfirmasi");
  } else {
    list = db.transactions.filter(t => t.paymentStatus === "Lunas");
  }
  
  if (list.length === 0) {
    container.innerHTML = `
      <div class="empty-state" style="padding: 40px; text-align: center; color: var(--text-muted); font-size: 12px;">
        Tidak ada transaksi pembayaran di kategori ini.
      </div>
    `;
    return;
  }
  
  list.forEach(t => {
    const card = document.createElement("div");
    card.className = "verif-card";
    
    let actionButtons = "";
    if (t.paymentStatus === "Menunggu Konfirmasi") {
      actionButtons = `
        <div class="verif-actions">
          <button class="v-btn v-btn-approve" onclick="verifyPayment('${t.id}', true)">Verifikasi</button>
          <button class="v-btn v-btn-reject" onclick="verifyPayment('${t.id}', false)">Tolak</button>
        </div>
      `;
    } else if (t.paymentStatus === "Belum Bayar" && t.paymentMethod === "Cash") {
      actionButtons = `
        <div class="verif-actions">
          <button class="v-btn v-btn-cash" onclick="verifyPayment('${t.id}', true)">Konfirmasi Tunai</button>
        </div>
      `;
    }
    
    card.innerHTML = `
      <div class="verif-header">
        <strong>${t.customerName} - ${t.id}</strong>
        <span class="badge ${t.paymentStatus === 'Lunas' ? 'badge-paid' : 'badge-unpaid'}">${t.paymentStatus}</span>
      </div>
      <div class="verif-body">
        <span>Metode: ${t.paymentMethod || 'Tunai'}</span>
        <span>Tagihan: <strong>Rp ${(t.totalPrice).toLocaleString("id-ID")}</strong> (${t.weight} kg, ${t.service})</span>
      </div>
      ${actionButtons}
    `;
    container.appendChild(card);
  });
}

function verifyPayment(trId, approved) {
  const t = db.transactions.find(tr => tr.id === trId);
  if (!t) return;
  
  if (approved) {
    t.paymentStatus = "Lunas";
    t.paymentMethod = t.paymentMethod || "Cash";
    logSim("emp", `Pegawai memverifikasi pembayaran LUNAS untuk ${t.id}.`);
    showNotification("Pembayaran Terverifikasi", `Transaksi ${t.id} (${t.customerName}) dinyatakan lunas.`, "💚");
    
    // Auto-update employee completed counts for statistics
    const employeeObj = db.users.employees.find(e => e.name === t.employee);
    if (employeeObj) {
      employeeObj.completed = (employeeObj.completed || 0) + 1;
    }
  } else {
    t.paymentStatus = "Belum Bayar";
    logSim("emp", `Pegawai MENOLAK bukti pembayaran untuk ${t.id}.`);
    showNotification("Pembayaran Ditolak", `Bukti pembayaran untuk ${t.id} dinyatakan tidak valid.`, "❌");
  }
  
  saveDatabase();
  refreshAllViews();
}

// Estimate price during input
function calculateRegPrice() {
  const weight = parseFloat(document.getElementById("emp-reg-weight").value) || 0;
  const service = document.querySelector('input[name="emp-reg-service"]:checked').value;
  const type = document.querySelector('input[name="emp-reg-laundry-type"]:checked').value;
  
  let baseRate = 7000; // Cuci + Setrika
  if (type === "Cuci Saja") baseRate = 5000;
  if (type === "Setrika Saja") baseRate = 5000;
  
  if (service === "Ekspres") {
    baseRate += 3000; // Ekspres premium
  }
  
  const totalPrice = weight * baseRate;
  document.getElementById("emp-reg-price-est").textContent = `Rp ${totalPrice.toLocaleString("id-ID")}`;
  return totalPrice;
}

function handleEmployeeRegisterLaundry(e) {
  e.preventDefault();
  
  const name = document.getElementById("emp-reg-cust-name").value.trim();
  const phone = document.getElementById("emp-reg-cust-phone").value.trim();
  const weight = parseFloat(document.getElementById("emp-reg-weight").value);
  const service = document.querySelector('input[name="emp-reg-service"]:checked').value;
  const laundryType = document.querySelector('input[name="emp-reg-laundry-type"]:checked').value;
  const paymentStatus = document.querySelector('input[name="emp-reg-pay-status"]:checked').value;
  
  const totalPrice = calculateRegPrice();
  
  // Check if customer exists in users list, if not insert
  let custObj = db.users.customers.find(c => c.name.toLowerCase() === name.toLowerCase());
  if (!custObj) {
    custObj = { name, email: `${name.toLowerCase()}@laundry.com`, password: "123", phone };
    db.users.customers.push(custObj);
  } else {
    // update phone
    custObj.phone = phone;
  }
  
  // Assign job randomly to employee
  const employees = db.users.employees;
  const activeEmployee = employees[Math.floor(Math.random() * employees.length)].name;
  
  // Generate transaction ID
  const nextTrNum = db.transactions.length + 4001; // sequential
  const nextTrId = `TR${nextTrNum}`;
  
  const newTr = {
    id: nextTrId,
    customerName: name,
    customerPhone: phone,
    weight,
    service,
    laundryType,
    totalPrice,
    paymentStatus,
    paymentMethod: paymentStatus === "Lunas" ? "Cash" : "",
    dateIn: new Date().toISOString(),
    dateOut: "",
    status: "Masuk",
    logs: {
      Masuk: getFormattedDateTime()
    },
    employee: activeEmployee
  };
  
  db.transactions.push(newTr);
  saveDatabase();
  
  logSim("emp", `Pegawai mendaftarkan transaksi baru: ${nextTrId} untuk Pelanggan ${name}.`);
  showNotification("Transaksi Baru", `Pesanan ${nextTrId} berhasil disimpan!`, "🧺");
  
  // Clear form
  document.getElementById("form-register-laundry").reset();
  document.getElementById("emp-reg-price-est").textContent = "Rp 0";
  
  // Auto-switch to newly registered detail or list
  selectedTransactionId = nextTrId;
  showScreen("screen-employee-detail");
}

function filterTransactionsTab(status) {
  currentTransactionsTab = status;
  
  const tabs = document.querySelectorAll(".status-filter-tabs .status-tab");
  tabs.forEach(t => {
    t.classList.toggle("active", t.getAttribute("data-status") === status);
  });
  
  renderEmployeeTransactions();
}

function renderEmployeeTransactions() {
  const container = document.getElementById("emp-transaction-list");
  container.innerHTML = "";
  
  const searchVal = document.getElementById("emp-search-input").value.trim().toLowerCase();
  
  let list = db.transactions;
  
  // Filter status tab
  if (currentTransactionsTab !== "Semua") {
    list = list.filter(t => t.status === currentTransactionsTab);
  }
  
  // Filter search bar
  if (searchVal) {
    list = list.filter(t => 
      t.id.toLowerCase().includes(searchVal) || 
      t.customerName.toLowerCase().includes(searchVal) || 
      t.customerPhone.includes(searchVal)
    );
  }
  
  // Sort reverse chronological
  list.sort((a, b) => b.id.localeCompare(a.id));
  
  if (list.length === 0) {
    container.innerHTML = `
      <div style="padding: 20px; text-align: center; color: var(--text-muted); font-size: 11px;">
        Tidak ada transaksi yang cocok.
      </div>
    `;
    return;
  }
  
  list.forEach(t => {
    const card = document.createElement("div");
    card.className = "order-card";
    card.onclick = () => {
      selectedTransactionId = t.id;
      showScreen("screen-employee-detail");
    };
    
    const payBadge = t.paymentStatus === "Lunas" ? "badge-paid" : "badge-unpaid";
    
    card.innerHTML = `
      <div class="order-card-left">
        <span class="tr-id">${t.id} <span class="badge ${payBadge}">${t.paymentStatus}</span></span>
        <span class="tr-desc">${t.customerName} • ${t.laundryType} • ${t.weight} kg</span>
      </div>
      <div class="order-card-right">
        <span class="order-price">Rp ${(t.totalPrice).toLocaleString("id-ID")}</span>
        <span class="badge badge-status">${t.status}</span>
      </div>
    `;
    container.appendChild(card);
  });
}

function filterEmployeeTransactions() {
  renderEmployeeTransactions();
}

function renderEmployeeDetail() {
  const t = db.transactions.find(tr => tr.id === selectedTransactionId);
  if (!t) return;
  
  document.getElementById("emp-detail-tr-id").textContent = `#${t.id}`;
  document.getElementById("emp-detail-name").textContent = t.customerName;
  document.getElementById("emp-detail-phone").textContent = t.customerPhone;
  document.getElementById("emp-detail-service").textContent = `${t.service}`;
  document.getElementById("emp-detail-weight").textContent = `${t.weight} Kg`;
  document.getElementById("emp-detail-laundry-type").textContent = `${t.laundryType}`;
  
  document.getElementById("emp-detail-date-in").textContent = t.logs.Masuk || "-";
  document.getElementById("emp-detail-date-out").textContent = t.dateOut ? getFormattedDateTime(t.dateOut) : "-";
  
  const payBadge = document.getElementById("emp-detail-payment-status");
  payBadge.textContent = t.paymentStatus;
  payBadge.className = `badge ${t.paymentStatus === 'Lunas' ? 'badge-paid' : 'badge-unpaid'}`;
  
  document.getElementById("emp-detail-total").textContent = `Rp ${(t.totalPrice).toLocaleString("id-ID")}`;
  
  // Timeline setup
  setupTimelineTracker("emp", t);
  
  // Status advancement buttons
  const actionArea = document.getElementById("emp-status-actions-area");
  actionArea.innerHTML = "";
  
  if (t.status === "Masuk") {
    actionArea.innerHTML = `<button class="btn btn-primary" onclick="advanceStatus('${t.id}', 'Dicuci')">⚙️ Mulai Proses Cuci</button>`;
  } else if (t.status === "Dicuci") {
    actionArea.innerHTML = `<button class="btn btn-primary" onclick="advanceStatus('${t.id}', 'Disetrika')">💨 Mulai Proses Setrika</button>`;
  } else if (t.status === "Disetrika") {
    actionArea.innerHTML = `<button class="btn btn-primary" onclick="advanceStatus('${t.id}', 'Selesai')">✓ Selesai & Siap Diambil</button>`;
  } else {
    actionArea.innerHTML = `
      <div style="font-size: 11px; color: var(--green); font-weight: 700; text-align: center; padding: 10px; background: var(--green-light); border-radius: 8px;">
        ✓ Pekerjaan Telah Selesai & Diserahkan
      </div>
    `;
  }
}

function advanceStatus(trId, nextStatus) {
  const t = db.transactions.find(tr => tr.id === trId);
  if (!t) return;
  
  t.status = nextStatus;
  t.logs[nextStatus] = getFormattedDateTime();
  
  if (nextStatus === "Selesai") {
    t.dateOut = new Date().toISOString();
  }
  
  saveDatabase();
  logSim("emp", `Pegawai mengubah status ${t.id} (${t.customerName}) menjadi: ${nextStatus.toUpperCase()}`);
  showNotification("Status Cucian Berubah", `Status pesanan ${t.id} diperbarui menjadi: ${nextStatus}.`, "👕");
  
  refreshAllViews();
}


// ==========================================================================
// ACTOR 3: ADMIN VIEW FLOWS
// ==========================================================================

function switchAdminTab(tabName) {
  // Toggle active tab buttons
  const tabs = document.querySelectorAll(".admin-tab-link");
  tabs.forEach(t => {
    t.classList.toggle("active", t.textContent.toLowerCase() === tabName);
  });
  
  // Toggle tab contents
  const contents = document.querySelectorAll(".admin-tab-content");
  contents.forEach(c => {
    c.classList.toggle("active", c.id === `tab-admin-${tabName}`);
  });
  
  renderAdminDashboard();
}

function renderAdminDashboard() {
  // Let's compute actual stats from db transactions to show in admin dashboard
  const trs = db.transactions;
  const customers = db.users.customers;
  const employees = db.users.employees;
  
  // Tab 1: Pengguna List Rendering
  const custContainer = document.getElementById("admin-customers-list");
  custContainer.innerHTML = "";
  customers.forEach(c => {
    const completedCount = trs.filter(t => t.customerName.toLowerCase() === c.name.toLowerCase() && t.status === "Selesai").length;
    const activeCount = trs.filter(t => t.customerName.toLowerCase() === c.name.toLowerCase() && t.status !== "Selesai").length;
    
    const div = document.createElement("div");
    div.className = "user-record-card";
    div.innerHTML = `
      <div class="user-avatar">${c.name.charAt(0).toUpperCase()}</div>
      <div class="user-details">
        <strong>${c.name}</strong>
        <span>WA: ${c.phone || '-'}</span>
      </div>
      <div class="user-stats">
        ${completedCount} Selesai / ${activeCount} Aktif
      </div>
    `;
    custContainer.appendChild(div);
  });

  const empContainer = document.getElementById("admin-employees-list");
  empContainer.innerHTML = "";
  employees.forEach(e => {
    const handleCount = trs.filter(t => t.employee === e.name).length;
    const div = document.createElement("div");
    div.className = "user-record-card";
    div.innerHTML = `
      <div class="user-avatar" style="background-color: var(--primary-color); color: white;">${e.name.charAt(0)}</div>
      <div class="user-details">
        <strong>${e.name} (${e.id})</strong>
        <span>Performa: ${e.speed} • ★ ${e.rating}</span>
      </div>
      <div class="user-stats">
        ${handleCount} Pesanan
      </div>
    `;
    empContainer.appendChild(div);
  });

  // Tab 2: Transaksi Analytics
  const baseTrCount = 240; // Historical base
  const expressTrs = trs.filter(t => t.service === "Ekspres").length;
  const regulerTrs = trs.filter(t => t.service === "Reguler").length;
  const totalTrs = baseTrCount + trs.length;
  
  const totalExpress = 89 + expressTrs;
  const totalReguler = 151 + regulerTrs;
  
  document.getElementById("admin-stat-total-tr").textContent = totalTrs;
  document.getElementById("admin-stat-express-tr").textContent = totalExpress;
  document.getElementById("admin-stat-reguler-tr").textContent = totalReguler;
  
  const expPct = ((totalExpress / totalTrs) * 100).toFixed(1);
  const regPct = (100 - parseFloat(expPct)).toFixed(1);
  
  document.getElementById("admin-stat-express-pct").textContent = `${expPct}% dari total`;
  document.getElementById("admin-stat-reguler-pct").textContent = `${regPct}% dari total`;
  
  // Custom bar chart rendering
  const chartContainer = document.getElementById("admin-chart-laundry-types");
  chartContainer.innerHTML = "";
  
  const types = ["Cuci + Setrika", "Cuci Saja", "Setrika Saja"];
  const typeCounts = types.map(type => {
    const dbCount = trs.filter(t => t.laundryType === type).length;
    // adding historical base ratios
    let base = 120; // for Cuci + Setrika
    if (type === "Cuci Saja") base = 70;
    if (type === "Setrika Saja") base = 50;
    return { name: type, value: base + dbCount };
  });
  
  const maxVal = Math.max(...typeCounts.map(t => t.value));
  typeCounts.forEach(t => {
    const pct = ((t.value / maxVal) * 100).toFixed(0);
    const row = document.createElement("div");
    row.className = "chart-bar-row";
    row.innerHTML = `
      <div class="chart-bar-labels">
        <span>${t.name}</span>
        <strong>${t.value} tr</strong>
      </div>
      <div class="chart-bar-container">
        <div class="chart-bar-fill" style="width: ${pct}%"></div>
      </div>
    `;
    chartContainer.appendChild(row);
  });

  // Tab 3: Keuangan
  const baseIncome = 8100000;
  const actualPaidValue = trs.filter(t => t.paymentStatus === "Lunas").reduce((sum, t) => sum + t.totalPrice, 0);
  const totalIncomeVal = baseIncome + actualPaidValue;
  
  const paidCount = 227 + trs.filter(t => t.paymentStatus === "Lunas").length;
  const unpaidCount = trs.filter(t => t.paymentStatus === "Belum Bayar").length;
  
  document.getElementById("admin-fin-total-income").textContent = `Rp ${(totalIncomeVal).toLocaleString("id-ID")}`;
  document.getElementById("admin-fin-paid-count").textContent = paidCount;
  document.getElementById("admin-fin-unpaid-count").textContent = unpaidCount;
  
  const finPaidPct = ((paidCount / (paidCount + unpaidCount)) * 100).toFixed(0);
  document.getElementById("admin-fin-paid-pct").textContent = `${finPaidPct}% sukses`;
  
  const statusEl = document.getElementById("admin-fin-unpaid-status");
  if (unpaidCount > 0) {
    statusEl.className = "stat-trend text-red";
    statusEl.textContent = `${unpaidCount} Tagihan tertunda`;
  } else {
    statusEl.className = "stat-trend text-teal";
    statusEl.textContent = "Sempurna";
  }
  
  // Payment methods chart share
  const paymentMethodsList = document.getElementById("admin-chart-payment-methods");
  paymentMethodsList.innerHTML = "";
  
  const methods = [
    { name: "Transfer Bank", base: 110, icon: "🏦" },
    { name: "E-Wallet", base: 60, icon: "📱" },
    { name: "QRIS", base: 45, icon: "📱" },
    { name: "Cash", base: 25, icon: "💵" }
  ];
  
  methods.forEach(m => {
    // Add real payments matching methods
    const realCount = trs.filter(t => t.paymentMethod === m.name && t.paymentStatus === "Lunas").length;
    m.val = m.base + realCount;
  });
  
  const totalPmCount = methods.reduce((sum, m) => sum + m.val, 0);
  
  methods.forEach(m => {
    const pmPct = ((m.val / totalPmCount) * 100).toFixed(0);
    const row = document.createElement("div");
    row.className = "method-row";
    row.innerHTML = `
      <span class="method-name">${m.icon} ${m.name}</span>
      <div class="method-progress-container">
        <div class="method-progress-fill" style="width: ${pmPct}%"></div>
      </div>
      <span class="method-val">${pmPct}% (${m.val})</span>
    `;
    paymentMethodsList.appendChild(row);
  });

  // Tab 4: Kinerja
  const kinerjaContainer = document.getElementById("admin-kinerja-list");
  kinerjaContainer.innerHTML = "";
  
  employees.forEach(e => {
    const jobsDone = e.completed;
    
    const card = document.createElement("div");
    card.className = "perf-card";
    card.innerHTML = `
      <div class="perf-header">
        <div class="perf-avatar">${e.name.charAt(0)}</div>
        <div class="perf-title">
          <strong>Pegawai: ${e.name}</strong>
          <span>ID: ${e.id}</span>
        </div>
        <div class="perf-badge">★ ${e.rating}</div>
      </div>
      <div class="perf-grid">
        <div class="perf-metric">
          <span class="pm-label">Efisiensi</span>
          <span class="pm-val" style="color:var(--primary-color)">${e.speed}</span>
        </div>
        <div class="perf-metric">
          <span class="pm-label">Selesai</span>
          <span class="pm-val">${jobsDone} pesanan</span>
        </div>
        <div class="perf-metric">
          <span class="pm-label">Aktivitas</span>
          <span class="pm-val" style="color:var(--green)">Aktif</span>
        </div>
      </div>
    `;
    kinerjaContainer.appendChild(card);
  });
}

// ==========================================================================
// SIMULATION TRIGGERS & TRIGGERS FROM OUTSIDE EMULATOR PANEL
// ==========================================================================

// Trigger 1: Progress first active customer laundry
function simTriggerStatusChange() {
  // Find first transaction that is not Selesai
  const activeTr = db.transactions.find(t => t.status !== "Selesai");
  
  if (!activeTr) {
    logSim("system", "Simulasi Gagal: Tidak ada transaksi cucian aktif untuk diperbarui.");
    alert("Tidak ada antrean cucian aktif!");
    return;
  }
  
  const steps = ["Masuk", "Dicuci", "Disetrika", "Selesai"];
  const currentIdx = steps.indexOf(activeTr.status);
  const nextStatus = steps[currentIdx + 1];
  
  if (nextStatus) {
    advanceStatus(activeTr.id, nextStatus);
    logSim("system", `[Simulasi Pegawai] Memajukan cucian ${activeTr.id} ke status: ${nextStatus}`);
  }
}

// Trigger 2: Add random mock transaction from staff
function simTriggerNewOrder() {
  const names = ["Rian", "Cynthia", "Farhan", "Kiki", "Siti"];
  const selectName = names[Math.floor(Math.random() * names.length)];
  
  const serviceType = Math.random() > 0.4 ? "Reguler" : "Ekspres";
  const weightVal = parseFloat((2 + Math.random() * 6).toFixed(1));
  const types = ["Cuci + Setrika", "Cuci Saja", "Setrika Saja"];
  const selectType = types[Math.floor(Math.random() * types.length)];
  
  let rate = 7000;
  if (selectType === "Cuci Saja") rate = 5000;
  if (selectType === "Setrika Saja") rate = 5000;
  if (serviceType === "Ekspres") rate += 3000;
  
  const finalPrice = Math.round(weightVal * rate);
  const employees = db.users.employees;
  const selectEmp = employees[Math.floor(Math.random() * employees.length)].name;
  const nextNum = db.transactions.length + 4001;
  const trId = `TR${nextNum}`;
  
  const order = {
    id: trId,
    customerName: selectName,
    customerPhone: `0812${Math.floor(Math.random() * 89999999 + 10000000)}`,
    weight: weightVal,
    service: serviceType,
    laundryType: selectType,
    totalPrice: finalPrice,
    paymentStatus: "Belum Bayar",
    paymentMethod: "",
    dateIn: new Date().toISOString(),
    dateOut: "",
    status: "Masuk",
    logs: {
      Masuk: getFormattedDateTime()
    },
    employee: selectEmp
  };
  
  db.transactions.push(order);
  saveDatabase();
  
  logSim("system", `[Simulasi Pegawai] Pesanan baru terdaftar: ${trId} untuk ${selectName} seharga Rp ${finalPrice.toLocaleString("id-ID")}`);
  showNotification("Antrean Ditambahkan", `Cucian baru ${trId} (${selectName}) masuk sistem.`, "🧺");
  
  refreshAllViews();
}

// Trigger 3: Customer pays transfer
function simTriggerPaymentRequest() {
  // Find first unpaid transaction
  const unpaid = db.transactions.find(t => t.paymentStatus === "Belum Bayar");
  
  if (!unpaid) {
    logSim("system", "Simulasi Gagal: Tidak ada transaksi yang Belum Bayar.");
    alert("Tidak ada transaksi laundry yang berstatus Belum Bayar.");
    return;
  }
  
  const methods = ["Bank Transfer", "QRIS", "E-Wallet"];
  const method = methods[Math.floor(Math.random() * methods.length)];
  
  unpaid.paymentStatus = "Menunggu Konfirmasi";
  unpaid.paymentMethod = method;
  saveDatabase();
  
  logSim("system", `[Simulasi Pelanggan] Pelanggan ${unpaid.customerName} mentransfer dana via ${method} untuk ${unpaid.id}`);
  showNotification("Pengajuan Pembayaran", `${unpaid.customerName} mengirim bukti bayar (${unpaid.id}).`, "💳");
  
  refreshAllViews();
}
