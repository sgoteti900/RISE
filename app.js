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
const POST_INTERACTION_STORAGE_KEY = "rise-post-interactions";
const POST_INTERACTION_MIGRATION_KEY = "rise-post-interactions-v2";
const GUEST_SESSION_KEY = "rise-guest-session";
const SEEDED_POST_COMMENTS = {
  "explore-ariana": [
    { author: "Maya", text: "Your laptop setup and notes make this feel so polished. The dashboard cards look really clear." },
    { author: "Nina", text: "I love seeing the sketch notes beside the screen. It really shows the work behind the final dashboard." },
  ],
  "explore-devon": [
    { author: "Ariana", text: "This table conversation looks so warm and collaborative. It really feels like a real meetup." },
    { author: "Leila", text: "I love how engaged everyone looks in the room. This photo makes the event feel so inviting." },
  ],
  "explore-nina": [
    { author: "Priya", text: "The certificate and study materials together make this such a satisfying finish line moment." },
    { author: "Dani", text: "Your notes and prep setup look so organized. I can tell how much work went into this." },
  ],
  "explore-leila": [
    { author: "Sofia", text: "The laptop and handwritten notes make this feel like such a real founder moment." },
    { author: "Grace", text: "I love the build-in-public energy here. The workspace photo fits the pitch update perfectly." },
  ],
};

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

