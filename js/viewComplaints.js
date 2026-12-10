/* =========================================================
   DIGITAL COMPLAINT BOX - VIEW COMPLAINTS MODULE
   Renders the user's submitted complaints table and handles
   delegated View Details / Track actions.
   ========================================================= */

(function (DCB) {
  let userComplaintsContainer;

  /**
   * Render all complaints stored in the browser for the user view.
   */
  function render() {
    const { getComplaints } = DCB.storage;
    const {
      escapeHtml,
      formatDate,
      getStatusBadgeClass,
      getSubmissionTypeBadgeHtml,
    } = DCB.utils;

    const complaints = getComplaints();

    if (complaints.length === 0) {
      userComplaintsContainer.innerHTML = `
        <div class="empty-state">
          <h3>No Complaints Submitted Yet</h3>
          <p>You have not submitted any complaints in this browser yet.</p>
          <button type="button" class="btn btn-primary" data-navigate="submit-section">
            Submit Your First Complaint
          </button>
        </div>
      `;
      return;
    }

    const rowsHtml = complaints
      .map((complaint) => {
        const facultyMeta =
          complaint.category === "Faculty" && complaint.facultyName
            ? `<span class="sub-meta">Faculty: ${escapeHtml(complaint.facultyName)} (${escapeHtml(complaint.facultyDepartment)})</span>`
            : "";

        return `
          <tr>
            <td>
              <strong>${escapeHtml(complaint.id)}</strong>
              <div style="margin-top:4px;">${getSubmissionTypeBadgeHtml(complaint.submissionType)}</div>
            </td>
            <td>
              <div>${escapeHtml(complaint.subject)}</div>
              ${facultyMeta}
            </td>
            <td>${escapeHtml(complaint.category)}</td>
            <td>${escapeHtml(formatDate(complaint.createdAt))}</td>
            <td>
              <span class="status-badge ${getStatusBadgeClass(complaint.status)}">
                ${escapeHtml(complaint.status)}
              </span>
            </td>
            <td>
              <div class="action-group">
                <button
                  type="button"
                  class="btn btn-sm btn-outline"
                  data-action="view-details"
                  data-complaint-id="${escapeHtml(complaint.id)}"
                >
                  View Details
                </button>
                <button
                  type="button"
                  class="btn btn-sm btn-secondary"
                  data-action="track"
                  data-complaint-id="${escapeHtml(complaint.id)}"
                >
                  Track
                </button>
              </div>
            </td>
          </tr>
        `;
      })
      .join("");

    userComplaintsContainer.innerHTML = `
      <div class="table-responsive">
        <table class="complaints-table">
          <thead>
            <tr>
              <th>Complaint ID</th>
              <th>Subject</th>
              <th>Category</th>
              <th>Date</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>
    `;
  }

  /**
   * Bind delegated click events on the submitted complaints list.
   */
  function init() {
    userComplaintsContainer = document.getElementById("userComplaintsContainer");

    userComplaintsContainer.addEventListener("click", (event) => {
      const actionBtn = event.target.closest("[data-action]");
      if (!actionBtn) return;

      const { action, complaintId } = actionBtn.dataset;
      if (action === "view-details") {
        DCB.modals.openDetailsModal(complaintId);
      } else if (action === "track") {
        DCB.track.trackById(complaintId);
      }
    });
  }

  DCB.complaints = {
    init,
    render,
  };
})(window.DCB);
