const FALLBACK_PACKAGES = [
  { id: "PKG-01", name: "Paket Pas Foto Studio", room: "Studio Utama", duration: 10, price: 35000, thumb: "./assets/toga-1.jpg" },
  { id: "PKG-02", name: "Paket Wisuda Personal (Silver)", room: "Studio Utama", duration: 20, price: 250000, thumb: "./assets/toga-1.jpg" },
  { id: "PKG-03", name: "Paket Couple Studio", room: "Studio Utama", duration: 25, price: 400000, thumb: "./assets/senja-1.jpg" },
  { id: "PKG-04", name: "Paket Wisuda Keluarga (Gold)", room: "Studio Utama", duration: 30, price: 450000, thumb: "./assets/toga-2.jpg" },
  { id: "PKG-05", name: "Paket Grup / Sahabat", room: "Studio Utama", duration: 30, price: 550000, thumb: "./assets/senja-1.jpg" },
  { id: "PKG-06", name: "Add-on: Tambah Durasi 15 Menit", room: "Studio Utama", duration: 15, price: 75000, thumb: "./assets/toga-1.jpg" },
  { id: "PRT-4R", name: "Cetak 4R", room: "Studio Utama", duration: 0, price: 5000 },
  { id: "PRT-5R", name: "Cetak 5R", room: "Studio Utama", duration: 0, price: 10000 },
  { id: "PRT-6R", name: "Cetak 6R", room: "Studio Utama", duration: 0, price: 15000 },
  { id: "PRT-8R", name: "Cetak 8R", room: "Studio Utama", duration: 0, price: 25000 },
  { id: "PRT-10R", name: "Cetak 10R", room: "Studio Utama", duration: 0, price: 40000 },
  { id: "PRT-12R", name: "Cetak 12R", room: "Studio Utama", duration: 0, price: 65000 },
  { id: "PRT-16R", name: "Cetak 16R", room: "Studio Utama", duration: 0, price: 120000 },
  { id: "PRT-20R", name: "Cetak 20R", room: "Studio Utama", duration: 0, price: 200000 }
];

const EDIT_PRICES = {
  none: 0,
  "color-grading": 10000,
  "retouch-pro": 25000
};

const STORAGE_KEY = "studio_kita_orders_v1";

// Window Elements
const windowQueueEl = document.getElementById("window-queue");
const windowSessionEl = document.getElementById("window-session");
const windowCheckoutEl = document.getElementById("window-checkout");

// Header & Queue Dropdown
const nextQueueNumberEl = document.getElementById("next-queue-number");
const toggleQueueDropdownBtn = document.getElementById("toggle-queue-dropdown-btn");
const queueDropdownPanelEl = document.getElementById("queue-dropdown-panel");
const activeQueueSummaryEl = document.getElementById("active-queue-summary");
const queueDropdownCountEl = document.getElementById("queue-dropdown-count");
const activeQueueListBodyEl = document.getElementById("active-queue-list-body");
const resetBtn = document.getElementById("reset-btn");

// Window 1 Elements
const openPickerBtn = document.getElementById("open-package-picker-btn");
const pickerDrawerEl = document.getElementById("package-picker-drawer");
const saveSelectionBtn = document.getElementById("save-package-selection-btn");
const selectedSummaryEl = document.getElementById("selected-package-summary");
const packageChecklistEl = document.getElementById("package-checklist");
const durationDisplayEl = document.getElementById("duration-display");
const priceDisplayEl = document.getElementById("price-display");
const queueFormEl = document.getElementById("queue-form");

// Window 2 Elements
const sessionTitleEl = document.getElementById("session-title");
const sessionSubtitleEl = document.getElementById("session-subtitle");
const sessionInfoBarEl = document.getElementById("session-info-bar");
const sessionTimerDisplayEl = document.getElementById("session-timer-display");
const toggleTimerBtn = document.getElementById("toggle-timer-btn");
const resetTimerBtn = document.getElementById("reset-timer-btn");
const uploadSessionPhotosInput = document.getElementById("upload-session-photos");
const sessionPhotoGridEl = document.getElementById("session-photo-grid");
const selectedPhotoCountEl = document.getElementById("selected-photo-count");
const editCostDisplayEl = document.getElementById("edit-cost-display");
const backToQueueBtn = document.getElementById("back-to-queue-btn");
const proceedToWindow3Btn = document.getElementById("proceed-to-window3-btn");

