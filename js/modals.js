/* =========================================================
   DIGITAL COMPLAINT BOX - SHARED MODALS MODULE
   Handles Complaint Details modal, Evidence Image Lightbox,
   and Escape-key dismissal across all modals.
   ========================================================= */

(function (DCB) {
  let detailsModal;
  let detailsModalBody;
  let imagePreviewModal;
  let lightboxImage;
  let lightboxCaption;

  /**
   * Open the modal showing complete details, evidence images, and history.
   */
  function openDetailsModal(complaintId) {
    const { getComplaints } = DCB.storage;
    const {
      escapeHtml,
      formatDateTime,
      getStatusBadgeClass,
      getSubmissionTypeBadgeHtml,
      buildEvidenceSummaryHtml,
      buildHistoryTimelineHtml,
    } = DCB.utils;

    const complaint = getComplaints().find((item) => item.id === complaintId);
    if (!complaint) return;

    const complainantHtml =
      complaint.submissionType === "Anonymous"
        ? `<span class="type-badge type-badge-anonymous">Anonymous</span> <span class="sub-meta">Personal details were not collected</span>`
        : `${escapeHtml(complaint.fullName)} (${escapeHtml(complaint.email)})`;

    const facultyHtml =
      complaint.category === "Faculty" && complaint.facultyName
        ? `
          <div class="detail-item">
            <span class="detail-label">Faculty Concerned</span>
            <span>${escapeHtml(complaint.facultyName)} &bull; Department: ${escapeHtml(complaint.facultyDepartment)}</span>
          </div>
        `
        : "";

    detailsModalBody.innerHTML = `
      <div class="detail-list">
        <div class="detail-item">
          <span class="detail-label">Complaint ID &amp; Submission Type</span>
          <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
            <strong>${escapeHtml(complaint.id)}</strong>
            ${getSubmissionTypeBadgeHtml(complaint.submissionType)}
          </div>
        </div>
        <div class="detail-item">
          <span class="detail-label">Current Status</span>
          <span class="status-badge ${getStatusBadgeClass(complaint.status)}">
            ${escapeHtml(complaint.status)}
          </span>
        </div>
        <div class="detail-item">
          <span class="detail-label">Complainant</span>
          <div>${complainantHtml}</div>
        </div>
        <div class="detail-item">
          <span class="detail-label">Category</span>
          <span>${escapeHtml(complaint.category)}</span>
        </div>
        ${facultyHtml}
        <div class="detail-item">
          <span class="detail-label">Submitted Date</span>
          <span>${escapeHtml(formatDateTime(complaint.createdAt))}</span>
        </div>
        <div class="detail-item">
          <span class="detail-label">Latest Update Date</span>
          <span>${escapeHtml(formatDateTime(complaint.updatedAt))}</span>
        </div>
        <div class="detail-item">
          <span class="detail-label">Subject</span>
          <strong>${escapeHtml(complaint.subject)}</strong>
        </div>
        <div class="detail-item">
          <span class="detail-label">Description</span>
          <p class="detail-description">${escapeHtml(complaint.description)}</p>
        </div>
      </div>

      ${buildEvidenceSummaryHtml(complaint)}
      ${buildHistoryTimelineHtml(complaint)}
    `;

    detailsModal.classList.remove("hidden");
  }

  function closeDetailsModal() {
    detailsModal.classList.add("hidden");
  }

  /**
   * Open full-size image lightbox modal.
   */
  function openImageLightbox(src, caption) {
    if (!src) return;
    lightboxImage.src = src;
    lightboxCaption.textContent = caption || "Evidence Image";
    imagePreviewModal.classList.remove("hidden");
  }

  function closeImageLightbox() {
    imagePreviewModal.classList.add("hidden");
    lightboxImage.src = "";
  }

  /**
   * Bind shared modal event listeners and global Escape key handler.
   */
  function init() {
    detailsModal = document.getElementById("detailsModal");
    detailsModalBody = document.getElementById("detailsModalBody");
    const closeDetailsModalBtn = document.getElementById("closeDetailsModalBtn");
    const closeDetailsFooterBtn = document.getElementById("closeDetailsFooterBtn");

    imagePreviewModal = document.getElementById("imagePreviewModal");
    lightboxImage = document.getElementById("lightboxImage");
    lightboxCaption = document.getElementById("lightboxCaption");
    const closeImagePreviewBtn = document.getElementById("closeImagePreviewBtn");

    closeDetailsModalBtn.addEventListener("click", closeDetailsModal);
    closeDetailsFooterBtn.addEventListener("click", closeDetailsModal);
    detailsModal.addEventListener("click", (event) => {
      if (event.target === detailsModal) closeDetailsModal();
    });

    closeImagePreviewBtn.addEventListener("click", closeImageLightbox);
    imagePreviewModal.addEventListener("click", (event) => {
      if (event.target === imagePreviewModal) closeImageLightbox();
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        closeImageLightbox();
        DCB.adminStatus.closeModal();
        closeDetailsModal();
        DCB.admin.closeDeleteModal();
      }
    });
  }

  DCB.modals = {
    init,
    openDetailsModal,
    closeDetailsModal,
    openImageLightbox,
    closeImageLightbox,
  };
})(window.DCB);
