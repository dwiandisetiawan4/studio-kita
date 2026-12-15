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

const STORAGE_KEY = "studio_kita_orders_v1";

const windowQueueEl = document.getElementById("window-queue");
const windowNextEl = document.getElementById("window-next");
const nextQueueNumberEl = document.getElementById("next-queue-number");
const toggleQueueDropdownBtn = document.getElementById("toggle-queue-dropdown-btn");
const queueDropdownPanelEl = document.getElementById("queue-dropdown-panel");
const activeQueueSummaryEl = document.getElementById("active-queue-summary");
const queueDropdownCountEl = document.getElementById("queue-dropdown-count");
const activeQueueListBodyEl = document.getElementById("active-queue-list-body");
const openPickerBtn = document.getElementById("open-package-picker-btn");
const pickerDrawerEl = document.getElementById("package-picker-drawer");
const saveSelectionBtn = document.getElementById("save-package-selection-btn");
const selectedSummaryEl = document.getElementById("selected-package-summary");
const packageChecklistEl = document.getElementById("package-checklist");
const durationDisplayEl = document.getElementById("duration-display");
const priceDisplayEl = document.getElementById("price-display");
const queueFormEl = document.getElementById("queue-form");
const resetBtn = document.getElementById("reset-btn");
const backToQueueBtn = document.getElementById("back-to-queue-btn");

let serviceInstance = null;

let state = {
  orders: [],
  packages: FALLBACK_PACKAGES,
  activeOrder: null,
  selectedDuration: 10,
  selectedPrice: 0,
  selectedNames: []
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
      <div class="queue-dropdown-item">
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

function showWindow(target) {
  if (target === "next") {
    windowQueueEl?.classList.add("hidden");
    windowNextEl?.classList.remove("hidden");
  } else {
    windowNextEl?.classList.add("hidden");
    windowQueueEl?.classList.remove("hidden");
  }
}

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
    status: "Menunggu Seleksi",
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
        url: "./assets/senja-1.jpg",
        isSelected: false,
        editType: "none",
        editNote: ""
      }
    ]
  };

  const createdOrder = createOrderSafe(newOrderRaw);
  state.orders.push(createdOrder);
  state.activeOrder = createdOrder;
  saveOrdersSafe(state.orders);

  renderActiveQueueDropdown();
  document.getElementById("welcome-queue-title").textContent =
    `Nomor Antrian ${createdOrder.id} — ${createdOrder.clientName}`;
  document.getElementById("welcome-queue-subtitle").textContent =
    `Paket: ${createdOrder.packageName} • Durasi ${createdOrder.durationMinutes} Menit`;
  document.getElementById("queue-summary-preview").innerHTML = `
    <div><strong>Ruang Studio:</strong> Studio Utama (Indoor)</div>
    <div><strong>Estimasi Biaya Paket:</strong> Rp ${Number(createdOrder.basePrice).toLocaleString("id-ID")}</div>
    <div><strong>Status Saat Ini:</strong> ${createdOrder.status}</div>
  `;

  showWindow("next");
});

function resetFormState() {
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