// Window 3 Elements
const checkoutTitleEl = document.getElementById("checkout-title");
const checkoutSummaryBoxEl = document.getElementById("checkout-summary-box");
const backToSessionBtn = document.getElementById("back-to-session-btn");
const finishAllBtn = document.getElementById("finish-all-btn");

let serviceInstance = null;
let timerInterval = null;

let state = {
  orders: [],
  packages: FALLBACK_PACKAGES,
  activeOrder: null,
  selectedDuration: 10,
  selectedPrice: 0,
  selectedNames: [],
  remainingSeconds: 600,
  timerRunning: false
};

function saveOrdersSafe(ordersList) {
  try {
    if (serviceInstance && typeof serviceInstance.saveOrders === "function") {
      serviceInstance.saveOrders(ordersList);
      return;
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(ordersList));
  } catch {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(ordersList));
  }
}

function loadOrdersSafe() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {}
  return [];
}

function createOrderSafe(raw) {
  if (serviceInstance && typeof serviceInstance.createOrderInstance === "function") {
    try {
      return serviceInstance.createOrderInstance(raw);
    } catch {}
  }
  return raw;
}

function showWindow(target) {
  windowQueueEl?.classList.add("hidden");
  windowSessionEl?.classList.add("hidden");
  windowCheckoutEl?.classList.add("hidden");

  if (target === "session") {
    windowSessionEl?.classList.remove("hidden");
  } else if (target === "checkout") {
    windowCheckoutEl?.classList.remove("hidden");
  } else {
    windowQueueEl?.classList.remove("hidden");
  }
}

function generateNextQueueCode() {
  const nextNum = state.orders.length + 1;
  return `A-${String(nextNum).padStart(3, "0")}`;
}

function renderActiveQueueDropdown() {
  const activeItems = state.orders.filter((item) => item && item.status !== "Selesai");

  if (activeQueueSummaryEl) {
    activeQueueSummaryEl.textContent = `Lihat Antrian (${activeItems.length})`;
  }
  if (queueDropdownCountEl) {
    queueDropdownCountEl.textContent = `${activeItems.length} sesi`;
  }
  if (!activeQueueListBodyEl) return;

  if (activeItems.length === 0) {
    activeQueueListBodyEl.innerHTML = `<div class="empty-queue-text">Belum ada antrian aktif.</div>`;
    return;
  }

  activeQueueListBodyEl.innerHTML = activeItems
    .map(
      (item) => `
      <div class="queue-dropdown-item" data-order-id="${item.id}" title="Klik untuk buka sesi ini">
        <div>
          <div><strong>${item.id}</strong> — ${item.clientName || "Klien"}</div>
          <div class="queue-item-sub">${item.packageName || "Paket Studio"}</div>
        </div>
        <span class="queue-status-tag">${item.status || "Menunggu"}</span>
      </div>
    `
    )
    .join("");
}

activeQueueListBodyEl?.addEventListener("click", (e) => {
  const row = e.target.closest(".queue-dropdown-item");
  if (!row) return;
  const orderId = row.dataset.orderId;
  const found = state.orders.find((o) => o.id === orderId);
  if (found) {
    queueDropdownPanelEl?.classList.add("hidden");
    openSessionWindow(found);
  }
});

function updateQueuePreview() {
  if (nextQueueNumberEl) {
    nextQueueNumberEl.textContent = generateNextQueueCode();
  }
  renderActiveQueueDropdown();
}

toggleQueueDropdownBtn?.addEventListener("click", (e) => {
  e.stopPropagation();
  queueDropdownPanelEl?.classList.toggle("hidden");
});

