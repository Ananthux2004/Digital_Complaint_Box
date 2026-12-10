/* =========================================================
   DIGITAL COMPLAINT BOX - STORAGE MODULE
   Handles LocalStorage / SessionStorage persistence,
   backward-compatible record normalization, and ID generation.
   ========================================================= */

(function (DCB) {
  const { STORAGE_KEY, NOTIFICATIONS_KEY, ADMIN_SESSION_KEY } = DCB.config;

  /**
   * Normalize a complaint object so older LocalStorage records
   * remain 100% compatible with upgraded features.
   */
  function normalizeComplaint(record) {
    const submissionType = record.submissionType === "Anonymous" ? "Anonymous" : "Normal";
    const isAnonymous = submissionType === "Anonymous";

    return {
      id: record.id || "",
      submissionType,
      fullName: isAnonymous ? "" : (record.fullName || ""),
      email: isAnonymous ? "" : (record.email || ""),
      category: record.category || "Other",
      facultyName: record.category === "Faculty" ? (record.facultyName || "") : "",
      facultyDepartment: record.category === "Faculty" ? (record.facultyDepartment || "") : "",
      subject: record.subject || "",
      description: record.description || "",
      status: record.status || "Pending",
      createdAt: record.createdAt || new Date().toISOString(),
      updatedAt: record.updatedAt || record.createdAt || new Date().toISOString(),
      latestComment: record.latestComment || "",
      history: Array.isArray(record.history) ? record.history : [],
    };
  }

  /**
   * Retrieve all normalized complaints from LocalStorage.
   */
  function getComplaints() {
    try {
      const rawData = localStorage.getItem(STORAGE_KEY);
      if (!rawData) return [];
      const parsed = JSON.parse(rawData);
      return Array.isArray(parsed) ? parsed.map(normalizeComplaint) : [];
    } catch (error) {
      console.error("Failed to read complaints from LocalStorage:", error);
      return [];
    }
  }

  /**
   * Safely save complaints to LocalStorage.
   * Handles QuotaExceededError gracefully so existing data is preserved.
   */
  function saveComplaints(complaints) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(complaints));
      return { ok: true };
    } catch (error) {
      console.error("Failed to save complaints to LocalStorage:", error);
      return {
        ok: false,
        error: "Browser storage limit reached. Please try a smaller image or delete old resolved complaints.",
      };
    }
  }

  /**
   * Retrieve all website notifications from LocalStorage.
   */
  function getNotifications() {
    try {
      const rawData = localStorage.getItem(NOTIFICATIONS_KEY);
      const parsed = rawData ? JSON.parse(rawData) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      console.error("Failed to read notifications from LocalStorage:", error);
      return [];
    }
  }

  /**
   * Safely save notifications to LocalStorage.
   */
  function saveNotifications(notifications) {
    try {
      localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(notifications));
      return { ok: true };
    } catch (error) {
      console.error("Failed to save notifications to LocalStorage:", error);
      return { ok: false };
    }
  }

  /**
   * Check if admin is currently logged in.
   */
  function isAdminLoggedIn() {
    return sessionStorage.getItem(ADMIN_SESSION_KEY) === "true";
  }

  /**
   * Persist or clear the admin login session flag.
   */
  function setAdminLoggedIn(loggedIn) {
    if (loggedIn) {
      sessionStorage.setItem(ADMIN_SESSION_KEY, "true");
    } else {
      sessionStorage.removeItem(ADMIN_SESSION_KEY);
    }
  }

  /**
   * Generate a unique Complaint ID in format: DCB-YYYY-XXXX.
   * Verifies against existing IDs so duplicates cannot happen.
   */
  function generateUniqueComplaintId() {
    const existingIds = new Set(getComplaints().map((item) => item.id));
    const year = new Date().getFullYear();
    let newId = "";

    do {
      const randomDigits = Math.floor(1000 + Math.random() * 9000);
      newId = `DCB-${year}-${randomDigits}`;
    } while (existingIds.has(newId));

    return newId;
  }

  DCB.storage = {
    normalizeComplaint,
    getComplaints,
    saveComplaints,
    getNotifications,
    saveNotifications,
    isAdminLoggedIn,
    setAdminLoggedIn,
    generateUniqueComplaintId,
  };
})(window.DCB);
