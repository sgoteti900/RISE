const page = document.body.dataset.page;
const links = document.querySelectorAll(".bottom-nav a");
const PUBLIC_PAGES = new Set(["home", "splash", "signin", "signup"]);
const LEGACY_STORAGE_KEYS = [
  "rise-profile",
  "rise-auth-account",
  "rise-auth-session",
  "rise-selected-mentors",
  "rise-mentor-ratings",
];

const DEFAULT_SIGNUP_PHOTO =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 200'%3E%3Crect width='200' height='200' rx='36' fill='%23f5f5f5'/%3E%3Ccircle cx='100' cy='68' r='34' fill='%23535358'/%3E%3Cpath d='M34 168c0-33 30-60 66-60s66 27 66 60' fill='%23535358'/%3E%3C/svg%3E";

const DEFAULT_PROFILE = {
  name: "Jane Doe",
  email: "",
  occupation: "Member",
  title: "Community Member",
  company: "RISE Community",
  industry: "Community",
  bio: "I care about mentorship, growth, and access to opportunity.",
  isMentor: false,
  photo: DEFAULT_SIGNUP_PHOTO,
};

let currentSession = null;

function highlightActiveNav() {
  links.forEach((link) => {
    const href = link.getAttribute("href");
    if (
      (page === "home" && href === "index.html") ||
      (page === "post" && href === "create-post.html") ||
      (page !== "post" && href === `${page}.html`)
    ) {
      link.classList.add("active");
    }
  });
}

function clearLegacyStorage() {
  LEGACY_STORAGE_KEYS.forEach((key) => localStorage.removeItem(key));
}

function setStatus(node, text, isSuccess = false) {
  if (!node) {
    return;
  }

  node.textContent = text;
  node.classList.toggle("success", isSuccess);
}

function markInvalid(...elements) {
  elements.filter(Boolean).forEach((element) => element.classList.add("is-invalid"));
}

function clearInvalid(...elements) {
  elements.filter(Boolean).forEach((element) => element.classList.remove("is-invalid"));
}

async function apiRequest(path, options = {}) {
  const config = {
    method: "GET",
    credentials: "same-origin",
    headers: {},
    ...options,
  };

  if (config.body && !(config.body instanceof FormData)) {
    config.headers = {
      "Content-Type": "application/json",
      ...config.headers,
    };
  }

  const response = await fetch(path, config);
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const errorMessage = data.error || "Something went wrong.";
    throw new Error(errorMessage);
  }

  return data;
}

async function loadSession() {
  try {
    const session = await apiRequest("/api/session");
    currentSession = session.authenticated ? session.user : null;
    return currentSession;
  } catch (error) {
    currentSession = null;
    return null;
  }
}

async function requireAuth() {
  const session = await loadSession();

  if (PUBLIC_PAGES.has(page)) {
    if (session && (page === "signin" || page === "signup")) {
      window.location.href = "explore.html";
      return false;
    }
    return true;
  }

  if (!session) {
    window.location.href = "signin.html";
    return false;
  }

  return true;
}

function updateMentorCount(count) {
  const countNode = document.querySelector("#mentor-count");
  if (countNode) {
    countNode.textContent = String(count);
  }
}

function bindPreviewImage(fileInput, previewImage, onReady) {
  if (!fileInput || !previewImage) {
    return;
  }

  fileInput.addEventListener("change", () => {
    const file = fileInput.files && fileInput.files[0];
    if (!file) {
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      previewImage.src = String(reader.result);
      if (typeof onReady === "function") {
        onReady();
      }
    };
    reader.readAsDataURL(file);
  });
}

