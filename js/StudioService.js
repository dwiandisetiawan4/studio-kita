import { IndoorStudioOrder, OutdoorStudioOrder } from "./OrderTypes.js";
import { StudioOrder } from "./StudioOrder.js";

const STORAGE_KEY = "studio_kita_orders_v1";

export class StudioService {
  constructor(dataUrl = "./data/studio-data.json") {
    this.dataUrl = dataUrl;
    this.editOptions = {};
  }

  createOrderInstance(raw) {
    if (raw.type === "outdoor") return new OutdoorStudioOrder(raw);
    if (raw.type === "studio") return new IndoorStudioOrder(raw);
    return new StudioOrder(raw);
  }

  async loadInitialData() {
    const response = await fetch(this.dataUrl);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} saat mengambil ${this.dataUrl}`);
    }
    const payload = await response.json();
    this.editOptions = payload.editOptions || {};

    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      return parsed.map((item) => this.createOrderInstance(item));
    }

    const orders = (payload.orders || []).map((item) => this.createOrderInstance(item));
    this.saveOrders(orders);
    return orders;
  }

  saveOrders(orders) {
    const plainData = orders.map((o) => (typeof o.toJSON === "function" ? o.toJSON() : o));
    localStorage.setItem(STORAGE_KEY, JSON.stringify(plainData));
  }

  resetToDefault(defaultOrdersRaw = []) {
    localStorage.removeItem(STORAGE_KEY);
    const orders = defaultOrdersRaw.map((item) => this.createOrderInstance(item));
    this.saveOrders(orders);
    return orders;
  }
}
