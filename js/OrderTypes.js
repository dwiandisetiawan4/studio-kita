import { StudioOrder } from "./StudioOrder.js";

export class IndoorStudioOrder extends StudioOrder {
  constructor(data) {
    super(data);
    this.studioRoom = data.studioRoom || "Studio Utama";
    this.durationMinutes = Number(data.durationMinutes) || 60;
  }

  getServiceSummary() {
    return `Indoor (${this.studioRoom}, ${this.durationMinutes} menit)`;
  }

  toJSON() {
    return {
      ...super.toJSON(),
      type: "studio",
      studioRoom: this.studioRoom,
      durationMinutes: this.durationMinutes
    };
  }
}

export class OutdoorStudioOrder extends StudioOrder {
  constructor(data) {
    super(data);
    this.locationName = data.locationName || "Lokasi Outdoor";
    this.transportFee = Number(data.transportFee) || 0;
  }

  getExtraFee() {
    return this.transportFee;
  }

  getServiceSummary() {
    return `Outdoor (${this.locationName})`;
  }

  toJSON() {
    return {
      ...super.toJSON(),
      type: "outdoor",
      locationName: this.locationName,
      transportFee: this.transportFee
    };
  }
}
