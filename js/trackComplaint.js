/* =========================================================
   DIGITAL COMPLAINT BOX - TRACK COMPLAINT MODULE
   Handles Complaint ID lookup, status progress steps,
   evidence summary, and chronological update history.
   ========================================================= */

(function (DCB) {
  let trackForm;
  let trackComplaintIdInput;
  let trackAlert;
  let trackResult;

  /**
   * Look up a complaint by ID and render full status tracker,
   * evidence proof, and chronological update history.
   */
  function displayTrackResult(rawId) {
    const { COMPLAINT_STATUSES } = DCB.config;
    const { getComplaints } = DCB.storage;
    const {
      escapeHtml,
      formatDateTime,
      getStatusBadgeClass,
      getSubmissionTypeBadgeHtml,
      getStatusExplanation,
      showAlert,
      hideAlert,
      buildEvidenceSummaryHtml,
      buildHistoryTimelineHtml,
    } = DCB.utils;

    const searchId = rawId.trim().toUpperCase();
    hideAlert(trackAlert);
    trackResult.classList.add("hidden");
    trackResult.innerHTML = "";

    if (!searchId) {
      showAlert(trackAlert, "Please enter a valid Complaint ID to track.", "error");
      return;
    }

    const complaints = getComplaints();
    const complaint = complaints.find((item) => item.id.toUpperCase() === searchId);

    if (!complaint) {
      showAlert(
        trackAlert,
        `No complaint found with ID <strong>${escapeHtml(searchId)}</strong>. Please verify your ID and try again.`,
        "error"
      );
      return;
    }

    const currentIndex = COMPLAINT_STATUSES.indexOf(complaint.status);

    const stepsHtml = COMPLAINT_STATUSES.map((stepName, index) => {
      let stepClass = "track-step";
      if (index < currentIndex) stepClass += " completed";
      if (index === currentIndex) stepClass += " current";
      return `<div class="${stepClass}">${escapeHtml(stepName)}</div>`;
    }).join("");

    const submitterHtml =
      complaint.submissionType === "Anonymous"
        ? `<span class="type-badge type-badge-anonymous">Anonymous</span> <span class="sub-meta">Identity not collected</span>`
        : `${escapeHtml(complaint.fullName)} (${escapeHtml(complaint.email)})`;

    const facultyDetailsHtml =
      complaint.category === "Faculty" && complaint.facultyName
        ? `
          <div class="detail-item">
            <span class="detail-label">Faculty Concerned</span>
            <span>${escapeHtml(complaint.facultyName)} &bull; ${escapeHtml(complaint.facultyDepartment)}</span>
          </div>
        `
        : "";

    trackResult.innerHTML = `
      <div class="track-summary">
        <div>
          <h3>${escapeHtml(complaint.subject)}</h3>
          <p>
            <strong>Complaint ID:</strong> ${escapeHtml(complaint.id)} &bull;
            <strong>Category:</strong> ${escapeHtml(complaint.category)} &bull;
            ${getSubmissionTypeBadgeHtml(complaint.submissionType)}
          </p>
        </div>
        <span class="status-badge ${getStatusBadgeClass(complaint.status)}">
          ${escapeHtml(complaint.status)}
        </span>
      </div>

      <div class="track-steps">
        ${stepsHtml}
      </div>

      <div class="status-message-box">
        <strong>Latest Admin Update:</strong> ${escapeHtml(getStatusExplanation(complaint))}
      </div>

      <div class="detail-list">
        <div class="detail-item">
          <span class="detail-label">Submitted By</span>
          <span>${submitterHtml}</span>
        </div>
        ${facultyDetailsHtml}
        <div class="detail-item">
          <span class="detail-label">Submitted Date</span>
          <span>${escapeHtml(formatDateTime(complaint.createdAt))}</span>
        </div>
        <div class="detail-item">
          <span class="detail-label">Latest Update Date</span>
          <span>${escapeHtml(formatDateTime(complaint.updatedAt))}</span>
        </div>
        <div class="detail-item">
          <span class="detail-label">Description</span>
          <p class="detail-description">${escapeHtml(complaint.description)}</p>
        </div>
      </div>

      ${buildEvidenceSummaryHtml(complaint)}
      ${buildHistoryTimelineHtml(complaint)}
    `;

    trackResult.classList.remove("hidden");
  }

  /**
   * Jump directly to the Track section for a given Complaint ID.
   */
  function trackById(complaintId) {
    DCB.navigation.navigateTo("track-section");
    trackComplaintIdInput.value = complaintId;
    displayTrackResult(complaintId);
  }

  /**
   * Bind Track form listener.
   */
  function init() {
    trackForm = document.getElementById("trackForm");
    trackComplaintIdInput = document.getElementById("trackComplaintId");
    trackAlert = document.getElementById("trackAlert");
    trackResult = document.getElementById("trackResult");

    trackForm.addEventListener("submit", (event) => {
      event.preventDefault();
      displayTrackResult(trackComplaintIdInput.value);
    });
  }

  DCB.track = {
    init,
    trackById,
    displayTrackResult,
  };
})(window.DCB);
