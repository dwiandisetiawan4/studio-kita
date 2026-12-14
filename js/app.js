import { StudioService } from "./StudioService.js";
import { StudioRenderer } from "./StudioRenderer.js";

const service = new StudioService("./data/studio-data.json");
const renderer = new StudioRenderer({
  orderListEl: document.getElementById("order-list"),
  orderDetailEl: document.getElementById("order-detail")
});
const resetBtn = document.getElementById("reset-btn");

let state = {
  orders: [],
  activeOrderId: null,
  defaultOrdersRaw: []
};

function renderAll() {
  renderer.renderOrderList(state.orders, state.activeOrderId);
  const activeOrder = state.orders.find((o) => o.id === state.activeOrderId) || state.orders[0] || null;
  if (activeOrder) {
    state.activeOrderId = activeOrder.id;
  }
  renderer.renderOrderDetail(activeOrder, service.editOptions);
}

function syncAndRender() {
  service.saveOrders(state.orders);
  renderAll();
}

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
