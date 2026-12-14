import { PhotoItem } from "./PhotoItem.js";

export class StudioOrder {
  constructor({ id, clientName, packageName, sessionDate, basePrice = 0, status = "Menunggu Seleksi", photos = [] }) {
    this.id = id;
    this.clientName = clientName;
    this.packageName = packageName;
    this.sessionDate = sessionDate;
    this.basePrice = Number(basePrice) || 0;
    this.status = status;
    this.photos = photos.map((p) => (p instanceof PhotoItem ? p : new PhotoItem(p)));
  }

  getSelectedPhotos() {
    return this.photos.filter((p) => p.isSelected);
  }

  getProgressPercent() {
    if (!this.photos.length) return 0;
    return Math.round((this.getSelectedPhotos().length / this.photos.length) * 100);
  }

  getExtraFee() {
    return 0;
  }

  getEditSubtotal(editOptions = {}) {
    return this.photos.reduce((sum, p) => sum + p.getEditCost(editOptions), 0);
  }

  getTotalPrice(editOptions = {}) {
    return this.basePrice + this.getExtraFee() + this.getEditSubtotal(editOptions);
  }

  getServiceSummary() {
    return "Layanan Sesi Foto";
  }

  toJSON() {
    return {
      id: this.id,
      type: "base",
      clientName: this.clientName,
      packageName: this.packageName,
      sessionDate: this.sessionDate,
      basePrice: this.basePrice,
      status: this.status,
      photos: this.photos
    };
  }
}
