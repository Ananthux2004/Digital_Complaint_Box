/* =========================================================
   DIGITAL COMPLAINT BOX - UTILITIES & SHARED RENDER HELPERS
   Formatting, validation, UI feedback (alerts/toast), and
   shared evidence & chronological timeline HTML builders.
   ========================================================= */

(function (DCB) {
  let toastTimeout = null;

  /**
   * Escape HTML special characters so user input renders safely.
   */
  function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text == null ? "" : String(text);
    return div.innerHTML;
  }

  /**
   * Format an ISO timestamp into a readable local date string.
   */
  function formatDate(isoString) {
    const date = new Date(isoString);
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  }

  /**
   * Format an ISO timestamp into a readable date + time string.
   */
  function formatDateTime(isoString) {
    const date = new Date(isoString);
    return date.toLocaleString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  /**
   * Format byte count into KB/MB for image upload feedback.
   */
  function formatBytes(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  /**
   * Validate email format with standard pattern.
   */
  function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  /**
   * Return the CSS class corresponding to a complaint status.
   */
  function getStatusBadgeClass(status) {
    if (status === "In Progress") return "status-in-progress";
    if (status === "Resolved") return "status-resolved";
    return "status-pending";
  }

  /**
   * Return a badge HTML snippet for Normal vs Anonymous submission type.
   */
  function getSubmissionTypeBadgeHtml(submissionType) {
    if (submissionType === "Anonymous") {
      return `<span class="type-badge type-badge-anonymous">Anonymous</span>`;
    }
    return `<span class="type-badge type-badge-normal">Normal</span>`;
  }

  /**
   * Return a helpful explanation message for a complaint's current status.
   */
  function getStatusExplanation(complaint) {
    if (complaint.latestComment) {
      return complaint.latestComment;
    }

    switch (complaint.status) {
      case "In Progress":
        return "Your complaint is currently being reviewed and handled by the concerned department.";
      case "Resolved":
        return "Your complaint has been addressed and resolved. Thank you for helping us improve.";
      case "Pending":
      default:
        return "Your complaint has been received and is waiting to be reviewed by an administrator.";
    }
  }

  /**
   * Display an alert banner inside a form or section.
   */
  function showAlert(element, message, type) {
    element.innerHTML = message;
    element.className = `alert alert-${type}`;
    element.classList.remove("hidden");
  }

  /**
   * Hide an alert banner.
   */
  function hideAlert(element) {
    element.classList.add("hidden");
    element.innerHTML = "";
  }

  /**
   * Show a temporary floating toast notification.
   */
  function showToast(message) {
    const toastBanner = document.getElementById("toastBanner");
    if (!toastBanner) return;

    toastBanner.textContent = message;
    toastBanner.classList.remove("hidden");

    if (toastTimeout) {
      clearTimeout(toastTimeout);
    }
    toastTimeout = setTimeout(() => {
      toastBanner.classList.add("hidden");
    }, 3200);
  }

  /**
   * Show or clear a field-level validation error.
   */
  function setFieldError(inputEl, errorEl, message) {
    if (errorEl) errorEl.textContent = message;
    if (inputEl) inputEl.classList.toggle("input-error", Boolean(message));
  }

  /**
   * Find the latest history entry matching a given status that has an image.
   */
  function getLatestEvidenceByStatus(complaint, targetStatus) {
    const matches = complaint.history.filter(
      (entry) => entry.newStatus === targetStatus && entry.image
    );
    return matches.length > 0 ? matches[matches.length - 1] : null;
  }

  /**
   * Render Progress Evidence and Resolution Proof cards when available.
   */
  function buildEvidenceSummaryHtml(complaint) {
    const progressEntry = getLatestEvidenceByStatus(complaint, "In Progress");
    const resolutionEntry = getLatestEvidenceByStatus(complaint, "Resolved");

    if (!progressEntry && !resolutionEntry) {
      return "";
    }

    let cardsHtml = "";

    if (progressEntry) {
      cardsHtml += `
        <div class="evidence-card">
          <div class="evidence-card-title">Progress Evidence</div>
          <p class="timeline-comment">${escapeHtml(progressEntry.comment)}</p>
          <img
            src="${progressEntry.image}"
            alt="Progress evidence for ${escapeHtml(complaint.id)}"
            class="evidence-thumb js-preview-image"
            data-caption="Progress Evidence — ${escapeHtml(complaint.id)} (${escapeHtml(formatDateTime(progressEntry.updatedAt))})"
          />
          <span class="sub-meta">Updated: ${escapeHtml(formatDateTime(progressEntry.updatedAt))}</span>
        </div>
      `;
    }

    if (resolutionEntry) {
      cardsHtml += `
        <div class="evidence-card">
          <div class="evidence-card-title">Resolution Proof</div>
          <p class="timeline-comment">${escapeHtml(resolutionEntry.comment)}</p>
          <img
            src="${resolutionEntry.image}"
            alt="Resolution proof for ${escapeHtml(complaint.id)}"
            class="evidence-thumb js-preview-image"
            data-caption="Resolution Proof — ${escapeHtml(complaint.id)} (${escapeHtml(formatDateTime(resolutionEntry.updatedAt))})"
          />
          <span class="sub-meta">Resolved: ${escapeHtml(formatDateTime(resolutionEntry.updatedAt))}</span>
        </div>
      `;
    }

    return `<div class="evidence-grid">${cardsHtml}</div>`;
  }

  /**
   * Build chronological history timeline (latest update shown first).
   */
  function buildHistoryTimelineHtml(complaint) {
    const reversedHistory = [...complaint.history].reverse();

    const entriesHtml = reversedHistory
      .map((entry) => {
        const imageHtml = entry.image
          ? `
            <div class="timeline-image-wrap">
              <img
                src="${entry.image}"
                alt="${escapeHtml(entry.imageLabel || "Status update evidence")}"
                class="timeline-thumb js-preview-image"
                data-caption="${escapeHtml(entry.imageLabel || "Evidence")} — ${escapeHtml(complaint.id)} (${escapeHtml(formatDateTime(entry.updatedAt))})"
              />
            </div>
          `
          : "";

        return `
          <div class="timeline-item">
            <div class="timeline-header">
              <span class="timeline-transition">
                ${escapeHtml(entry.previousStatus)} &rarr; ${escapeHtml(entry.newStatus)}
              </span>
              <span class="timeline-date">${escapeHtml(formatDateTime(entry.updatedAt))}</span>
            </div>
            <p class="timeline-comment">${escapeHtml(entry.comment || "Status updated.")}</p>
            ${imageHtml}
          </div>
        `;
      })
      .join("");

    const initialEntryHtml = `
      <div class="timeline-item">
        <div class="timeline-header">
          <span class="timeline-transition">Complaint Submitted &bull; Pending</span>
          <span class="timeline-date">${escapeHtml(formatDateTime(complaint.createdAt))}</span>
        </div>
        <p class="timeline-comment">
          ${escapeHtml(complaint.submissionType)} complaint registered under ${escapeHtml(complaint.category)} category.
        </p>
      </div>
    `;

    return `
      <div class="history-section">
        <h4 class="history-title">Complaint Update History</h4>
        <div class="timeline">
          ${entriesHtml}
          ${initialEntryHtml}
        </div>
      </div>
    `;
  }

  DCB.utils = {
    escapeHtml,
    formatDate,
    formatDateTime,
    formatBytes,
    isValidEmail,
    getStatusBadgeClass,
    getSubmissionTypeBadgeHtml,
    getStatusExplanation,
    showAlert,
    hideAlert,
    showToast,
    setFieldError,
    getLatestEvidenceByStatus,
    buildEvidenceSummaryHtml,
    buildHistoryTimelineHtml,
  };
})(window.DCB);