document.addEventListener("click", (e) => {
  if (
    queueDropdownPanelEl &&
    !queueDropdownPanelEl.classList.contains("hidden") &&
    !queueDropdownPanelEl.contains(e.target) &&
    !toggleQueueDropdownBtn?.contains(e.target)
  ) {
    queueDropdownPanelEl.classList.add("hidden");
  }
});

function isPrintItem(pkg) {
  const name = String(pkg.name || "").toLowerCase();
  const id = String(pkg.id || "").toUpperCase();
  return id.startsWith("PRT-") || name.startsWith("cetak");
}

function getThumbForPackage(pkg, index) {
  if (pkg.thumb) return pkg.thumb;
  const defaults = ["./assets/toga-1.jpg", "./assets/toga-2.jpg", "./assets/senja-1.jpg"];
  return defaults[index % defaults.length];
}

function renderPackageChecklist() {
  if (!packageChecklistEl) return;
  const list = Array.isArray(state.packages) && state.packages.length ? state.packages : FALLBACK_PACKAGES;

  const photoPackages = list.filter((pkg) => !isPrintItem(pkg));
  const printItems = list.filter((pkg) => isPrintItem(pkg));

  const photoCardsHtml = photoPackages
    .map((pkg, idx) => {
      const thumb = getThumbForPackage(pkg, idx);
      const durText = Number(pkg.duration || 0) > 0 ? `${pkg.duration} mnt` : "Sesi";
      return `
        <label class="catalog-card">
          <img src="${thumb}" alt="${pkg.name}" />
          <div class="catalog-card-top">
            <input
              type="checkbox"
              class="pkg-checkbox"
              value="${pkg.id}"
              data-price="${Number(pkg.price || 0)}"
              data-duration="${Number(pkg.duration || 0)}"
              data-name="${pkg.name}"
            />
            <span>${pkg.name}</span>
          </div>
          <div class="catalog-card-meta">
            <span>${durText}</span>
            <strong>Rp ${Number(pkg.price || 0).toLocaleString("id-ID")}</strong>
          </div>
        </label>
      `;
    })
    .join("");

  const printChecksHtml = printItems
    .map(
      (pkg) => `
      <label class="print-check-item">
        <span class="print-check-left">
          <input
            type="checkbox"
            class="pkg-checkbox"
            value="${pkg.id}"
            data-price="${Number(pkg.price || 0)}"
            data-duration="${Number(pkg.duration || 0)}"
            data-name="${pkg.name}"
          />
          <span>${pkg.name}</span>
        </span>
        <strong>Rp ${Number(pkg.price || 0).toLocaleString("id-ID")}</strong>
      </label>
    `
    )
    .join("");

  packageChecklistEl.innerHTML = `
    <div>
      <div class="catalog-section-title">Paket Foto & Durasi</div>
      <div class="photo-pkg-grid">${photoCardsHtml}</div>
    </div>
    <div>
      <div class="catalog-section-title">Tambahan Cetak (Centang)</div>
      <div class="print-check-list">${printChecksHtml}</div>
    </div>
  `;
}

function recalculateSelection() {
  const checked = [...(packageChecklistEl?.querySelectorAll(".pkg-checkbox:checked") || [])];
  const totalPrice = checked.reduce((sum, el) => sum + Number(el.dataset.price || 0), 0);
  const totalDuration = checked.reduce((sum, el) => sum + Number(el.dataset.duration || 0), 0);

  state.selectedPrice = totalPrice;
  state.selectedDuration = totalDuration > 0 ? totalDuration : 10;
  state.selectedNames = checked.map((el) => el.dataset.name);

  if (durationDisplayEl) durationDisplayEl.value = `${state.selectedDuration} Menit`;
  if (priceDisplayEl) priceDisplayEl.value = `Rp ${state.selectedPrice.toLocaleString("id-ID")}`;

  if (selectedSummaryEl) {
    selectedSummaryEl.textContent =
      state.selectedNames.length > 0
        ? `${state.selectedNames.join(" + ")} (${state.selectedNames.length} item)`
        : "Pilih Paket Foto & Tambahan Cetak (Klik untuk membuka)";
  }
}

