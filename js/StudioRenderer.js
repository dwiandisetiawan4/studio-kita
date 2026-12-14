export class StudioRenderer {
  constructor(domRefs) {
    this.orderListEl = domRefs.orderListEl;
    this.orderDetailEl = domRefs.orderDetailEl;
  }

  formatRupiah(amount) {
    return `Rp ${Number(amount || 0).toLocaleString("id-ID")}`;
  }

  renderOrderList(orders, activeOrderId) {
    if (!this.orderListEl) return;

    if (!orders || orders.length === 0) {
      this.orderListEl.innerHTML = `<p class="empty-state">Belum ada pesanan.</p>`;
      return;
    }

    this.orderListEl.innerHTML = orders
      .map((order) => {
        const isActive = order.id === activeOrderId ? "active" : "";
        const progress = order.getProgressPercent();
        return `
          <div class="order-card ${isActive}" data-order-id="${order.id}">
            <strong>${order.clientName}</strong>
            <div class="meta">${order.id} • ${order.packageName}</div>
            <div class="meta">Status: ${order.status} • Seleksi: ${progress}%</div>
          </div>
        `;
      })
      .join("");
  }

  renderOrderDetail(order, editOptions = {}) {
    if (!this.orderDetailEl) return;

    if (!order) {
      this.orderDetailEl.innerHTML = `<p class="empty-state">Pilih pesanan di sebelah kiri.</p>`;
      return;
    }

    const selectedPhotos = order.getSelectedPhotos();
    const editSubtotal = order.getEditSubtotal(editOptions);
    const totalPrice = order.getTotalPrice(editOptions);

    const optionEntries = Object.entries(editOptions);
    const photosHtml = order.photos
      .map((photo) => {
        const selectOptionsHtml = optionEntries
          .map(([key, opt]) => {
            const selectedAttr = photo.editType === key ? "selected" : "";
            const priceText = opt.price ? ` (+${this.formatRupiah(opt.price)})` : " (Gratis)";
            return `<option value="${key}" ${selectedAttr}>${opt.label}${priceText}</option>`;
          })
          .join("");

        return `
          <article class="photo-card" data-photo-id="${photo.id}">
            <img src="${photo.url}" alt="${photo.title}" />
            <h4>${photo.title}</h4>
            <label class="checkbox-row">
              <input type="checkbox" class="photo-select" ${photo.isSelected ? "checked" : ""} />
              Pilih foto ini
            </label>
            <label class="field-label">
              Jenis Editan:
              <select class="photo-edit-type">
                ${selectOptionsHtml}
              </select>
            </label>
            <label class="field-label">
              Catatan Edit:
              <input type="text" class="photo-edit-note" value="${photo.editNote}" placeholder="Contoh: cerahkan wajah" />
            </label>
            <div class="photo-cost">Biaya edit foto: <strong>${this.formatRupiah(photo.getEditCost(editOptions))}</strong></div>
          </article>
        `;
      })
      .join("");

    this.orderDetailEl.innerHTML = `
      <div class="detail-header">
        <div>
          <h2>${order.clientName} — ${order.packageName}</h2>
          <p class="meta">${order.getServiceSummary()}</p>
          <p class="meta">Tanggal Sesi: ${order.sessionDate || "-"}</p>
        </div>
        <label class="field-label">
          Status Pesanan:
          <select id="order-status-select">
            <option value="Menunggu Seleksi" ${order.status === "Menunggu Seleksi" ? "selected" : ""}>Menunggu Seleksi</option>
            <option value="Sedang Diedit" ${order.status === "Sedang Diedit" ? "selected" : ""}>Sedang Diedit</option>
            <option value="Selesai" ${order.status === "Selesai" ? "selected" : ""}>Selesai</option>
          </select>
        </label>
      </div>

      <div class="summary-box">
        <div>Foto Terpilih: <strong>${selectedPhotos.length} / ${order.photos.length}</strong> (${order.getProgressPercent()}%)</div>
        <div>Harga Paket Dasar: <strong>${this.formatRupiah(order.basePrice)}</strong></div>
        <div>Biaya Tambahan: <strong>${this.formatRupiah(order.getExtraFee())}</strong></div>
        <div>Subtotal Edit Foto: <strong>${this.formatRupiah(editSubtotal)}</strong></div>
        <div class="total-price">Total Estimasi: <strong>${this.formatRupiah(totalPrice)}</strong></div>
      </div>

      <h3>Daftar Foto Sesi</h3>
      <div class="photo-grid">${photosHtml}</div>
    `;
  }
}