async function setupProfilePage() {
  const form = document.querySelector("#profile-form");
  if (!form) {
    return;
  }

  const fields = {
    name: document.querySelector("#profile-name"),
    occupation: document.querySelector("#profile-occupation"),
    title: document.querySelector("#profile-title"),
    company: document.querySelector("#profile-company"),
    industry: document.querySelector("#profile-industry"),
    bio: document.querySelector("#profile-bio"),
    isMentor: document.querySelector("#profile-mentor-toggle"),
  };

  const preview = document.querySelector("#profile-photo-preview");
  const fileInput = document.querySelector("#profile-photo");
  const status = document.querySelector("#profile-status");
  const headingName = document.querySelector("#profile-name-heading");
  const headingRole = document.querySelector("#profile-role-heading");
  const signOutButton = document.querySelector("#signout-button");
  const requiredFields = [
    fields.name,
    fields.occupation,
    fields.title,
    fields.company,
    fields.industry,
    fields.bio,
  ].filter(Boolean);

  let mentorState = { savedMentors: [], ratings: {} };

  try {
    const [{ profile }, mentors] = await Promise.all([
      apiRequest("/api/profile"),
      apiRequest("/api/mentors/state"),
    ]);
    mentorState = mentors;
    const mergedProfile = { ...DEFAULT_PROFILE, ...profile };

    fields.name.value = mergedProfile.name;
    fields.occupation.value = mergedProfile.occupation;
    fields.title.value = mergedProfile.title;
    fields.company.value = mergedProfile.company;
    fields.industry.value = mergedProfile.industry;
    fields.bio.value = mergedProfile.bio;
    fields.isMentor.checked = Boolean(mergedProfile.isMentor);
    preview.src = mergedProfile.photo || DEFAULT_PROFILE.photo;
    headingName.textContent = mergedProfile.name;
    headingRole.textContent = `${mergedProfile.title}, ${mergedProfile.industry.toLowerCase()}, ${mergedProfile.isMentor ? "mentor" : "member"}`;
    updateMentorCount(mentorState.savedMentors.length);
    setStatus(status, "Profile connected to your account.", true);
  } catch (error) {
    setStatus(status, error.message);
  }

  bindPreviewImage(fileInput, preview, () => {
    setStatus(status, "Photo ready. Save profile to update your account.");
  });

  requiredFields.forEach((field) => {
    field.addEventListener("input", () => {
      field.classList.remove("is-invalid");
    });
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    let hasError = false;
    requiredFields.forEach((field) => {
      const value = field.value.trim();
      field.classList.remove("is-invalid");
      if (!value) {
        field.classList.add("is-invalid");
        hasError = true;
      }
    });

    if (hasError) {
      setStatus(status, "Please complete all required fields.");
      return;
    }

    try {
      const response = await apiRequest("/api/profile", {
        method: "PUT",
        body: JSON.stringify({
          name: fields.name.value.trim(),
          occupation: fields.occupation.value.trim(),
          title: fields.title.value.trim(),
          company: fields.company.value.trim(),
          industry: fields.industry.value.trim(),
          bio: fields.bio.value.trim(),
          isMentor: fields.isMentor.checked,
          photo: preview.src,
        }),
      });

      const updatedProfile = response.profile;
      headingName.textContent = updatedProfile.name;
      headingRole.textContent = `${updatedProfile.title}, ${updatedProfile.industry.toLowerCase()}, ${updatedProfile.isMentor ? "mentor" : "member"}`;
      setStatus(status, "Profile saved successfully.", true);
    } catch (error) {
      setStatus(status, error.message);
    }
  });

  if (signOutButton) {
    signOutButton.addEventListener("click", async () => {
      try {
        await apiRequest("/api/signout", { method: "POST" });
      } finally {
        clearLegacyStorage();
        window.location.href = "signin.html";
      }
    });
  }
}

