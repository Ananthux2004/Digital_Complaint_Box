/* =========================================================
   DIGITAL COMPLAINT BOX - SUBMIT COMPLAINT MODULE
   Handles Normal vs Anonymous mode toggling, dynamic Faculty
   fields, client-side validation, and complaint creation.
   ========================================================= */

(function (DCB) {
  let complaintForm;
  let submitAlert;
  let resetFormBtn;
  let submissionTypeRadios;
  let normalOptionCard;
  let anonymousOptionCard;
  let anonymousNotice;
  let normalUserFields;
  let complaintCategorySelect;
  let facultyFields;

  /**
   * Get the currently selected submission type ("Normal" or "Anonymous").
   */
  function getSelectedSubmissionType() {
    const checked = document.querySelector('input[name="submissionType"]:checked');
    return checked ? checked.value : "Normal";
  }

  /**
   * Toggle Normal vs Anonymous user fields dynamically.
   */
  function handleSubmissionTypeChange() {
    const { setFieldError } = DCB.utils;
    const submissionType = getSelectedSubmissionType();
    const isAnonymous = submissionType === "Anonymous";

    normalOptionCard.classList.toggle("active", !isAnonymous);
    anonymousOptionCard.classList.toggle("active", isAnonymous);
    normalUserFields.classList.toggle("hidden", isAnonymous);
    anonymousNotice.classList.toggle("hidden", !isAnonymous);

    const fullNameInput = document.getElementById("fullName");
    const emailInput = document.getElementById("emailAddress");

    if (isAnonymous) {
      fullNameInput.value = "";
      emailInput.value = "";
      setFieldError(fullNameInput, document.getElementById("fullNameError"), "");
      setFieldError(emailInput, document.getElementById("emailError"), "");
    }
  }

  /**
   * Toggle Faculty Name & Department fields when Category is "Faculty".
   */
  function handleCategoryChange() {
    const { setFieldError } = DCB.utils;
    const isFaculty = complaintCategorySelect.value === "Faculty";
    facultyFields.classList.toggle("hidden", !isFaculty);

    if (!isFaculty) {
      const facultyNameInput = document.getElementById("facultyName");
      const facultyDeptInput = document.getElementById("facultyDepartment");
      facultyNameInput.value = "";
      facultyDeptInput.value = "";
      setFieldError(facultyNameInput, document.getElementById("facultyNameError"), "");
      setFieldError(facultyDeptInput, document.getElementById("facultyDepartmentError"), "");
    }
  }

  /**
   * Clear all validation errors on the complaint submission form.
   */
  function clearSubmitErrors() {
    const { setFieldError } = DCB.utils;
    const fields = [
      ["fullName", "fullNameError"],
      ["emailAddress", "emailError"],
      ["complaintCategory", "categoryError"],
      ["complaintSubject", "subjectError"],
      ["facultyName", "facultyNameError"],
      ["facultyDepartment", "facultyDepartmentError"],
      ["complaintDescription", "descriptionError"],
    ];

    fields.forEach(([inputId, errorId]) => {
      setFieldError(document.getElementById(inputId), document.getElementById(errorId), "");
    });
  }

  /**
   * Validate and submit a new complaint record.
   */
  function handleFormSubmit(event) {
    event.preventDefault();
    const { getComplaints, saveComplaints, generateUniqueComplaintId } = DCB.storage;
    const { escapeHtml, isValidEmail, showAlert, hideAlert, showToast, setFieldError } = DCB.utils;

    clearSubmitErrors();
    hideAlert(submitAlert);

    const submissionType = getSelectedSubmissionType();
    const isAnonymous = submissionType === "Anonymous";

    const fullNameInput = document.getElementById("fullName");
    const emailInput = document.getElementById("emailAddress");
    const categoryInput = document.getElementById("complaintCategory");
    const subjectInput = document.getElementById("complaintSubject");
    const facultyNameInput = document.getElementById("facultyName");
    const facultyDeptInput = document.getElementById("facultyDepartment");
    const descriptionInput = document.getElementById("complaintDescription");

    const fullName = isAnonymous ? "" : fullNameInput.value.trim();
    const email = isAnonymous ? "" : emailInput.value.trim();
    const category = categoryInput.value.trim();
    const isFacultyCategory = category === "Faculty";
    const facultyName = isFacultyCategory ? facultyNameInput.value.trim() : "";
    const facultyDepartment = isFacultyCategory ? facultyDeptInput.value.trim() : "";
    const subject = subjectInput.value.trim();
    const description = descriptionInput.value.trim();

    let hasError = false;

    // Validate personal details only for Normal complaints
    if (!isAnonymous) {
      if (fullName.length < 2) {
        setFieldError(fullNameInput, document.getElementById("fullNameError"), "Please enter your full name.");
        hasError = true;
      }

      if (!email) {
        setFieldError(emailInput, document.getElementById("emailError"), "Email address is required.");
        hasError = true;
      } else if (!isValidEmail(email)) {
        setFieldError(emailInput, document.getElementById("emailError"), "Please enter a valid email address.");
        hasError = true;
      }
    }

    if (!category) {
      setFieldError(categoryInput, document.getElementById("categoryError"), "Please select a complaint category.");
      hasError = true;
    }

    // Validate concerned Faculty details when category is Faculty
    if (isFacultyCategory) {
      if (facultyName.length < 2) {
        setFieldError(
          facultyNameInput,
          document.getElementById("facultyNameError"),
          "Please enter the concerned faculty member's name."
        );
        hasError = true;
      }

      if (facultyDepartment.length < 2) {
        setFieldError(
          facultyDeptInput,
          document.getElementById("facultyDepartmentError"),
          "Please enter the faculty member's department."
        );
        hasError = true;
      }
    }

    if (subject.length < 3) {
      setFieldError(
        subjectInput,
        document.getElementById("subjectError"),
        "Please enter a brief subject (at least 3 characters)."
      );
      hasError = true;
    }

    if (description.length < 10) {
      setFieldError(
        descriptionInput,
        document.getElementById("descriptionError"),
        "Please describe your complaint in at least 10 characters."
      );
      hasError = true;
    }

    if (hasError) {
      showAlert(submitAlert, "Please fix the highlighted fields before submitting.", "error");
      return;
    }

    const nowIso = new Date().toISOString();

    // Create and save new complaint object (no personal info stored if Anonymous)
    const newComplaint = {
      id: generateUniqueComplaintId(),
      submissionType,
      fullName: isAnonymous ? "" : fullName,
      email: isAnonymous ? "" : email,
      category,
      facultyName: isFacultyCategory ? facultyName : "",
      facultyDepartment: isFacultyCategory ? facultyDepartment : "",
      subject,
      description,
      status: "Pending",
      createdAt: nowIso,
      updatedAt: nowIso,
      latestComment: "",
      history: [],
    };

    const complaints = getComplaints();
    complaints.unshift(newComplaint);
    const saveResult = saveComplaints(complaints);

    if (!saveResult.ok) {
      showAlert(submitAlert, escapeHtml(saveResult.error), "error");
      return;
    }

    complaintForm.reset();
    handleSubmissionTypeChange();
    handleCategoryChange();

    showAlert(
      submitAlert,
      `
        <strong>${escapeHtml(submissionType)} Complaint Submitted Successfully!</strong><br />
        Your unique Complaint ID is <strong>${escapeHtml(newComplaint.id)}</strong>.
        Save this ID to track your complaint status.<br /><br />
        <button type="button" class="btn btn-sm btn-primary" data-track-id="${escapeHtml(newComplaint.id)}">
          Track This Complaint Now
        </button>
      `,
      "success"
    );

    showToast(`Complaint ${newComplaint.id} submitted!`);
  }

  /**
   * Bind submit complaint form event listeners.
   */
  function init() {
    complaintForm = document.getElementById("complaintForm");
    submitAlert = document.getElementById("submitAlert");
    resetFormBtn = document.getElementById("resetFormBtn");
    submissionTypeRadios = document.querySelectorAll('input[name="submissionType"]');
    normalOptionCard = document.getElementById("normalOptionCard");
    anonymousOptionCard = document.getElementById("anonymousOptionCard");
    anonymousNotice = document.getElementById("anonymousNotice");
    normalUserFields = document.getElementById("normalUserFields");
    complaintCategorySelect = document.getElementById("complaintCategory");
    facultyFields = document.getElementById("facultyFields");

    submissionTypeRadios.forEach((radio) => {
      radio.addEventListener("change", handleSubmissionTypeChange);
    });

    complaintCategorySelect.addEventListener("change", handleCategoryChange);
    complaintForm.addEventListener("submit", handleFormSubmit);

    submitAlert.addEventListener("click", (event) => {
      const trackBtn = event.target.closest("[data-track-id]");
      if (trackBtn) {
        DCB.track.trackById(trackBtn.dataset.trackId);
      }
    });

    resetFormBtn.addEventListener("click", () => {
      // Defer dynamic visibility update until browser resets radio/select values
      setTimeout(() => {
        clearSubmitErrors();
        DCB.utils.hideAlert(submitAlert);
        handleSubmissionTypeChange();
        handleCategoryChange();
      }, 0);
    });
  }

  DCB.submit = {
    init,
    handleSubmissionTypeChange,
    handleCategoryChange,
  };
})(window.DCB);
