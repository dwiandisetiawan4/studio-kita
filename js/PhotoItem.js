export class PhotoItem {
  constructor({ id, title, url, isSelected = false, editType = "none", editNote = "" }) {
    this.id = id;
    this.title = title;
    this.url = url;
    this.isSelected = Boolean(isSelected);
    this.editType = editType;
    this.editNote = editNote;
  }

  updateEditRequest(editType, editNote) {
    this.editType = editType || "none";
    this.editNote = editNote ?? "";
  }

  getEditCost(editOptions = {}) {
    if (!this.isSelected) return 0;
    return Number(editOptions[this.editType]?.price || 0);
  }
}
