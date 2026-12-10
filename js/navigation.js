/* =========================================================
   DIGITAL COMPLAINT BOX - NAVIGATION & ROUTING MODULE
   Handles single-page section switching, navbar state,
   mobile menu toggle, and unread notification badge.
   ========================================================= */

(function (DCB) {
  let pageSections;
  let navLinks;
  let navLinksContainer;
  let menuToggleBtn;
  let navAdminBtn;
  let notificationBadge;

  /**
   * Update the Admin navigation button label based on login state.
   */
  function updateAdminNavButton() {
    if (DCB.storage.isAdminLoggedIn()) {
      navAdminBtn.textContent = "Admin Dashboard";
      navAdminBtn.dataset.section = "admin-dashboard-section";
    } else {
      navAdminBtn.textContent = "Admin Login";
      navAdminBtn.dataset.section = "admin-login-section";
    }
  }

  /**
   * Update the unread notification counter badge in the navbar.
   */
  function updateNotificationBadge() {
    const unreadCount = DCB.storage.getNotifications().filter((item) => !item.read).length;
    if (unreadCount > 0) {
      notificationBadge.textContent = unreadCount > 99 ? "99+" : String(unreadCount);
      notificationBadge.classList.remove("hidden");
    } else {
      notificationBadge.textContent = "0";
      notificationBadge.classList.add("hidden");
    }
  }

  /**
   * Switch visible section ("page") and update active navbar state.
   */
  function navigateTo(sectionId) {
    const loggedIn = DCB.storage.isAdminLoggedIn();

    if (sectionId === "admin-dashboard-section" && !loggedIn) {
      sectionId = "admin-login-section";
    }

    if (sectionId === "admin-login-section" && loggedIn) {
      sectionId = "admin-dashboard-section";
    }

    pageSections.forEach((section) => {
      section.classList.toggle("active", section.id === sectionId);
    });

    navLinks.forEach((link) => {
      link.classList.toggle("active", link.dataset.section === sectionId);
    });

    // Close mobile menu after clicking a link
    navLinksContainer.classList.remove("open");
    menuToggleBtn.setAttribute("aria-expanded", "false");

    // Refresh dynamic views when entering them
    if (sectionId === "view-section") {
      DCB.complaints.render();
    } else if (sectionId === "notifications-section") {
      DCB.notifications.render();
    } else if (sectionId === "admin-dashboard-section") {
      DCB.admin.renderDashboard();
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  /**
   * Bind navigation and global click delegation listeners.
   */
  function init() {
    pageSections = document.querySelectorAll(".page-section");
    navLinks = document.querySelectorAll(".nav-link");
    navLinksContainer = document.getElementById("navLinks");
    menuToggleBtn = document.getElementById("menuToggleBtn");
    navAdminBtn = document.getElementById("navAdminBtn");
    notificationBadge = document.getElementById("notificationBadge");

    navLinks.forEach((button) => {
      button.addEventListener("click", () => {
        navigateTo(button.dataset.section);
      });
    });

    // Brand logo, quick-navigation buttons & clickable evidence thumbnails
    document.addEventListener("click", (event) => {
      const navTarget = event.target.closest("[data-navigate]");
      if (navTarget) {
        navigateTo(navTarget.dataset.navigate);
        return;
      }

      const brandTarget = event.target.closest(".brand");
      if (brandTarget) {
        event.preventDefault();
        navigateTo("home-section");
        return;
      }

      const previewImgTarget = event.target.closest(".js-preview-image");
      if (previewImgTarget) {
        DCB.modals.openImageLightbox(
          previewImgTarget.getAttribute("src"),
          previewImgTarget.dataset.caption || "Evidence Image"
        );
      }
    });

    menuToggleBtn.addEventListener("click", () => {
      const isOpen = navLinksContainer.classList.toggle("open");
      menuToggleBtn.setAttribute("aria-expanded", String(isOpen));
    });
  }

  DCB.navigation = {
    init,
    navigateTo,
    updateAdminNavButton,
    updateNotificationBadge,
  };
})(window.DCB);
