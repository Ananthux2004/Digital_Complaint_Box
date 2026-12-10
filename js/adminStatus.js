/* =========================================================
   DIGITAL COMPLAINT BOX - ADMIN STATUS & EVIDENCE MODULE
   Handles status transition validation, mandatory admin
   explanations, image upload validation, and Base64 compression.
   ========================================================= */

(function (DCB) {
  let pendingStatusUpdate = null; // { complaintId, previousStatus, newStatus }
  let selectedCompressedImage = null; // Base64 Data URL ready to save

  let statusUpdateModal;
  let statusModalTitle;
  let statusTransitionSummary;
  let statusModalAlert;
  let statusUpdateForm;
  let statusCommentLabel;
  let statusCommentInput;
  let statusCommentError;
  let evidenceImageLabel;
  let evidenceRequiredStar;
  let evidenceImageInput;
  let evidenceImageError;
  let evidencePreviewBox;
  let evidencePreviewImg;
  let evidenceFileMeta;
  let removeEvidenceBtn;

  /**
   * Determine whether an evidence image is mandatory for the transition.
   * Required for Pending -> In Progress, In Progress -> Resolved,
   * and any transition to In Progress or Resolved.
   */
  function isImageRequiredForTransition(newStatus) {
    return newStatus === "In Progress" || newStatus === "Resolved";
  }

  function getEvidenceLabelText(newStatus) {
    if (newStatus === "Resolved") return "Resolution Proof Image";
    if (newStatus === "In Progress") return "Progress Evidence Image";
    return "Supporting Image (Optional)";
  }

  function getCommentLabelText(newStatus) {
    if (newStatus === "Resolved") return "Resolution Explanation";
    if (newStatus === "In Progress") return "Action Taken Explanation";
    return "Admin Explanation";
  }

  /**
   * Clear the selected evidence preview and validation state.
   */
  function resetEvidencePreview() {
    selectedCompressedImage = null;
    evidencePreviewBox.classList.add("hidden");
    evidencePreviewImg.src = "";
    evidenceFileMeta.textContent = "";
  }

  /**
   * Called when admin selects a new status in the table dropdown.
   * Opens the mandatory explanation & evidence upload modal.
   */
  function handleStatusSelect(complaintId, selectElement) {
    const complaint = DCB.storage.getComplaints().find((item) => item.id === complaintId);
    if (!complaint) return;

    const newStatus = selectElement.value;
    const previousStatus = complaint.status;

    if (newStatus === previousStatus) return;

    // Keep dropdown at current saved status until modal submission succeeds
    selectElement.value = previousStatus;

    openModal(complaint, previousStatus, newStatus);
  }

  /**
   * Open the status update modal for a specific transition.
   */
  function openModal(complaint, previousStatus, newStatus) {
    const { escapeHtml, getStatusBadgeClass, hideAlert, setFieldError } = DCB.utils;

    pendingStatusUpdate = {
      complaintId: complaint.id,
      previousStatus,
      newStatus,
    };

    statusUpdateForm.reset();
    hideAlert(statusModalAlert);
    setFieldError(statusCommentInput, statusCommentError, "");
    setFieldError(evidenceImageInput, evidenceImageError, "");
    resetEvidencePreview();

    const imageRequired = isImageRequiredForTransition(newStatus);
    statusModalTitle.textContent = `Update Status: ${previousStatus} → ${newStatus}`;
    statusCommentLabel.innerHTML = `${escapeHtml(getCommentLabelText(newStatus))} <span class="required">*</span>`;
    evidenceImageLabel.innerHTML = `${escapeHtml(getEvidenceLabelText(newStatus))} ${
      imageRequired ? '<span class="required">*</span>' : ""
    }`;
    evidenceRequiredStar.classList.toggle("hidden", !imageRequired);

    statusTransitionSummary.innerHTML = `
      <strong>${escapeHtml(complaint.id)}</strong> &bull; ${escapeHtml(complaint.subject)}<br />
      Transition:
      <span class="status-badge ${getStatusBadgeClass(previousStatus)}">${escapeHtml(previousStatus)}</span>
      &rarr;
      <span class="status-badge ${getStatusBadgeClass(newStatus)}">${escapeHtml(newStatus)}</span>
    `;

    statusUpdateModal.classList.remove("hidden");
  }

  function closeModal() {
    pendingStatusUpdate = null;
    selectedCompressedImage = null;
    statusUpdateModal.classList.add("hidden");
  }

  /**
   * Compress and resize an uploaded image file to a compact Base64 Data URL
   * suitable for browser LocalStorage.
   */
  function compressImageToBase64(file) {
    const { MAX_DIMENSION, JPEG_QUALITY, FALLBACK_JPEG_QUALITY, MAX_BASE64_LENGTH } =
      DCB.config.IMAGE_UPLOAD;

    return new Promise((resolve, reject) => {
      const reader = new FileReader();

      reader.onerror = () => {
        reject(new Error("Could not read the selected image file."));
      };

      reader.onload = () => {
        const img = new Image();

        img.onerror = () => {
          reject(new Error("The selected file is not a valid image."));
        };

        img.onload = () => {
          let { width, height } = img;

          // Scale down proportionally if image exceeds max dimension
          if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
            if (width >= height) {
              height = Math.round((height * MAX_DIMENSION) / width);
              width = MAX_DIMENSION;
            } else {
              width = Math.round((width * MAX_DIMENSION) / height);
              height = MAX_DIMENSION;
            }
          }

          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;

          const ctx = canvas.getContext("2d");
          // Fill white background in case PNG/GIF has transparency
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0, width, height);

          let compressedDataUrl = canvas.toDataURL("image/jpeg", JPEG_QUALITY);

          // If still large, re-encode once more at lower quality
          if (compressedDataUrl.length > MAX_BASE64_LENGTH) {
            compressedDataUrl = canvas.toDataURL("image/jpeg", FALLBACK_JPEG_QUALITY);
          }

          if (compressedDataUrl.length > MAX_BASE64_LENGTH) {
            reject(new Error("Image is still too large after compression. Please choose a smaller image."));
            return;
          }

          resolve(compressedDataUrl);
        };

        img.src = reader.result;
      };

      reader.readAsDataURL(file);
    });
  }

  /**
   * Validate, compress, and preview a selected evidence image file.
   */
  async function handleEvidenceFileChange() {
    const { ALLOWED_TYPES, MAX_RAW_BYTES } = DCB.config.IMAGE_UPLOAD;
    const { formatBytes, setFieldError } = DCB.utils;

    setFieldError(evidenceImageInput, evidenceImageError, "");
    resetEvidencePreview();

    const file = evidenceImageInput.files[0];
    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      setFieldError(
        evidenceImageInput,
        evidenceImageError,
        "Invalid file format. Please upload a JPG, PNG, WebP, or GIF image."
      );
      evidenceImageInput.value = "";
      return;
    }

    if (file.size > MAX_RAW_BYTES) {
      setFieldError(
        evidenceImageInput,
        evidenceImageError,
        "Image exceeds 5 MB limit. Please select a smaller file."
      );
      evidenceImageInput.value = "";
      return;
    }

    try {
      const compressedDataUrl = await compressImageToBase64(file);
      selectedCompressedImage = compressedDataUrl;

      const approxBytes = Math.round((compressedDataUrl.length * 3) / 4);
      evidencePreviewImg.src = compressedDataUrl;
      evidenceFileMeta.textContent = `Original: ${formatBytes(file.size)} | Stored: ~${formatBytes(approxBytes)}`;
      evidencePreviewBox.classList.remove("hidden");
    } catch (error) {
      setFieldError(evidenceImageInput, evidenceImageError, error.message);
      evidenceImageInput.value = "";
    }
  }

  /**
   * Validate and persist a complaint status transition with evidence.
   */
  function handleStatusFormSubmit(event) {
    event.preventDefault();
    if (!pendingStatusUpdate) return;

    const { getComplaints, saveComplaints } = DCB.storage;
    const { escapeHtml, showAlert, hideAlert, showToast, setFieldError } = DCB.utils;

    hideAlert(statusModalAlert);
    setFieldError(statusCommentInput, statusCommentError, "");
    setFieldError(evidenceImageInput, evidenceImageError, "");

    const { complaintId, previousStatus, newStatus } = pendingStatusUpdate;
    const explanation = statusCommentInput.value.trim();
    const imageRequired = isImageRequiredForTransition(newStatus);

    let hasError = false;

    if (explanation.length < 5) {
      setFieldError(
        statusCommentInput,
        statusCommentError,
        "Please enter a clear explanation (at least 5 characters)."
      );
      hasError = true;
    }

    if (imageRequired && !selectedCompressedImage) {
      setFieldError(
        evidenceImageInput,
        evidenceImageError,
        `Please upload a valid ${getEvidenceLabelText(newStatus).toLowerCase()} before updating status.`
      );
      hasError = true;
    }

    if (hasError) {
      showAlert(statusModalAlert, "Both explanation and required evidence image must be provided.", "error");
      return;
    }

    const complaints = getComplaints();
    const target = complaints.find((item) => item.id === complaintId);
    if (!target) {
      showAlert(statusModalAlert, "Complaint record could not be found.", "error");
      return;
    }

    const nowIso = new Date().toISOString();
    const historyEntry = {
      previousStatus,
      newStatus,
      comment: explanation,
      image: selectedCompressedImage || null,
      imageLabel: selectedCompressedImage ? getEvidenceLabelText(newStatus) : null,
      updatedAt: nowIso,
    };

    // Append new history entry without overwriting earlier entries
    target.status = newStatus;
    target.updatedAt = nowIso;
    target.latestComment = explanation;
    target.history.push(historyEntry);

    const saveResult = saveComplaints(complaints);
    if (!saveResult.ok) {
      showAlert(statusModalAlert, escapeHtml(saveResult.error), "error");
      return;
    }

    // Create internal website notification for status update
    DCB.notifications.addStatusNotification(target, previousStatus, newStatus, explanation);

    closeModal();
    DCB.admin.renderDashboard();
    showToast(`Updated ${complaintId} to "${newStatus}" with evidence.`);
  }

  /**
   * Bind status update modal and evidence upload event listeners.
   */
  function init() {
    statusUpdateModal = document.getElementById("statusUpdateModal");
    statusModalTitle = document.getElementById("statusModalTitle");
    statusTransitionSummary = document.getElementById("statusTransitionSummary");
    statusModalAlert = document.getElementById("statusModalAlert");
    statusUpdateForm = document.getElementById("statusUpdateForm");
    statusCommentLabel = document.getElementById("statusCommentLabel");
    statusCommentInput = document.getElementById("statusCommentInput");
    statusCommentError = document.getElementById("statusCommentError");
    evidenceImageLabel = document.getElementById("evidenceImageLabel");
    evidenceRequiredStar = document.getElementById("evidenceRequiredStar");
    evidenceImageInput = document.getElementById("evidenceImageInput");
    evidenceImageError = document.getElementById("evidenceImageError");
    evidencePreviewBox = document.getElementById("evidencePreviewBox");
    evidencePreviewImg = document.getElementById("evidencePreviewImg");
    evidenceFileMeta = document.getElementById("evidenceFileMeta");
    removeEvidenceBtn = document.getElementById("removeEvidenceBtn");

    const closeStatusModalBtn = document.getElementById("closeStatusModalBtn");
    const cancelStatusUpdateBtn = document.getElementById("cancelStatusUpdateBtn");

    evidenceImageInput.addEventListener("change", handleEvidenceFileChange);

    removeEvidenceBtn.addEventListener("click", () => {
      evidenceImageInput.value = "";
      resetEvidencePreview();
      DCB.utils.setFieldError(evidenceImageInput, evidenceImageError, "");
    });

    statusUpdateForm.addEventListener("submit", handleStatusFormSubmit);

    closeStatusModalBtn.addEventListener("click", closeModal);
    cancelStatusUpdateBtn.addEventListener("click", closeModal);
    statusUpdateModal.addEventListener("click", (event) => {
      if (event.target === statusUpdateModal) closeModal();
    });
  }

  DCB.adminStatus = {
    init,
    handleStatusSelect,
    openModal,
    closeModal,
  };
})(window.DCB);