function setupSignupPage() {
  const form = document.querySelector("#signup-form");
  if (!form) {
    return;
  }

  const preview = document.querySelector("#signup-photo-preview");
  const fileInput = document.querySelector("#signup-photo");
  const status = document.querySelector("#signup-status");
  const passwordInput = document.querySelector("#signup-password");
  const confirmPasswordInput = document.querySelector("#signup-confirm-password");
  const passwordMatchIndicator = document.querySelector("#signup-password-match");
  const nameInput = document.querySelector("#signup-name");
  const emailInput = document.querySelector("#signup-email");
  const occupationInput = document.querySelector("#signup-occupation");
  const industryInput = document.querySelector("#signup-industry");
  const bioInput = document.querySelector("#signup-bio");
  const mentorToggle = document.querySelector("#signup-mentor-toggle");
  const signupInputs = [
    nameInput,
    emailInput,
    occupationInput,
    industryInput,
    passwordInput,
    confirmPasswordInput,
    bioInput,
  ].filter(Boolean);

  const updatePasswordMatch = () => {
    if (!passwordInput || !confirmPasswordInput || !passwordMatchIndicator) {
      return;
    }

    const password = passwordInput.value.trim();
    const confirmPassword = confirmPasswordInput.value.trim();
    passwordMatchIndicator.textContent = "";
    passwordMatchIndicator.classList.remove("is-match", "is-mismatch");

    if (!confirmPassword) {
      return;
    }

    if (password === confirmPassword) {
      passwordMatchIndicator.textContent = "Check mark: passwords match";
      passwordMatchIndicator.classList.add("is-match");
      return;
    }

    passwordMatchIndicator.textContent = "Passwords do not match";
    passwordMatchIndicator.classList.add("is-mismatch");
  };

  bindPreviewImage(fileInput, preview);

  signupInputs.forEach((input) => {
    input.addEventListener("input", () => {
      input.classList.remove("is-invalid");
    });
  });

  passwordInput.addEventListener("input", updatePasswordMatch);
  confirmPasswordInput.addEventListener("input", updatePasswordMatch);

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const name = nameInput.value.trim();
    const email = emailInput.value.trim();
    const occupation = occupationInput.value.trim();
    const industry = industryInput.value.trim();
    const password = passwordInput.value.trim();
    const confirmPassword = confirmPasswordInput.value.trim();
    const bio = bioInput.value.trim();

    clearInvalid(...signupInputs);

    if (!name || !email || !occupation || !industry || !password || !confirmPassword || !bio) {
      signupInputs.forEach((input) => {
        if (!input.value.trim()) {
          input.classList.add("is-invalid");
        }
      });
      setStatus(status, "Please complete all required fields.");
      return;
    }

    if (!email.includes("@")) {
      markInvalid(emailInput);
      setStatus(status, "Enter a valid email.");
      return;
    }

    if (password.length < 6) {
      markInvalid(passwordInput);
      setStatus(status, "Password must be at least 6 characters.");
      return;
    }

    if (password !== confirmPassword) {
      markInvalid(passwordInput, confirmPasswordInput);
      setStatus(status, "Passwords do not match.");
      return;
    }

    try {
      setStatus(status, "Creating account...", true);
      await apiRequest("/api/signup", {
        method: "POST",
        body: JSON.stringify({
          name,
          email,
          occupation,
          industry,
          password,
          bio,
          isMentor: mentorToggle.checked,
          photo: preview.src || DEFAULT_SIGNUP_PHOTO,
        }),
      });
      clearLegacyStorage();
      window.location.href = "explore.html";
    } catch (error) {
      setStatus(status, error.message);
      if (error.message.toLowerCase().includes("email")) {
        markInvalid(emailInput);
      }
    }
  });
}

