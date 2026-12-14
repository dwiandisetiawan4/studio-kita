import { StudioService } from "./StudioService.js";
import { StudioRenderer } from "./StudioRenderer.js";

const service = new StudioService("./data/studio-data.json");
const renderer = new StudioRenderer({
  orderListEl: document.getElementById("order-list"),
  orderDetailEl: document.getElementById("order-detail")
});

const resetBtn = document.getElementById("reset-btn");
const statusFilterEl = document.getElementById("status-filter");
const addOrderForm = document.getElementById("add-order-form");
const sessionTypeEl = document.getElementById("session-type");
const indoorFieldsEl = document.getElementById("indoor-fields");
const outdoorFieldsEl = document.getElementById("outdoor-fields");

let state = {
  orders: [],
  activeOrderId: null,
  statusFilter: "Semua",
  defaultOrdersRaw: []
};

function getFilteredOrders() {
  if (state.statusFilter === "Semua") return state.orders;
  return state.orders.filter((o) => o.status === state.statusFilter);
}

function renderAll() {
  const visibleOrders = getFilteredOrders();
  renderer.renderOrderList(visibleOrders, state.activeOrderId);

  const activeOrder =
    visibleOrders.find((o) => o.id === state.activeOrderId) ||
    visibleOrders[0] ||
    null;

  state.activeOrderId = activeOrder ? activeOrder.id : null;
  renderer.renderOrderDetail(activeOrder, service.editOptions);
}

function syncAndRender() {
  service.saveOrders(state.orders);
  renderAll();
}

sessionTypeEl?.addEventListener("change", () => {
  const isOutdoor = sessionTypeEl.value === "outdoor";
  if (indoorFieldsEl) indoorFieldsEl.style.display = isOutdoor ? "none" : "block";
  if (outdoorFieldsEl) outdoorFieldsEl.style.display = isOutdoor ? "block" : "none";
});

statusFilterEl?.addEventListener("change", (e) => {
  state.statusFilter = e.target.value;
  renderAll();
});

addOrderForm?.addEventListener("submit", (e) => {
  e.preventDefault();

  const clientName = document.getElementById("client-name")?.value.trim();
  const packageName = document.getElementById("package-name")?.value.trim();
  const type = sessionTypeEl?.value || "studio";
  const sessionDate = document.getElementById("session-date")?.value || "";
  const basePrice = Number(document.getElementById("base-price")?.value || 0);

  if (!clientName || !packageName) return;

  const nextNum = state.orders.length + 1;
  const newOrderRaw = {
    id: `ORD-${String(nextNum).padStart(3, "0")}`,
    type,
    clientName,
    packageName,
    sessionDate,
    basePrice,
    status: "Menunggu Seleksi",
    studioRoom: document.getElementById("studio-room")?.value.trim() || "Studio A",
    durationMinutes: 60,
    locationName: document.getElementById("location-name")?.value.trim() || "Lokasi Outdoor",
    transportFee: Number(document.getElementById("transport-fee")?.value || 0),
    photos: [
      {
        id: `P-${nextNum}01`,
        title: "Foto Preview 1",
        url: "./assets/toga-1.jpg",
        isSelected: false,
        editType: "none",
        editNote: ""
      }
    ]
  };

  const createdOrder = service.createOrderInstance(newOrderRaw);
  state.orders.push(createdOrder);
  state.statusFilter = "Semua";
  if (statusFilterEl) statusFilterEl.value = "Semua";
  state.activeOrderId = createdOrder.id;

  addOrderForm.reset();
  if (indoorFieldsEl) indoorFieldsEl.style.display = "block";
  if (outdoorFieldsEl) outdoorFieldsEl.style.display = "none";

  syncAndRender();
});

document.getElementById("order-list")?.addEventListener("click", (e) => {
  const card = e.target.closest("[data-order-id]");
  if (!card) return;
  state.activeOrderId = card.dataset.orderId;
  renderAll();
});

document.getElementById("order-detail")?.addEventListener("change", (e) => {
  const order = state.orders.find((o) => o.id === state.activeOrderId);
  if (!order) return;

  if (e.target.id === "order-status-select") {
    order.status = e.target.value;
    syncAndRender();
    return;
  }

  const photoCard = e.target.closest("[data-photo-id]");
  if (!photoCard) return;
  const photo = order.photos.find((p) => p.id === photoCard.dataset.photoId);
  if (!photo) return;

  if (e.target.classList.contains("photo-select")) {
    photo.isSelected = e.target.checked;
    syncAndRender();
  } else if (e.target.classList.contains("photo-edit-type")) {
    const noteInput = photoCard.querySelector(".photo-edit-note");
    photo.updateEditRequest(e.target.value, noteInput ? noteInput.value : photo.editNote);
    syncAndRender();
  }
});

document.getElementById("order-detail")?.addEventListener("input", (e) => {
  if (!e.target.classList.contains("photo-edit-note")) return;
  const order = state.orders.find((o) => o.id === state.activeOrderId);
  const photoCard = e.target.closest("[data-photo-id]");
  if (!order || !photoCard) return;
  const photo = order.photos.find((p) => p.id === photoCard.dataset.photoId);
  if (!photo) return;

  const typeSelect = photoCard.querySelector(".photo-edit-type");
  photo.updateEditRequest(typeSelect ? typeSelect.value : photo.editType, e.target.value);
  service.saveOrders(state.orders);
});

resetBtn?.addEventListener("click", async () => {
  const res = await fetch("./data/studio-data.json");
  const json = await res.json();
  state.orders = service.resetToDefault(json.orders || []);
  state.statusFilter = "Semua";
  if (statusFilterEl) statusFilterEl.value = "Semua";
  state.activeOrderId = state.orders[0]?.id || null;
  renderAll();
});

async function initApp() {
  try {
    const res = await fetch("./data/studio-data.json");
    const json = await res.json();
    state.defaultOrdersRaw = json.orders || [];

    state.orders = await service.loadInitialData();
    state.activeOrderId = state.orders[0]?.id || null;
    renderAll();
  } catch (err) {
    document.getElementById("order-detail").innerHTML =
      `<p class="empty-state">Gagal memuat data: ${err.message}</p>`;
  }
}

initApp();