openPickerBtn?.addEventListener("click", () => {
  pickerDrawerEl?.classList.toggle("hidden");
});

packageChecklistEl?.addEventListener("change", recalculateSelection);

saveSelectionBtn?.addEventListener("click", () => {
  recalculateSelection();
  pickerDrawerEl?.classList.add("hidden");
});

queueFormEl?.addEventListener("submit", (e) => {
  e.preventDefault();

  const clientName = document.getElementById("client-name")?.value.trim();
  recalculateSelection();

  if (!clientName) return;
  if (state.selectedNames.length === 0) {
    pickerDrawerEl?.classList.remove("hidden");
    alert("Klik pilihan paket dan pilih minimal satu paket foto atau cetak terlebih dahulu.");
    return;
  }

  const queueCode = generateNextQueueCode();
  const packageName = state.selectedNames.join(" + ");
  const today = new Date().toISOString().slice(0, 10);

  const newOrderRaw = {
    id: queueCode,
    type: "studio",
    clientName,
    packageName,
    sessionDate: today,
    basePrice: state.selectedPrice,
    status: "Sedang Sesi & Seleksi",
    studioRoom: "Studio Utama",
    durationMinutes: state.selectedDuration,
    photos: [
      {
        id: `P-${state.orders.length + 1}01`,
        title: "Pose Studio 1",
        url: "./assets/toga-1.jpg",
        isSelected: false,
        editType: "none",
        editNote: ""
      },
      {
        id: `P-${state.orders.length + 1}02`,
        title: "Pose Studio 2",
        url: "./assets/toga-2.jpg",
        isSelected: false,
        editType: "none",
        editNote: ""
      },
      {
        id: `P-${state.orders.length + 1}03`,
        title: "Pose Studio 3",
        url: "./assets/senja-1.jpg",
        isSelected: false,
        editType: "none",
        editNote: ""
      }
    ]
  };

  const createdOrder = createOrderSafe(newOrderRaw);
  state.orders.push(createdOrder);
  saveOrdersSafe(state.orders);
  renderActiveQueueDropdown();

  openSessionWindow(createdOrder);
});

// ================= WINDOW 2 LOGIC =================

