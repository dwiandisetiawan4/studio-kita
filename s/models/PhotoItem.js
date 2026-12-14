export class PhotoItem {
  constructor({ id, title, url, isSelected = false, editType = "none", editNote = "" }) {
    this.id = id;
    this.title = title;
    this.url = url;
    this.isSelected = Boolean(isSelected);
    this.editType = editType;
    this.editNote = editNote;
  }

  toggleSelect() {
    this.isSelected = !this.isSelected;
    if (!this.isSelected) {
      this.editType = "none";
      this.editNote = "";
    }
  }

  updateEditRequest(editType, editNote) {
    this.editType = editType;
    this.editNote = editNote.trim();
    if (this.editType !== "none" || this.editNote.length > 0) {
      this.isSelected = true;
    }
  }

  getEditCost(editOptionsMap) {
    if (!this.isSelected) return 0;
    const option = editOptionsMap[this.editType];
    return option ? Number(option.price) || 0 : 0;
  }

  toJSON() {
    return {
      id: this.id,
      title: this.title,
      url: this.url,
      isSelected: this.isSelected,
      editType: this.editType,
      editNote: this.editNote
    };
  }
}