function setupSigninPage() {
  const form = document.querySelector("#signin-form");
  if (!form) {
    return;
  }

  const emailInput = document.querySelector("#signin-email");
  const passwordInput = document.querySelector("#signin-password");
  const status = document.querySelector("#signin-status");
  const authInputs = [emailInput, passwordInput].filter(Boolean);

  authInputs.forEach((input) => {
    input.addEventListener("input", () => {
      input.classList.remove("is-invalid");
    });
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = emailInput.value.trim();
    const password = passwordInput.value.trim();
    clearInvalid(...authInputs);

    if (!email || !password) {
      if (!email) {
        markInvalid(emailInput);
      }
      if (!password) {
        markInvalid(passwordInput);
      }
      setStatus(status, "Enter both email and password.");
      return;
    }

    if (!email.includes("@")) {
      markInvalid(emailInput);
      setStatus(status, "Enter a valid email.");
      return;
    }

    if (password.length < 6) {
      markInvalid(passwordInput);
      setStatus(status, "Password must be at least 6 characters.");
      return;
    }

    try {
      setStatus(status, "Signing in...", true);
      await apiRequest("/api/signin", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      clearLegacyStorage();
      window.location.href = "explore.html";
    } catch (error) {
      markInvalid(emailInput, passwordInput);
      setStatus(status, error.message);
    }
  });
}

function renderSavedMentors(savedMentors) {
  const list = document.querySelector("#saved-mentor-list");
  const count = document.querySelector("#selected-mentor-count");

  if (!list || !count) {
    return;
  }

  count.textContent = String(savedMentors.length);

  if (!savedMentors.length) {
    list.innerHTML = `
      <div class="empty-state">
        <strong>No mentors added yet.</strong>
        <p>Your saved mentors will show up here after you add them above.</p>
      </div>
    `;
    return;
  }

  list.innerHTML = savedMentors
    .map(
      (mentor) => `
        <article class="saved-mentor-item">
          <div>
            <strong>${mentor.name}</strong>
            <p>${mentor.title}</p>
          </div>
          <span class="pill">Saved</span>
        </article>
      `
    )
    .join("");
}

async function setupMentorsPage() {
  const mentorCards = document.querySelectorAll(".mentor-card");
  if (!mentorCards.length) {
    return;
  }

  const industryFilter = document.querySelector("#industry-filter");
  const focusFilter = document.querySelector("#focus-filter");
  const prepFilter = document.querySelector("#prep-filter");
  let savedMentors = [];
  let mentorRatings = {};

  try {
    const state = await apiRequest("/api/mentors/state");
    savedMentors = state.savedMentors || [];
    mentorRatings = state.ratings || {};
  } catch (error) {
    console.error(error);
  }

  const renderRating = (card) => {
    const mentorId = card.dataset.mentorId;
    const rating = Number(mentorRatings[mentorId] || 0);
    const stars = card.querySelectorAll(".mentor-star");
    const ratingText = card.querySelector(".mentor-rating-text");

    stars.forEach((star) => {
      const starValue = Number(star.dataset.rating);
      star.classList.toggle("is-active", starValue <= rating);
      star.setAttribute("aria-pressed", String(starValue === rating));
    });

    if (ratingText) {
      ratingText.textContent = rating ? `${rating}/5 stars` : "Not rated yet";
    }
  };

  const syncMentorUi = () => {
    mentorCards.forEach((card) => {
      const mentorId = card.dataset.mentorId;
      const button = card.querySelector(".mentor-button");
      const isSaved = savedMentors.some((mentor) => mentor.id === mentorId);
      card.classList.toggle("is-selected", isSaved);
      button.textContent = isSaved ? "Added" : "Add Mentor";
      button.classList.toggle("is-selected", isSaved);
      renderRating(card);
    });

    renderSavedMentors(savedMentors);
    updateMentorCount(savedMentors.length);
  };

  const applyFilters = () => {
    const industryValue = industryFilter ? industryFilter.value : "all";
    const focusValue = focusFilter ? focusFilter.value : "all";
    const prepValue = prepFilter ? prepFilter.value : "all";

    mentorCards.forEach((card) => {
      const matchesIndustry = industryValue === "all" || card.dataset.industry === industryValue;
      const matchesFocus = focusValue === "all" || card.dataset.focus === focusValue;
      const matchesPrep = prepValue === "all" || card.dataset.prep === prepValue;
      card.hidden = !(matchesIndustry && matchesFocus && matchesPrep);
    });
  };

  mentorCards.forEach((card) => {
    const button = card.querySelector(".mentor-button");
    const stars = card.querySelectorAll(".mentor-star");

    button.addEventListener("click", async () => {
      try {
        const mentor = {
          mentorId: card.dataset.mentorId,
          name: card.dataset.mentorName,
          title: card.dataset.title || card.querySelector("p").textContent,
        };
        const state = await apiRequest("/api/mentors/toggle", {
          method: "POST",
          body: JSON.stringify(mentor),
        });
        savedMentors = state.savedMentors || [];
        mentorRatings = state.ratings || mentorRatings;
        syncMentorUi();
      } catch (error) {
        console.error(error);
      }
    });

    stars.forEach((star) => {
      star.addEventListener("click", async () => {
        try {
          const state = await apiRequest("/api/mentors/rate", {
            method: "POST",
            body: JSON.stringify({
              mentorId: card.dataset.mentorId,
              rating: Number(star.dataset.rating),
            }),
          });
          savedMentors = state.savedMentors || savedMentors;
          mentorRatings = state.ratings || {};
          syncMentorUi();
        } catch (error) {
          console.error(error);
        }
      });
    });
  });

  if (industryFilter) {
    industryFilter.addEventListener("change", applyFilters);
  }

  if (focusFilter) {
    focusFilter.addEventListener("change", applyFilters);
  }

  if (prepFilter) {
    prepFilter.addEventListener("change", applyFilters);
  }

  syncMentorUi();
  applyFilters();
}

async function startApp() {
  highlightActiveNav();
  const canContinue = await requireAuth();
  if (!canContinue) {
    return;
  }

  clearLegacyStorage();
  await setupProfilePage();
  setupSigninPage();
  setupSignupPage();
  await setupMentorsPage();
}

startApp();