function formatSeconds(sec) {
  const mins = Math.floor(sec / 60);
  const rem = sec % 60;
  return `${String(mins).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
}

function stopTimer() {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
  state.timerRunning = false;
  if (toggleTimerBtn) toggleTimerBtn.textContent = "Mulai Timer";
}

function updateTimerUI() {
  if (sessionTimerDisplayEl) {
    sessionTimerDisplayEl.textContent = formatSeconds(state.remainingSeconds);
  }
}

toggleTimerBtn?.addEventListener("click", () => {
  if (state.timerRunning) {
    stopTimer();
    return;
  }

  state.timerRunning = true;
  toggleTimerBtn.textContent = "Jeda Timer";
  timerInterval = setInterval(() => {
    if (state.remainingSeconds > 0) {
      state.remainingSeconds -= 1;
      updateTimerUI();
    } else {
      stopTimer();
      alert("Waktu sesi pemotretan di Studio Utama telah habis!");
    }
  }, 1000);
});

resetTimerBtn?.addEventListener("click", () => {
  stopTimer();
  const dur = Number(state.activeOrder?.durationMinutes || 10);
  state.remainingSeconds = dur * 60;
  updateTimerUI();
});

function calculateEditCost(order) {
  if (!order || !Array.isArray(order.photos)) return 0;
  return order.photos.reduce((sum, photo) => {
    if (!photo.isSelected) return sum;
    return sum + (EDIT_PRICES[photo.editType] || 0);
  }, 0);
}

function updateSessionCounters() {
  const order = state.activeOrder;
  if (!order) return;
  const selectedPhotos = (order.photos || []).filter((p) => p.isSelected);
  const editCost = calculateEditCost(order);

  if (selectedPhotoCountEl) selectedPhotoCountEl.textContent = String(selectedPhotos.length);
  if (editCostDisplayEl) editCostDisplayEl.textContent = `Rp ${editCost.toLocaleString("id-ID")}`;
}

function renderSessionPhotos() {
  const order = state.activeOrder;
  if (!order || !sessionPhotoGridEl) return;

  const photos = Array.isArray(order.photos) ? order.photos : [];
  sessionPhotoGridEl.innerHTML = photos
    .map(
      (photo, idx) => `
      <div class="photo-select-card ${photo.isSelected ? "selected" : ""}" data-photo-index="${idx}">
        <div class="photo-thumb-wrap">
          <img src="${photo.url}" alt="${photo.title}" />
          <label class="photo-check-badge">
            <input type="checkbox" class="photo-pick-checkbox" data-index="${idx}" ${photo.isSelected ? "checked" : ""} />
            <span>${photo.isSelected ? "Dipilih ✓" : "Pilih Foto"}</span>
          </label>
        </div>

        <div class="photo-card-body">
          <div class="photo-card-title">${photo.title}</div>

          <select class="photo-edit-select" data-index="${idx}">
            <option value="none" ${photo.editType === "none" ? "selected" : ""}>Tanpa Edit (Rp 0)</option>
            <option value="color-grading" ${photo.editType === "color-grading" ? "selected" : ""}>Color Grading (+Rp 10.000)</option>
            <option value="retouch-pro" ${photo.editType === "retouch-pro" ? "selected" : ""}>Retouch Kulit & Blemish (+Rp 25.000)</option>
          </select>

          <input
            type="text"
            class="photo-edit-note"
            data-index="${idx}"
            value="${photo.editNote || ""}"
            placeholder="Catatan edit (opsional)..."
          />
        </div>
      </div>
    `
    )
    .join("");

  updateSessionCounters();
}

sessionPhotoGridEl?.addEventListener("change", (e) => {
  const order = state.activeOrder;
  if (!order) return;

  if (e.target.classList.contains("photo-pick-checkbox")) {
    const idx = Number(e.target.dataset.index);
    if (order.photos[idx]) {
      order.photos[idx].isSelected = e.target.checked;
      saveOrdersSafe(state.orders);
      renderSessionPhotos();
    }
  } else if (e.target.classList.contains("photo-edit-select")) {
    const idx = Number(e.target.dataset.index);
    if (order.photos[idx]) {
      order.photos[idx].editType = e.target.value;
      if (e.target.value !== "none") {
        order.photos[idx].isSelected = true;
      }
      saveOrdersSafe(state.orders);
      renderSessionPhotos();
    }
  }
});

sessionPhotoGridEl?.addEventListener("input", (e) => {
  const order = state.activeOrder;
  if (!order) return;

  if (e.target.classList.contains("photo-edit-note")) {
    const idx = Number(e.target.dataset.index);
    if (order.photos[idx]) {
      order.photos[idx].editNote = e.target.value;
      saveOrdersSafe(state.orders);
    }
  }
});

uploadSessionPhotosInput?.addEventListener("change", (e) => {
  const order = state.activeOrder;
  const files = [...(e.target.files || [])];
  if (!order || files.length === 0) return;

  files.forEach((file, i) => {
    const objectUrl = URL.createObjectURL(file);
    order.photos.push({
      id: `P-${Date.now()}-${i}`,
      title: file.name.replace(/\.[^/.]+$/, ""),
      url: objectUrl,
      isSelected: true,
      editType: "none",
      editNote: ""
    });
  });

  saveOrdersSafe(state.orders);
  renderSessionPhotos();
  uploadSessionPhotosInput.value = "";
});

function openSessionWindow(order) {
  stopTimer();
  state.activeOrder = order;
  const dur = Number(order.durationMinutes || 10);
  state.remainingSeconds = dur * 60;
  updateTimerUI();

  if (sessionTitleEl) {
    sessionTitleEl.textContent = `Nomor Antrian ${order.id} — ${order.clientName}`;
  }
  if (sessionSubtitleEl) {
    sessionSubtitleEl.textContent = `Paket: ${order.packageName} • Lokasi: Studio Utama (Indoor)`;
  }
  if (sessionInfoBarEl) {
    sessionInfoBarEl.innerHTML = `
      <div><strong>Durasi Sesi:</strong> ${dur} Menit</div>
      <div><strong>Biaya Paket & Cetak Awal:</strong> Rp ${Number(order.basePrice || 0).toLocaleString("id-ID")}</div>
    `;
  }

  renderSessionPhotos();
  showWindow("session");
}

proceedToWindow3Btn?.addEventListener("click", () => {
  const order = state.activeOrder;
  if (!order) return;

  const selectedPhotos = (order.photos || []).filter((p) => p.isSelected);
  if (selectedPhotos.length === 0) {
    alert("Pilih minimal 1 foto klien terlebih dahulu sebelum lanjut ke pembayaran.");
    return;
  }

  stopTimer();
  order.status = "Menunggu Pembayaran";
  saveOrdersSafe(state.orders);
  renderActiveQueueDropdown();

  const editCost = calculateEditCost(order);
  const grandTotal = Number(order.basePrice || 0) + editCost;

  if (checkoutTitleEl) {
    checkoutTitleEl.textContent = `Checkout ${order.id} — ${order.clientName}`;
  }
  if (checkoutSummaryBoxEl) {
    checkoutSummaryBoxEl.innerHTML = `
      <div><strong>Paket & Tambahan Cetak:</strong> ${order.packageName}</div>
      <div><strong>Jumlah Foto Dipilih:</strong> ${selectedPhotos.length} foto</div>
      <div><strong>Biaya Paket & Cetak:</strong> Rp ${Number(order.basePrice || 0).toLocaleString("id-ID")}</div>
      <div><strong>Biaya Edit Tambahan:</strong> Rp ${editCost.toLocaleString("id-ID")}</div>
      <div><strong>Total Akhir Tagihan:</strong> <span class="accent-text">Rp ${grandTotal.toLocaleString("id-ID")}</span></div>
    `;
  }

  showWindow("checkout");
});

backToSessionBtn?.addEventListener("click", () => {
  if (state.activeOrder) {
    state.activeOrder.status = "Sedang Sesi & Seleksi";
    saveOrdersSafe(state.orders);
    renderActiveQueueDropdown();
    showWindow("session");
  }
});

finishAllBtn?.addEventListener("click", () => {
  if (state.activeOrder) {
    state.activeOrder.status = "Selesai";
    saveOrdersSafe(state.orders);
  }
  resetFormState();
  showWindow("queue");
});

function resetFormState() {
  stopTimer();
  queueFormEl?.reset();
  pickerDrawerEl?.classList.add("hidden");
  state.selectedPrice = 0;
  state.selectedDuration = 10;
  state.selectedNames = [];
  if (durationDisplayEl) durationDisplayEl.value = "10 Menit";
  if (priceDisplayEl) priceDisplayEl.value = "Rp 0";
  if (selectedSummaryEl) {
    selectedSummaryEl.textContent = "Pilih Paket Foto & Tambahan Cetak (Klik untuk membuka)";
  }
  updateQueuePreview();
}

backToQueueBtn?.addEventListener("click", () => {
  resetFormState();
  showWindow("queue");
});

resetBtn?.addEventListener("click", () => {
  localStorage.removeItem(STORAGE_KEY);
  state.orders = [];
  state.activeOrder = null;
  queueDropdownPanelEl?.classList.add("hidden");
  resetFormState();
  showWindow("queue");
});

async function initApp() {
  showWindow("queue");
  renderPackageChecklist();

  try {
    const mod = await import("./StudioService.js");
    if (mod?.StudioService) {
      serviceInstance = new mod.StudioService("./data/studio-data.json");
    }
  } catch {
    serviceInstance = null;
  }

  try {
    const res = await fetch("./data/studio-data.json");
    if (res.ok) {
      const json = await res.json();
      if (Array.isArray(json.packages) && json.packages.length > 0) {
        state.packages = json.packages;
        renderPackageChecklist();
      }
    }
  } catch {}

  state.orders = loadOrdersSafe();
  updateQueuePreview();
}

initApp();
