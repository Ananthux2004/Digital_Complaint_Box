/* =========================================================
   DIGITAL COMPLAINT BOX - APPLICATION ENTRY POINT
   Initializes all feature modules and renders the initial view
   once the DOM is ready.
   ========================================================= */

document.addEventListener("DOMContentLoaded", () => {
  const { DCB } = window;

  DCB.modals.init();
  DCB.navigation.init();
  DCB.submit.init();
  DCB.complaints.init();
  DCB.track.init();
  DCB.notifications.init();
  DCB.admin.init();
  DCB.adminStatus.init();

  DCB.navigation.updateAdminNavButton();
  DCB.navigation.updateNotificationBadge();
  DCB.submit.handleSubmissionTypeChange();
  DCB.submit.handleCategoryChange();
  DCB.navigation.navigateTo("home-section");
});
