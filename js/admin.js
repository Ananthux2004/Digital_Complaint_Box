/* =========================================================
   DIGITAL COMPLAINT BOX - ADMIN AUTH & DASHBOARD MODULE
   Handles Admin login/logout, dashboard statistics,
   search & filtering, complaint management table, and deletion.
   ========================================================= */

(function (DCB) {
  let complaintIdToDelete = null;

  let adminLoginForm;
  let adminLoginAlert;
  let adminLogoutBtn;
  let adminSearchInput;
  let adminCategoryFilter;
  let adminStatusFilter;
  let resetFiltersBtn;
  let adminComplaintsContainer;

  let statTotal;
  let statPending;
  let statProgress;
  let statResolved;

  let deleteModal;
  let deleteModalText;

  /**
   * Render dashboard counts and filtered complaints table.
   */
  function renderDashboard() {
    const { getComplaints } = DCB.storage;
    const {
      escapeHtml,
      formatDate,
      getStatusBadgeClass,
      getSubmissionTypeBadgeHtml,
    } = DCB.utils;

    const allComplaints = getComplaints();

    const pendingCount = allComplaints.filter((c) => c.status === "Pending").length;
    const progressCount = allComplaints.filter((c) => c.status === "In Progress").length;
    const resolvedCount = allComplaints.filter((c) => c.status === "Resolved").length;

    statTotal.textContent = allComplaints.length;
    statPending.textContent = pendingCount;
    statProgress.textContent = progressCount;
    statResolved.textContent = resolvedCount;

    if (allComplaints.length === 0) {
      adminComplaintsContainer.innerHTML = `
        <div class="empty-state">
          <h3>No Complaints Available</h3>
          <p>Submitted complaints from users will appear here for review and management.</p>
        </div>
      `;
      return;
    }

    const searchQuery = adminSearchInput.value.trim().toLowerCase();
    const categoryFilter = adminCategoryFilter.value;
    const statusFilter = adminStatusFilter.value;

    const filteredComplaints = allComplaints.filter((complaint) => {
      const matchesSearch =
        !searchQuery ||
        complaint.id.toLowerCase().includes(searchQuery) ||
        (complaint.fullName && complaint.fullName.toLowerCase().includes(searchQuery)) ||
        (complaint.facultyName && complaint.facultyName.toLowerCase().includes(searchQuery));

      const matchesCategory = categoryFilter === "All" || complaint.category === categoryFilter;
      const matchesStatus = statusFilter === "All" || complaint.status === statusFilter;

      return matchesSearch && matchesCategory && matchesStatus;
    });

    if (filteredComplaints.length === 0) {
      adminComplaintsContainer.innerHTML = `
        <div class="empty-state">
          <h3>No Matching Complaints Found</h3>
          <p>Try clearing or adjusting your search query and filters.</p>
          <button type="button" class="btn btn-secondary" data-action="reset-filters">
            Reset Filters
          </button>
        </div>
      `;
      return;
    }

    const rowsHtml = filteredComplaints
      .map((complaint) => {
        const complainantCell =
          complaint.submissionType === "Anonymous"
            ? `
              <div>${getSubmissionTypeBadgeHtml("Anonymous")}</div>
              <span class="sub-meta">Identity not collected</span>
            `
            : `
              <div><strong>${escapeHtml(complaint.fullName)}</strong></div>
              <span class="sub-meta">${escapeHtml(complaint.email)}</span>
            `;

        const facultyInfo =
          complaint.category === "Faculty" && complaint.facultyName
            ? `<span class="sub-meta">Faculty: ${escapeHtml(complaint.facultyName)} (${escapeHtml(complaint.facultyDepartment)})</span>`
            : "";

        return `
          <tr>
            <td>
              <strong>${escapeHtml(complaint.id)}</strong>
              <div style="margin-top:4px;">${getSubmissionTypeBadgeHtml(complaint.submissionType)}</div>
            </td>
            <td>${complainantCell}</td>
            <td>
              <div>${escapeHtml(complaint.subject)}</div>
              ${facultyInfo}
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
                <select
                  class="status-select"
                  aria-label="Update status for ${escapeHtml(complaint.id)}"
                  data-complaint-id="${escapeHtml(complaint.id)}"
                >
                  <option value="Pending" ${complaint.status === "Pending" ? "selected" : ""}>Pending</option>
                  <option value="In Progress" ${complaint.status === "In Progress" ? "selected" : ""}>In Progress</option>
                  <option value="Resolved" ${complaint.status === "Resolved" ? "selected" : ""}>Resolved</option>
                </select>
                <button
                  type="button"
                  class="btn btn-sm btn-outline"
                  data-action="view-details"
                  data-complaint-id="${escapeHtml(complaint.id)}"
                >
                  Details
                </button>
                <button
                  type="button"
                  class="btn btn-sm btn-danger-outline"
                  data-action="delete-complaint"
                  data-complaint-id="${escapeHtml(complaint.id)}"
                >
                  Delete
                </button>
              </div>
            </td>
          </tr>
        `;
      })
      .join("");

    adminComplaintsContainer.innerHTML = `
      <div class="table-responsive">
        <table class="complaints-table">
          <thead>
            <tr>
              <th>Complaint ID</th>
              <th>Complainant</th>
              <th>Subject</th>
              <th>Category</th>
              <th>Date</th>
              <th>Status</th>
              <th>Manage</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>
    `;
  }

  /**
   * Reset search and filter inputs on the Admin Dashboard.
   */
  function resetFilters() {
    adminSearchInput.value = "";
    adminCategoryFilter.value = "All";
    adminStatusFilter.value = "All";
    renderDashboard();
  }

  /**
   * Open confirmation modal before deleting a complaint.
   */
  function openDeleteModal(complaintId) {
    complaintIdToDelete = complaintId;
    deleteModalText.textContent = `Are you sure you want to delete complaint ${complaintId}? This action cannot be undone.`;
    deleteModal.classList.remove("hidden");
  }

  function closeDeleteModal() {
    complaintIdToDelete = null;
    deleteModal.classList.add("hidden");
  }

  /**
   * Bind admin authentication, dashboard filter, table, and delete modal listeners.
   */
  function init() {
    const { DEMO_ADMIN_USER, DEMO_ADMIN_PASS } = DCB.config;
    const { getComplaints, saveComplaints, setAdminLoggedIn } = DCB.storage;
    const { showAlert, hideAlert, showToast } = DCB.utils;

    adminLoginForm = document.getElementById("adminLoginForm");
    adminLoginAlert = document.getElementById("adminLoginAlert");
    adminLogoutBtn = document.getElementById("adminLogoutBtn");
    adminSearchInput = document.getElementById("adminSearchInput");
    adminCategoryFilter = document.getElementById("adminCategoryFilter");
    adminStatusFilter = document.getElementById("adminStatusFilter");
    resetFiltersBtn = document.getElementById("resetFiltersBtn");
    adminComplaintsContainer = document.getElementById("adminComplaintsContainer");

    statTotal = document.getElementById("statTotal");
    statPending = document.getElementById("statPending");
    statProgress = document.getElementById("statProgress");
    statResolved = document.getElementById("statResolved");

    deleteModal = document.getElementById("deleteModal");
    deleteModalText = document.getElementById("deleteModalText");
    const closeDeleteModalBtn = document.getElementById("closeDeleteModalBtn");
    const cancelDeleteBtn = document.getElementById("cancelDeleteBtn");
    const confirmDeleteBtn = document.getElementById("confirmDeleteBtn");

    adminLoginForm.addEventListener("submit", (event) => {
      event.preventDefault();
      hideAlert(adminLoginAlert);

      const username = document.getElementById("adminUsername").value.trim();
      const password = document.getElementById("adminPassword").value;

      if (!username || !password) {
        showAlert(adminLoginAlert, "Please enter both username and password.", "error");
        return;
      }

      if (username === DEMO_ADMIN_USER && password === DEMO_ADMIN_PASS) {
        setAdminLoggedIn(true);
        adminLoginForm.reset();
        DCB.navigation.updateAdminNavButton();
        DCB.navigation.navigateTo("admin-dashboard-section");
        showToast("Logged in as Admin.");
      } else {
        showAlert(adminLoginAlert, "Invalid username or password. Please try again.", "error");
      }
    });

    adminLogoutBtn.addEventListener("click", () => {
      setAdminLoggedIn(false);
      DCB.navigation.updateAdminNavButton();
      DCB.navigation.navigateTo("admin-login-section");
      showToast("Logged out of Admin Dashboard.");
    });

    adminSearchInput.addEventListener("input", renderDashboard);
    adminCategoryFilter.addEventListener("change", renderDashboard);
    adminStatusFilter.addEventListener("change", renderDashboard);
    resetFiltersBtn.addEventListener("click", resetFilters);

    adminComplaintsContainer.addEventListener("click", (event) => {
      const actionBtn = event.target.closest("[data-action]");
      if (!actionBtn) return;

      const { action, complaintId } = actionBtn.dataset;
      if (action === "reset-filters") {
        resetFilters();
      } else if (action === "view-details") {
        DCB.modals.openDetailsModal(complaintId);
      } else if (action === "delete-complaint") {
        openDeleteModal(complaintId);
      }
    });

    adminComplaintsContainer.addEventListener("change", (event) => {
      const selectEl = event.target.closest("select.status-select[data-complaint-id]");
      if (selectEl) {
        DCB.adminStatus.handleStatusSelect(selectEl.dataset.complaintId, selectEl);
      }
    });

    closeDeleteModalBtn.addEventListener("click", closeDeleteModal);
    cancelDeleteBtn.addEventListener("click", closeDeleteModal);
    deleteModal.addEventListener("click", (event) => {
      if (event.target === deleteModal) closeDeleteModal();
    });

    confirmDeleteBtn.addEventListener("click", () => {
      if (!complaintIdToDelete) return;

      const updatedComplaints = getComplaints().filter((item) => item.id !== complaintIdToDelete);
      const saveResult = saveComplaints(updatedComplaints);

      if (!saveResult.ok) {
        showToast(saveResult.error);
        return;
      }

      const deletedId = complaintIdToDelete;
      closeDeleteModal();
      renderDashboard();
      showToast(`Complaint ${deletedId} deleted.`);
    });
  }

  DCB.admin = {
    init,
    renderDashboard,
    resetFilters,
    openDeleteModal,
    closeDeleteModal,
  };
})(window.DCB);