const MENTOR_DIRECTORY = {
  "emma-watson": {
    name: "Aaliyah Brooks",
    occupation: "UN Ambassador",
    company: "Global Futures Initiative",
    industry: "Social Impact",
    focus: "Leadership",
    prep: "Confidence",
    bio: "I help women build confidence, speak up in high-stakes rooms, and grow into leadership roles with clarity.",
    rating: "4.9",
    ratingsCount: "138",
    hours: "420",
    initials: "AB",
    gradient: "gradient-one",
  },
  "sridhar-goteti": {
    name: "Maya Reynolds",
    occupation: "SVP of Sales",
    company: "Northbridge Growth",
    industry: "Business",
    focus: "Strategy",
    prep: "Interviews",
    bio: "I mentor early-career professionals on strategic thinking, executive communication, and interviewing with confidence.",
    rating: "4.8",
    ratingsCount: "112",
    hours: "365",
    initials: "MR",
    gradient: "gradient-two",
  },
  "jane-doe": {
    name: "Nia Alvarez",
    occupation: "Talk Show Host",
    company: "Studio Horizon",
    industry: "Media",
    focus: "Storytelling",
    prep: "Networking",
    bio: "I work with women on storytelling, public presence, and building authentic industry relationships.",
    rating: "4.9",
    ratingsCount: "164",
    hours: "510",
    initials: "NA",
    gradient: "gradient-three",
  },
  "jason-citron": {
    name: "Zara Bennett",
    occupation: "Founder",
    company: "Launch Harbor",
    industry: "Entrepreneurship",
    focus: "Startup",
    prep: "Internships",
    bio: "I support founders and aspiring builders with startup thinking, resilience, and early-stage execution.",
    rating: "4.7",
    ratingsCount: "96",
    hours: "288",
    initials: "ZB",
    gradient: "gradient-four",
  },
  "liam-foster": {
    name: "Leila Foster",
    occupation: "Product Director",
    company: "Atlas Tech",
    industry: "Technology",
    focus: "Startup",
    prep: "Internships",
    bio: "I mentor students and junior builders who want to break into product, tech, and startup teams.",
    rating: "4.8",
    ratingsCount: "121",
    hours: "340",
    initials: "LF",
    gradient: "gradient-one",
  },
  "priya-shah": {
    name: "Priya Shah",
    occupation: "Finance Lead",
    company: "Riverstone Capital",
    industry: "Finance",
    focus: "Strategy",
    prep: "Interviews",
    bio: "I help mentees sharpen financial thinking, structure strong applications, and prep for selective interviews.",
    rating: "4.9",
    ratingsCount: "149",
    hours: "472",
    initials: "PS",
    gradient: "gradient-two",
  },
  "daniel-kim": {
    name: "Dani Kim",
    occupation: "Program Advisor",
    company: "Open Path Education",
    industry: "Education",
    focus: "Leadership",
    prep: "Confidence",
    bio: "I guide learners through confidence-building, leadership growth, and making thoughtful career moves.",
    rating: "4.8",
    ratingsCount: "88",
    hours: "295",
    initials: "DK",
    gradient: "gradient-three",
  },
  "sofia-martinez": {
    name: "Sofia Martinez",
    occupation: "Creative Producer",
    company: "Signal House Media",
    industry: "Media",
    focus: "Storytelling",
    prep: "Networking",
    bio: "I mentor creators on storytelling, pitch development, and building a meaningful presence in media.",
    rating: "4.7",
    ratingsCount: "104",
    hours: "318",
    initials: "SM",
    gradient: "gradient-four",
  },
  "noah-thompson": {
    name: "Noelle Thompson",
    occupation: "Operations Manager",
    company: "Bridgepoint Works",
    industry: "Business",
    focus: "Career Growth",
    prep: "Interviews",
    bio: "I support mentees with career transitions, process thinking, and preparing for growth-oriented roles.",
    rating: "4.6",
    ratingsCount: "76",
    hours: "254",
    initials: "NT",
    gradient: "gradient-one",
  },
  "amara-okafor": {
    name: "Amara Okafor",
    occupation: "Education Advocate",
    company: "Forward Learning Fund",
    industry: "Social Impact",
    focus: "Strategy",
    prep: "Confidence",
    bio: "I help women turn lived experience into strategy, advocacy, and long-term personal growth.",
    rating: "4.9",
    ratingsCount: "132",
    hours: "401",
    initials: "AO",
    gradient: "gradient-two",
  },
  "elena-park": {
    name: "Elena Park",
    occupation: "Clinical Research Lead",
    company: "Northstar Health",
    industry: "Healthcare",
    focus: "Career Growth",
    prep: "Interviews",
    bio: "I mentor women pursuing healthcare and research careers, especially around clarity, applications, and momentum.",
    rating: "4.8",
    ratingsCount: "91",
    hours: "286",
    initials: "EP",
    gradient: "gradient-three",
  },
  "omar-hassan": {
    name: "Amara Hassan",
    occupation: "Learning Program Director",
    company: "Elevate Learning Lab",
    industry: "Education",
    focus: "Leadership",
    prep: "Confidence",
    bio: "I help mentees strengthen their leadership voice, learning habits, and confidence in public-facing spaces.",
    rating: "4.7",
    ratingsCount: "83",
    hours: "270",
    initials: "AH",
    gradient: "gradient-four",
  },
  "grace-mensah": {
    name: "Grace Mensah",
    occupation: "Investment Analyst",
    company: "Summit Equity",
    industry: "Finance",
    focus: "Strategy",
    prep: "Internships",
    bio: "I support women entering finance with resume review, internship prep, and practical career strategy.",
    rating: "4.8",
    ratingsCount: "95",
    hours: "301",
    initials: "GM",
    gradient: "gradient-one",
  },
  "rafael-silva": {
    name: "Rafaela Silva",
    occupation: "Startup Advisor",
    company: "Catalyst Foundry",
    industry: "Entrepreneurship",
    focus: "Startup",
    prep: "Networking",
    bio: "I mentor founders and aspiring entrepreneurs on early traction, relationships, and building with confidence.",
    rating: "4.9",
    ratingsCount: "126",
    hours: "388",
    initials: "RS",
    gradient: "gradient-two",
  },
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
  const isGuest = localStorage.getItem(GUEST_SESSION_KEY) === "true";

  if (PUBLIC_PAGES.has(page)) {
    if (session && (page === "signin" || page === "signup")) {
      window.location.href = "explore.html";
      return false;
    }
    return true;
  }

  if (isGuest) {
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

function setupPasswordToggle(inputSelector, buttonSelector) {
  const input = document.querySelector(inputSelector);
  const button = document.querySelector(buttonSelector);

  if (!input || !button) {
    return;
  }

  button.addEventListener("click", () => {
    const isHidden = input.type === "password";
    input.type = isHidden ? "text" : "password";
    button.textContent = isHidden ? "Hide" : "Show";
    button.setAttribute("aria-label", `${isHidden ? "Hide" : "Show"} password`);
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
  const profileTag = document.querySelector(".profile-tag");
  const photoPicker = document.querySelector(".profile-photo-picker");
  const photoChip = document.querySelector(".photo-edit-chip");
  const guestCta = document.querySelector("#guest-profile-cta");
  const requiredFields = [
    fields.name,
    fields.occupation,
    fields.title,
    fields.company,
    fields.industry,
    fields.bio,
  ].filter(Boolean);
  const isGuest = localStorage.getItem(GUEST_SESSION_KEY) === "true";

  let mentorState = { savedMentors: [], ratings: {} };

  if (isGuest) {
    preview.src = DEFAULT_SIGNUP_PHOTO;
    headingName.textContent = "Guest";
    headingRole.textContent = "Create an account to build your profile, save mentors, and post in the community.";
    if (profileTag) {
      profileTag.textContent = "Guest Access";
    }
    if (photoChip) {
      photoChip.textContent = "Guest";
    }
    if (photoPicker) {
      photoPicker.classList.add("is-guest");
    }
    if (fileInput) {
      fileInput.disabled = true;
    }
    updateMentorCount(0);
    const postCountNode = document.querySelector("#post-count");
    if (postCountNode) {
      postCountNode.textContent = "0";
    }
    const accountStatusNode = document.querySelector("#account-status");
    if (accountStatusNode) {
      accountStatusNode.textContent = "Guest";
    }
    form.classList.add("is-hidden");
    if (guestCta) {
      guestCta.classList.remove("is-hidden");
    }
    return;
  }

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
    const postCountNode = document.querySelector("#post-count");
    if (postCountNode) {
      postCountNode.textContent = "0";
    }
    const accountStatusNode = document.querySelector("#account-status");
    if (accountStatusNode) {
      accountStatusNode.textContent = "Live";
    }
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
        localStorage.removeItem(GUEST_SESSION_KEY);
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
  setupPasswordToggle("#signup-password", "#signup-password-toggle");
  setupPasswordToggle("#signup-confirm-password", "#signup-confirm-password-toggle");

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
    const email = emailInput.value.trim().toLowerCase();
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
      localStorage.removeItem(GUEST_SESSION_KEY);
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
  const guestButton = document.querySelector("#guest-signin-button");
  const authInputs = [emailInput, passwordInput].filter(Boolean);
  setupPasswordToggle("#signin-password", "#signin-password-toggle");

  authInputs.forEach((input) => {
    input.addEventListener("input", () => {
      input.classList.remove("is-invalid");
    });
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = emailInput.value.trim().toLowerCase();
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
      localStorage.removeItem(GUEST_SESSION_KEY);
      window.location.href = "explore.html";
    } catch (error) {
      markInvalid(emailInput, passwordInput);
      setStatus(status, error.message);
    }
  });

  if (guestButton) {
    guestButton.addEventListener("click", () => {
      clearLegacyStorage();
      localStorage.setItem(GUEST_SESSION_KEY, "true");
      window.location.href = "explore.html";
    });
  }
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
            <p>Waiting for ${mentor.name} to confirm mentorship.</p>
          </div>
          <span class="pill">Pending</span>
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
      button.textContent = isSaved ? "Requested" : "Add Mentor";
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
    const mentorId = card.dataset.mentorId;
    const button = card.querySelector(".mentor-button");
    const stars = card.querySelectorAll(".mentor-star");
    const existingActions = card.querySelector(".mentor-card-actions");

    if (!existingActions && button) {
      const actionRow = document.createElement("div");
      actionRow.className = "mentor-card-actions";

      const profileLink = document.createElement("a");
      profileLink.className = "secondary-button mentor-profile-link";
      profileLink.href = `mentor-profile.html?id=${encodeURIComponent(mentorId)}`;
      profileLink.textContent = "View Profile";

      button.parentNode.insertBefore(actionRow, button);
      actionRow.appendChild(profileLink);
      actionRow.appendChild(button);
    }

    button.addEventListener("click", async () => {
      try {
        const mentor = {
          mentorId,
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

function setupMemberPage() {
  const nameNode = document.querySelector("#member-name-heading");
  if (!nameNode) {
    return;
  }

  const params = new URLSearchParams(window.location.search);
  const member = {
    name: params.get("name") || "Community Member",
    title: params.get("title") || "RISE Member",
    industry: params.get("industry") || "Community",
    bio:
      params.get("bio") ||
      "Passionate about growth, community, and helping others move forward.",
    image:
      params.get("image") || "https://picsum.photos/seed/member-default/400/400",
    likes: params.get("likes") || "0",
    comments: params.get("comments") || "0",
  };

  const headingRole = document.querySelector("#member-role-heading");
  const photo = document.querySelector("#member-photo-preview");
  const nameField = document.querySelector("#member-name");
  const titleField = document.querySelector("#member-title");
  const industryField = document.querySelector("#member-industry");
  const bioField = document.querySelector("#member-bio");
  const likesNode = document.querySelector("#member-likes");
  const commentsNode = document.querySelector("#member-comments");

  nameNode.textContent = member.name;
  headingRole.textContent = `${member.title}, ${member.industry.toLowerCase()}`;
  if (photo) {
    photo.src = member.image;
    photo.alt = `${member.name} portrait`;
  }
  if (nameField) {
    nameField.value = member.name;
  }
  if (titleField) {
    titleField.value = member.title;
  }
  if (industryField) {
    industryField.value = member.industry;
  }
  if (bioField) {
    bioField.value = member.bio;
  }
  if (likesNode) {
    likesNode.textContent = member.likes;
  }
  if (commentsNode) {
    commentsNode.textContent = member.comments;
  }
}

function setupResourcesPage() {
  const resourceCards = document.querySelectorAll(".resource-card[data-industry]");
  if (!resourceCards.length) {
    return;
  }

  const industryFilter = document.querySelector("#resource-industry-filter");
  if (!industryFilter) {
    return;
  }

  const applyResourceFilters = () => {
    const industryValue = industryFilter.value;

    resourceCards.forEach((card) => {
      const matchesIndustry = industryValue === "all" || card.dataset.industry === industryValue;
      card.hidden = !matchesIndustry;
      card.classList.toggle("is-hidden", !matchesIndustry);
      card.style.display = matchesIndustry ? "" : "none";
    });
  };

  industryFilter.addEventListener("change", applyResourceFilters);
  industryFilter.addEventListener("input", applyResourceFilters);
  applyResourceFilters();
}

function setupMentorProfilePage() {
  const nameNode = document.querySelector("#mentor-profile-name");
  if (!nameNode) {
    return;
  }

  const params = new URLSearchParams(window.location.search);
  const mentorId = params.get("id") || "emma-watson";
  const mentor = MENTOR_DIRECTORY[mentorId] || MENTOR_DIRECTORY["emma-watson"];

  const badge = document.querySelector("#mentor-profile-badge");
  const avatar = document.querySelector("#mentor-profile-avatar");
  const focus = document.querySelector("#mentor-profile-focus");
  const role = document.querySelector("#mentor-profile-role");
  const rating = document.querySelector("#mentor-profile-rating");
  const ratingsCount = document.querySelector("#mentor-profile-ratings-count");
  const hours = document.querySelector("#mentor-profile-hours");
  const occupation = document.querySelector("#mentor-profile-occupation");
  const company = document.querySelector("#mentor-profile-company");
  const industry = document.querySelector("#mentor-profile-industry");
  const prep = document.querySelector("#mentor-profile-prep");
  const bio = document.querySelector("#mentor-profile-bio");
  const status = document.querySelector("#mentor-profile-status");

  nameNode.textContent = mentor.name;
  focus.textContent = mentor.focus;
  role.textContent = `${mentor.occupation}, ${mentor.industry.toLowerCase()}`;
  rating.textContent = mentor.rating;
  ratingsCount.textContent = mentor.ratingsCount;
  hours.textContent = mentor.hours;
  occupation.value = mentor.occupation;
  company.value = mentor.company;
  industry.value = mentor.industry;
  prep.value = mentor.prep;
  bio.value = mentor.bio;
  avatar.textContent = mentor.initials;
  badge.className = `mentor-photo mentor-photo-large ${mentor.gradient}`;
  if (status) {
    status.textContent = `This mentor focuses on ${mentor.focus.toLowerCase()} and supports ${mentor.prep.toLowerCase()} prep.`;
  }
}

function readPostInteractions() {
  try {
    return JSON.parse(localStorage.getItem(POST_INTERACTION_STORAGE_KEY) || "{}");
  } catch (error) {
    return {};
  }
}

function writePostInteractions(value) {
  localStorage.setItem(POST_INTERACTION_STORAGE_KEY, JSON.stringify(value));
}

function migratePostInteractions(state) {
  const migrated = localStorage.getItem(POST_INTERACTION_MIGRATION_KEY);
  if (migrated) {
    return state;
  }

  const nextState = { ...state };
  if (nextState["explore-ariana"]) {
    nextState["explore-ariana"] = {
      ...nextState["explore-ariana"],
      comments: [],
    };
  }

  localStorage.setItem(POST_INTERACTION_MIGRATION_KEY, "true");
  writePostInteractions(nextState);
  return nextState;
}

function getCurrentCommentAuthor() {
  if (currentSession?.name) {
    return { label: "You", stored: currentSession.name };
  }

  return { label: "Guest", stored: "Guest" };
}

function normalizeSavedComments(comments = []) {
  return comments.map((comment) => {
    if (typeof comment === "string") {
      return {
        author: currentSession?.name ? "You" : "Guest",
        text: comment,
      };
    }

    return {
      author: comment.author || "Guest",
      text: comment.text || "",
    };
  });
}

function getCommentsForPost(postId, savedComments = []) {
  const seededComments = SEEDED_POST_COMMENTS[postId] || [];
  return [...seededComments, ...normalizeSavedComments(savedComments)];
}

function setupPostInteractions() {
  const postCards = document.querySelectorAll(".post-card[data-post-id]");
  if (!postCards.length) {
    return;
  }

  let interactionState = migratePostInteractions(readPostInteractions());
  let activePostCard = null;

  const modal = document.createElement("div");
  modal.className = "comment-modal";
  modal.innerHTML = `
    <div class="comment-modal-backdrop" data-comment-close></div>
    <div class="comment-modal-panel" role="dialog" aria-modal="true" aria-labelledby="comment-modal-title">
      <div class="comment-modal-header">
        <h3 id="comment-modal-title">Comments</h3>
        <button class="comment-modal-close" type="button" aria-label="Close comments" data-comment-close>×</button>
      </div>
      <div class="comment-modal-list" data-modal-comment-list></div>
      <form class="comment-modal-form" data-modal-comment-form>
        <div class="comment-modal-input-wrap">
          <input class="comment-modal-input" type="text" placeholder="Write a comment..." data-modal-comment-input />
          <button class="comment-modal-submit" type="submit" aria-label="Send comment">
            <span aria-hidden="true">➤</span>
          </button>
        </div>
      </form>
    </div>
  `;
  document.body.appendChild(modal);

  const modalList = modal.querySelector("[data-modal-comment-list]");
  const modalForm = modal.querySelector("[data-modal-comment-form]");
  const modalInput = modal.querySelector("[data-modal-comment-input]");
  const closeButtons = modal.querySelectorAll("[data-comment-close]");

  const closeModal = () => {
    modal.classList.remove("is-open");
    activePostCard = null;
  };

  const renderModalComments = () => {
    if (!activePostCard || !modalList) {
      return;
    }

    const postId = activePostCard.dataset.postId;
    const saved = interactionState[postId] || { liked: false, comments: [] };
    const comments = getCommentsForPost(postId, saved.comments);

    if (!comments.length) {
      modalList.innerHTML = `
        <div class="comment-modal-empty">
          <strong>No comments yet.</strong>
          <p>Start the conversation.</p>
        </div>
      `;
      return;
    }

    modalList.innerHTML = comments
      .map(
        (comment) => `
          <div class="comment-modal-item">
            <strong>${comment.author}</strong>
            <p>${comment.text}</p>
          </div>
        `
      )
      .join("");
  };

  closeButtons.forEach((button) => {
    button.addEventListener("click", closeModal);
  });

  modal.addEventListener("click", (event) => {
    if (event.target === modal) {
      closeModal();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && modal.classList.contains("is-open")) {
      closeModal();
    }
  });

  const renderPost = (card) => {
    const postId = card.dataset.postId;
    const baseLikes = Number(card.dataset.baseLikes || 0);
    const baseComments = Number(card.dataset.baseComments || 0);
    const saved = interactionState[postId] || { liked: false, comments: [] };
    const comments = getCommentsForPost(postId, saved.comments);
    const summary = card.querySelector(".post-count-summary");
    const likeButton = card.querySelector("[data-like-button]");
    const commentList = card.querySelector("[data-comment-list]");
    const likeCount = card.querySelector("[data-like-count]");
    const commentCount = card.querySelector("[data-comment-count]");

    const totalLikes = baseLikes + (saved.liked ? 1 : 0);
    const totalComments = baseComments + comments.length;

    if (summary) {
      summary.textContent = `${totalLikes} likes • ${totalComments} comments`;
    }

    if (likeCount) {
      likeCount.textContent = String(totalLikes);
    }

    if (commentCount) {
      commentCount.textContent = String(totalComments);
    }

    if (likeButton) {
      likeButton.classList.toggle("is-active", saved.liked);
      likeButton.setAttribute("aria-pressed", saved.liked ? "true" : "false");
      const glyph = likeButton.querySelector(".post-action-glyph");
      if (glyph) {
        glyph.textContent = saved.liked ? "♥" : "♡";
      }
    }

    if (commentList) {
      if (!comments.length) {
        commentList.innerHTML = "";
      } else {
        commentList.innerHTML = comments
          .map(
            (comment) => `
              <div class="post-comment-item">
                <strong>${comment.author}</strong>
                <p>${comment.text}</p>
              </div>
            `
          )
          .join("");
      }
    }
  };

  postCards.forEach((card) => {
    const postId = card.dataset.postId;
    const likeButton = card.querySelector("[data-like-button]");
    const commentToggle = card.querySelector("[data-comment-toggle]");
    const commentForm = card.querySelector("[data-comment-form]");

    if (likeButton) {
      likeButton.addEventListener("click", () => {
        const current = interactionState[postId] || { liked: false, comments: [] };
        interactionState = {
          ...interactionState,
          [postId]: {
            ...current,
            liked: !current.liked,
          },
        };
        writePostInteractions(interactionState);
        renderPost(card);
        if (activePostCard?.dataset.postId === postId) {
          renderModalComments();
        }
      });
    }

    if (commentToggle) {
      commentToggle.addEventListener("click", () => {
        activePostCard = card;
        renderModalComments();
        modal.classList.add("is-open");
        modalInput?.focus();
      });
    }

    if (commentForm) {
      commentForm.remove();
    }
  });
  postCards.forEach((card) => renderPost(card));

  if (modalForm && modalInput) {
    modalForm.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!activePostCard) {
        return;
      }

      const value = modalInput.value.trim();
      if (!value) {
        return;
      }

      const postId = activePostCard.dataset.postId;
      const current = interactionState[postId] || { liked: false, comments: [] };
      const author = getCurrentCommentAuthor();
      interactionState = {
        ...interactionState,
        [postId]: {
          ...current,
          comments: [...normalizeSavedComments(current.comments), { author: author.label, text: value }],
        },
      };
      writePostInteractions(interactionState);
      modalInput.value = "";
      renderPost(activePostCard);
      renderModalComments();
    });
  }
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
  setupResourcesPage();
  setupMemberPage();
  setupMentorProfilePage();
  setupPostInteractions();
}

startApp();
