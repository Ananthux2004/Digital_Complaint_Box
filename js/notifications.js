/* =========================================================
   DIGITAL COMPLAINT BOX - NOTIFICATIONS MODULE
   Manages internal website notifications, unread counts,
   read/clear actions, and tracking deep-links.
   ========================================================= */

(function (DCB) {
  let notificationsContainer;
  let markAllReadBtn;
  let clearNotificationsBtn;

  /**
   * Create a new internal website notification when admin updates a complaint.
   */
  function addStatusNotification(complaint, previousStatus, newStatus, explanation) {
    const { MAX_NOTIFICATIONS } = DCB.config;
    const { getNotifications, saveNotifications } = DCB.storage;

    const notifications = getNotifications();
    const newNotification = {
      id: `NOTIF-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
      complaintId: complaint.id,
      subject: complaint.subject,
      previousStatus,
      newStatus,
      message: explanation,
      createdAt: new Date().toISOString(),
      read: false,
    };

    notifications.unshift(newNotification);
    // Keep latest notifications to protect LocalStorage space
    saveNotifications(notifications.slice(0, MAX_NOTIFICATIONS));
    DCB.navigation.updateNotificationBadge();
  }

  /**
   * Render the Website Notifications section.
   */
  function render() {
    const { getNotifications } = DCB.storage;
    const { escapeHtml, formatDateTime, getStatusBadgeClass } = DCB.utils;

    const notifications = getNotifications();

    if (notifications.length === 0) {
      notificationsContainer.innerHTML = `
        <div class="empty-state">
          <h3>No Notifications Yet</h3>
          <p>When an administrator updates a complaint status, notifications will appear here.</p>
        </div>
      `;
      return;
    }

    const cardsHtml = notifications
      .map(
        (notif) => `
          <article class="notification-card ${notif.read ? "" : "unread"}">
            <div>
              <div class="notification-meta">
                ${notif.read ? "" : '<span class="unread-dot" title="Unread"></span>'}
                <strong>${escapeHtml(notif.complaintId)}</strong>
                <span>&bull; ${escapeHtml(notif.subject)}</span>
                <span class="status-badge ${getStatusBadgeClass(notif.newStatus)}">
                  ${escapeHtml(notif.previousStatus)} &rarr; ${escapeHtml(notif.newStatus)}
                </span>
              </div>
              <p class="notification-message">${escapeHtml(notif.message)}</p>
              <span class="notification-time">${escapeHtml(formatDateTime(notif.createdAt))}</span>
            </div>
            <div class="notification-actions">
              ${
                notif.read
                  ? ""
                  : `<button type="button" class="btn btn-sm btn-outline" data-action="mark-read" data-notification-id="${escapeHtml(notif.id)}">Mark as Read</button>`
              }
              <button
                type="button"
                class="btn btn-sm btn-primary"
                data-action="view-update"
                data-notification-id="${escapeHtml(notif.id)}"
                data-complaint-id="${escapeHtml(notif.complaintId)}"
              >
                View Update
              </button>
            </div>
          </article>
        `
      )
      .join("");

    notificationsContainer.innerHTML = `<div class="notifications-list">${cardsHtml}</div>`;
  }

  /**
   * Mark a single notification as read and refresh badge & list.
   */
  function markAsRead(notificationId) {
    const { getNotifications, saveNotifications } = DCB.storage;
    const notifications = getNotifications().map((item) =>
      item.id === notificationId ? { ...item, read: true } : item
    );
    saveNotifications(notifications);
    DCB.navigation.updateNotificationBadge();
    render();
  }

  /**
   * Bind notification action buttons and delegated card clicks.
   */
  function init() {
    notificationsContainer = document.getElementById("notificationsContainer");
    markAllReadBtn = document.getElementById("markAllReadBtn");
    clearNotificationsBtn = document.getElementById("clearNotificationsBtn");

    notificationsContainer.addEventListener("click", (event) => {
      const actionBtn = event.target.closest("[data-action]");
      if (!actionBtn) return;

      const { action, notificationId, complaintId } = actionBtn.dataset;
      if (action === "mark-read") {
        markAsRead(notificationId);
      } else if (action === "view-update") {
        markAsRead(notificationId);
        DCB.track.trackById(complaintId);
      }
    });

    markAllReadBtn.addEventListener("click", () => {
      const { getNotifications, saveNotifications } = DCB.storage;
      const notifications = getNotifications();
      if (notifications.length === 0) return;

      const updated = notifications.map((item) => ({ ...item, read: true }));
      saveNotifications(updated);
      DCB.navigation.updateNotificationBadge();
      render();
      DCB.utils.showToast("All notifications marked as read.");
    });

    clearNotificationsBtn.addEventListener("click", () => {
      const { getNotifications, saveNotifications } = DCB.storage;
      if (getNotifications().length === 0) return;

      saveNotifications([]);
      DCB.navigation.updateNotificationBadge();
      render();
      DCB.utils.showToast("All notifications cleared.");
    });
  }

  DCB.notifications = {
    init,
    addStatusNotification,
    render,
    markAsRead,
  };
})(window.DCB);
