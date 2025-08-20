// Vitalé — Realtime (Firebase) script.js

// ---------- YEAR ----------
const yearEl = document.getElementById("year");
yearEl && (yearEl.textContent = new Date().getFullYear());

// ---------- NAV ----------
const navToggle = document.querySelector(".nav-toggle");
const nav = document.querySelector(".nav");
if (navToggle && nav) {
  navToggle.addEventListener("click", () => nav.classList.toggle("show"));
  document.addEventListener("click", (e) => {
    if (!nav.contains(e.target) && e.target !== navToggle) nav.classList.remove("show");
  });
}

// ---------- FIREBASE INIT ----------
// Initialize Firebase
// Replace the config object below with your Firebase project credentials
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_AUTH_DOMAIN",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_STORAGE_BUCKET",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID"
};

// Initialize Firebase app
if (typeof firebase !== 'undefined' && !firebase.apps.length) {
  firebase.initializeApp(firebaseConfig);
}

const auth = firebase.auth();
const db = firebase.firestore();

// ---------- AUTH MODAL ----------
const authModal = document.getElementById("authModal");
const loginBtn = document.getElementById("loginBtn");
const logoutBtn = document.getElementById("logoutBtn");
const userBadge = document.getElementById("userBadge");
const authEmailForm = document.getElementById("authEmailForm");
const toggleAuthModeBtn = document.getElementById("toggleAuthMode");
const googleBtn = document.getElementById("googleBtn");
const authMsg = document.getElementById("authMsg");
let authMode = "signin";

function toggleModal(id, show) {
  const m = document.getElementById(id);
  m && m.classList[show ? "add" : "remove"]("show");
}
document.querySelectorAll(".modal-close").forEach(btn => {
  btn.addEventListener("click", () => toggleModal(btn.dataset.close, false));
});
loginBtn && loginBtn.addEventListener("click", () => toggleModal("authModal", true));
logoutBtn && logoutBtn.addEventListener("click", () => auth.signOut());

toggleAuthModeBtn && toggleAuthModeBtn.addEventListener("click", () => {
  authMode = authMode === "signin" ? "signup" : "signin";
  toggleAuthModeBtn.textContent = authMode === "signin" ? "Use Sign-up" : "Use Sign-in";
});

authEmailForm && authEmailForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  authMsg.textContent = "";
  const data = Object.fromEntries(new FormData(authEmailForm).entries());
  try {
    await (authMode === "signin"
      ? auth.signInWithEmailAndPassword(data.email, data.password)
      : auth.createUserWithEmailAndPassword(data.email, data.password));
    toggleModal("authModal", false);
    authEmailForm.reset();
  } catch (err) {
    authMsg.textContent = "⚠ " + err.message;
  }
});

googleBtn && googleBtn.addEventListener("click", async () => {
  try {
    const provider = new firebase.auth.GoogleAuthProvider();
    await auth.signInWithPopup(provider);
    toggleModal("authModal", false);
  } catch (err) {
    authMsg.textContent = "⚠ " + err.message;
  }
});

auth.onAuthStateChanged(async user => {
  if (user) {
    userBadge && (userBadge.textContent = user.email || "Signed in");
    userBadge && userBadge.classList.remove("hidden");
    loginBtn && loginBtn.classList.add("hidden");
    logoutBtn && logoutBtn.classList.remove("hidden");
    // Replace login button with Home link
    if (loginBtn) {
      let homeBtn = document.getElementById("homeBtn");
      if (!homeBtn) {
        homeBtn = document.createElement("a");
        homeBtn.id = "homeBtn";
        homeBtn.className = "btn btn-ghost small";
        homeBtn.href = "index.html";
        homeBtn.textContent = "Home";
        loginBtn.parentNode.insertBefore(homeBtn, loginBtn);
      }
      homeBtn.classList.remove("hidden");
    }
    // Save user data to Firestore
    const userRef = db.collection("users").doc(user.uid);
    const userData = {
      email: user.email,
      displayName: user.displayName || "",
      lastLogin: firebase.firestore.FieldValue.serverTimestamp(),
    };
    // Only set signupDate if not already present
    userRef.get().then(doc => {
      if (!doc.exists) {
        userRef.set({
          ...userData,
          signupDate: firebase.firestore.FieldValue.serverTimestamp(),
        });
      } else {
        userRef.update(userData);
      }
    });
    bindPlannerRealtime(user);
    bindFeedRealtime();
    // Redirect to home after login
    if (window.location.pathname.endsWith('login.html') || window.location.pathname.endsWith('signup.html')) {
      window.location.href = 'index.html';
    }
  } else {
    userBadge && userBadge.classList.add("hidden");
    loginBtn && loginBtn.classList.remove("hidden");
    logoutBtn && logoutBtn.classList.add("hidden");
    // Hide Home button if present
    const homeBtn = document.getElementById("homeBtn");
    if (homeBtn) homeBtn.classList.add("hidden");
    unbindPlannerRealtime();
    bindFeedRealtime();
  }
});

// ---------- AUTH BUTTONS LOGIC ----------
// Use existing declarations for loginBtn, logoutBtn, userBadge
if (loginBtn) {
  loginBtn.addEventListener("click", () => {
    window.location.href = "login.html";
  });
}
if (logoutBtn) {
  logoutBtn.addEventListener("click", () => {
    if (typeof firebase !== "undefined" && firebase.auth) {
      firebase.auth().signOut().then(() => {
        window.location.href = "logout.html";
      });
    } else {
      window.location.href = "logout.html";
    }
  });
}

// ---------- WORKOUTS DATA / RENDER ----------
const programs = [
  {
    id: "beginner",
    title: "Beginner Full-Body (4 Weeks)",
    level: "beginner",
    focus: ["strength", "mobility"],
    summary: "3 days/week • 45–60 min • Low impact",
    sessions: [
      { name: "Day A", blocks: [
        { ex: "Goblet Squat", sets: 3, reps: "8–10", tempo: "3011", rest: "90s", cues: ["Chest up", "Knees track toes"] },
        { ex: "Incline Push-up", sets: 3, reps: "10–12", tempo: "2010", rest: "90s", cues: ["Hands shoulder-width", "Body straight"] },
        { ex: "Bent-over Dumbbell Row", sets: 3, reps: "8–10", tempo: "2010", rest: "90s", cues: ["Hinge at hips", "Pull to lower ribs"] },
        { ex: "Plank", sets: 3, time: "30s", rest: "60s", cues: ["Body straight", "Engage core"] },
      ] },
      { name: "Day B", blocks: [
        { ex: "Dumbbell Deadlift", sets: 3, reps: "8–10", tempo: "3011", rest: "90s", cues: ["Hinge at hips", "Keep back straight"] },
        { ex: "Push-up (knee or full)", sets: 3, reps: "8–10", tempo: "2010", rest: "90s", cues: ["Hands shoulder-width", "Body straight"] },
        { ex: "Dumbbell Shoulder Press", sets: 3, reps: "8–10", tempo: "2010", rest: "90s", cues: ["Elbows in front", "Press overhead"] },
        { ex: "Side Plank", sets: 3, time: "20s each side", rest: "60s", cues: ["Body straight", "Engage core"] },
      ] },
      { name: "Day C", blocks: [
        { ex: "Dumbbell Lunges", sets: 3, reps: "8–10 each leg", tempo: "3011", rest: "90s", cues: ["Knee behind toes", "Chest up"] },
        { ex: "Incline Dumbbell Bench Press", sets: 3, reps: "8–10", tempo: "2010", rest: "90s", cues: ["Hands shoulder-width", "Press up"] },
        { ex: "Dumbbell Row (single-arm)", sets: 3, reps: "8–10 each arm", tempo: "2010", rest: "90s", cues: ["Hinge at hips", "Pull to lower ribs"] },
        { ex: "Russian Twists", sets: 3, reps: "10–12 each side", rest: "60s", cues: ["Engage core", "Control rotation"] },
      ] },
    ],
  },
];

function renderPrograms() {
  const container = document.querySelector(".programs");
  if (!container) return;
  container.innerHTML = programs.map(program => `
    <div class="program-card">
      <h3>${program.title}</h3>
      <p><strong>Level:</strong> ${program.level}</p>
      <p><strong>Focus:</strong> ${program.focus.join(", ")}</p>
      <p>${program.summary}</p>
      <button class="view-sessions" data-id="${program.id}">View Sessions</button>
    </div>
  `).join("");
  container.addEventListener("click", e => {
    if (e.target.classList.contains("view-sessions")) {
      const programId = e.target.dataset.id;
      const programData = programs.find(p => p.id === programId);
      programData && renderSessions(programData);
    }
  });
}

// Render sessions for a program
function renderSessions(program) {
  const container = document.querySelector(".sessions");
  if (!container) return;

  container.innerHTML = `<h2>${program.title} Sessions</h2>`;
  program.sessions.forEach((session, index) => {
    const sessionDiv = document.createElement("div");
    sessionDiv.className = "session";
    sessionDiv.innerHTML = `
      <h3>Session ${index + 1}: ${session.name}</h3>
      ${session.blocks.map(block => `
        <div class="block">
          <h4>${block.ex}</h4>
          <p><strong>Sets:</strong> ${block.sets || "N/A"}</p>
          <p><strong>Reps:</strong> ${block.reps || "N/A"}</p>
          <p><strong>Tempo:</strong> ${block.tempo || "N/A"}</p>
          <p><strong>Rest:</strong> ${block.rest || "N/A"}</p>
          <p><strong>Cues:</strong> ${block.cues ? block.cues.join(", ") : "None"}</p>
        </div>
      `).join("")}
    `;
    container.appendChild(sessionDiv);
  });
}

renderPrograms();
// ---------- PLANNER REALTIME ----------
let plannerUnsubscribe = null;
function bindPlannerRealtime(user) {
  if (plannerUnsubscribe) plannerUnsubscribe();
  const plannerRef = db.collection("planners").doc(user.uid);
  plannerUnsubscribe = plannerRef.onSnapshot(doc => {
    if (doc.exists) {
      const data = doc.data();
      // Render planner data here
      console.log("Planner data:", data);
    } else {
      console.log("No planner data found for user");
    }
  });
}

function unbindPlannerRealtime() {
  if (plannerUnsubscribe) {
    plannerUnsubscribe();
    plannerUnsubscribe = null;
  }
}

// ---------- FEED REALTIME ----------
let feedUnsubscribe = null; 
function bindFeedRealtime() {
  if (feedUnsubscribe) feedUnsubscribe();
  const feedRef = db.collection("feed").orderBy("timestamp", "desc").limit(10);
  feedUnsubscribe = feedRef.onSnapshot(snapshot => {
    const feedContainer = document.querySelector(".feed");
    if (!feedContainer) return;
    feedContainer.innerHTML = "";
    snapshot.forEach(doc => {
      const data = doc.data();
      const postDiv = document.createElement("div");
      postDiv.className = "feed-post";
      postDiv.innerHTML = `
        <h4>${data.user}</h4>
        <p>${data.content}</p>
        <small>${new Date(data.timestamp.toDate()).toLocaleString()}</small>
      `;
      feedContainer.appendChild(postDiv);
    });
  });
}

function unbindFeedRealtime() {
  if (feedUnsubscribe) {
    feedUnsubscribe();
    feedUnsubscribe = null;
  }
}

// Initial binding
auth.onAuthStateChanged(user => {
  if (user) {
    bindPlannerRealtime(user);
    bindFeedRealtime();
  } else {
    unbindPlannerRealtime();
    unbindFeedRealtime();
  }
}
);

// ---------- INITIALIZE ----------
document.addEventListener("DOMContentLoaded", () => {
  renderPrograms();
  const yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();
  const homeBtn = document.getElementById("homeBtn");
  if (homeBtn) {
    homeBtn.addEventListener("click", function(e) {
      e.preventDefault();
      if (typeof firebase !== "undefined" && firebase.auth && firebase.auth().currentUser) {
        window.location.href = "dashboard.html";
      } else {
        window.location.href = "index.html";
      }
    });
  }
});
// ---------- STICKY NAVBAR ----------
window.addEventListener("scroll", () => {
  const nav = document.querySelector(".nav");
  if (!nav) return;
  if (window.scrollY > 50) {
    nav.classList.add("sticky");
  } else {
    nav.classList.remove("sticky");
  }
});
// ---------- BACK TO TOP BUTTON ----------
const backToTopBtn = document.getElementById("backToTop");
if (backToTopBtn) {
  backToTopBtn.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
  window.addEventListener("scroll", () => {
    if (window.scrollY > 300) {
      backToTopBtn.classList.add("visible");
    } else {
      backToTopBtn.classList.remove("visible");
    }
  });
}

// ---------- CONTACT FORM ----------
const contactForm = document.getElementById("contactForm");
if (contactForm) {
  contactForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const formData = new FormData(contactForm);
    const data = Object.fromEntries(formData.entries());
    try {
      await db.collection("contacts").add({
        ...data,
        timestamp: firebase.firestore.FieldValue.serverTimestamp(),
      });
      contactForm.reset();
      alert("Message sent successfully!");
    } catch (err) {
      console.error("Error sending message:", err);
      alert("Failed to send message. Please try again later.");
    }
  });
}

// ---------- FOOTER YEAR ----------
const footerYearEl = document.getElementById("footerYear");
if (footerYearEl) {
  footerYearEl.textContent = new Date().getFullYear();
}
// ---------- GOOGLE ANALYTICS ----------
(function(i,s,o,g,r,a,m){i["GoogleAnalyticsObject"]=r;i[r]= i[r] || function() {
    (i[r].q=i[r].q||[]).push(arguments)}
    ,i[r].l=1*new Date();a=s.createElement(o),
    m=s.getElementsByTagName(o)[0];a.async=1;a.src=g;m.parentNode.insertBefore(a,m)
})(window,document,"script","https://www.google-analytics.com/analytics.js","ga");
ga("create", "YOUR_TRACKING_ID", "auto");
ga("send", "pageview");
// ---------- FIREBASE ANALYTICS ----------
if (typeof firebase !== "undefined" && firebase.analytics) {
  firebase.analytics();
}
// ---------- SERVICE WORKER ----------
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/service-worker.js")
      .then(registration => {
        console.log("Service Worker registered with scope:", registration.scope);
      })
      .catch(error => {
        console.error("Service Worker registration failed:", error);
      });
  });
}

// ---------- DARK MODE TOGGLE ----------
const darkModeToggle = document.getElementById("darkModeToggle");
if (darkModeToggle) {
  darkModeToggle.addEventListener("click", () => {
    document.body.classList.toggle("dark-mode");
    const isDark = document.body.classList.contains("dark-mode");
    localStorage.setItem("darkMode", isDark);
    darkModeToggle.textContent = isDark ? "Light Mode" : "Dark Mode";
  });
  // Load saved dark mode preference
  const isDark = localStorage.getItem("darkMode") === "true";
  if (isDark) {
    document.body.classList.add("dark-mode");
    darkModeToggle.textContent = "Light Mode";
  } else {
    darkModeToggle.textContent = "Dark Mode";
  }
}
// ---------- LAZY LOAD IMAGES ----------
const lazyLoadImages = document.querySelectorAll("img.lazy");
if ("IntersectionObserver" in window) {
  const lazyImageObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const img = entry.target;
        img.src = img.dataset.src;
        img.classList.remove("lazy");
        lazyImageObserver.unobserve(img);
      }
    });
  });

  lazyLoadImages.forEach(img => {
    lazyImageObserver.observe(img);
  });
}
// ---------- TOOLTIP FUNCTIONALITY ----------
const tooltips = document.querySelectorAll("[data-tooltip]");
tooltips.forEach(el => {
  el.addEventListener("mouseenter", () => {
    const tooltipText = el.getAttribute("data-tooltip");
    const tooltip = document.createElement("div");
    tooltip.className = "tooltip";
    tooltip.textContent = tooltipText;
    document.body.appendChild(tooltip);
    
    const rect = el.getBoundingClientRect();
    tooltip.style.left = `${rect.left + window.scrollX}px`;
    tooltip.style.top = `${rect.bottom + window.scrollY}px`;
    
    el._tooltip = tooltip; // Store reference for removal
  });

  el.addEventListener("mouseleave", () => {
    if (el._tooltip) {
      document.body.removeChild(el._tooltip);
      delete el._tooltip; // Clean up reference
    }
  });
});
// ---------- COPY TO CLIPBOARD ----------
const copyButtons = document.querySelectorAll("[data-copy]");
copyButtons.forEach(btn => {
  btn.addEventListener("click", () => {
    const textToCopy = btn.getAttribute("data-copy");
    navigator.clipboard.writeText(textToCopy).then(() => {
      btn.textContent = "Copied!";
      setTimeout(() => {
        btn.textContent = "Copy";
      }, 2000);
    }).catch(err => {
      console.error("Failed to copy text:", err);
    });
  });
});
// ---------- SCROLL TO TOP BUTTON ----------
const scrollToTopBtn = document.getElementById("scrollToTop");
if (scrollToTopBtn) {
  scrollToTopBtn.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  window.addEventListener("scroll", () => {
    if (window.scrollY > 300) {
      scrollToTopBtn.classList.add("visible");
    } else {
      scrollToTopBtn.classList.remove("visible");
    }
  });
}
// ---------- FORM VALIDATION ----------
const forms = document.querySelectorAll("form");
forms.forEach(form => {
  form.addEventListener("submit", (e) => {
    let valid = true;
    form.querySelectorAll("input, textarea").forEach(input => {
      if (input.required && !input.value.trim()) {
        input.classList.add("error");
        valid = false;
      } else {
        input.classList.remove("error");
      }
    });
    if (!valid) {
      e.preventDefault();
      alert("Please fill in all required fields.");
    }
  });
});
// ---------- HAMBURGER MENU ----------
const hamburger = document.querySelector(".hamburger");
const mobileMenu = document.querySelector(".mobile-menu");
if (hamburger && mobileMenu) {
  hamburger.addEventListener("click", () => {
    mobileMenu.classList.toggle("open");
    hamburger.classList.toggle("active");
  });
  document.addEventListener("click", (e) => {
    if (!mobileMenu.contains(e.target) && !hamburger.contains(e.target)) {
      mobileMenu.classList.remove("open");
      hamburger.classList.remove("active");
    }
  });
}
// ---------- RESPONSIVE VIDEOS ----------
const videos = document.querySelectorAll("iframe, video");
videos.forEach(video => {
  video.classList.add("responsive-video");
  video.style.maxWidth = "100%";
  video.style.height = "auto";
});
// ---------- ACCORDION FUNCTIONALITY ----------
const accordions = document.querySelectorAll(".accordion");
accordions.forEach(accordion => {
  const header = accordion.querySelector(".accordion-header");
  const content = accordion.querySelector(".accordion-content");
  
  header.addEventListener("click", () => {
    const isOpen = content.classList.contains("open");
    content.classList.toggle("open", !isOpen);
    header.setAttribute("aria-expanded", !isOpen);
    content.style.maxHeight = isOpen ? "0" : `${content.scrollHeight}px`;
  });
});
// ---------- TOGGLE DARK MODE ----------
// (Removed duplicate block, see previous dark mode toggle implementation above)

// ---------- WEEKLY PLANNER ----------
const weeklyPlannerData = {
  Monday: "cardio + light ab workout",
  Tuesday: "upper body strength training",
  Wednesday: "rest day or light yoga",
  Thursday: "lower body strength training",
  Friday: "full body circuit workout",
  Saturday: "active recovery (walking, cycling)",
  Sunday: "rest day or light stretching",
};

function getTodayWorkout() {
  const today = new Date().toLocaleDateString("en-US", { weekday: "long" });
  return weeklyPlannerData[today] || "No workout scheduled for today.";
}

console.log("Today's workout:", getTodayWorkout());

const weeklyPlannerEl = document.getElementById("weeklyPlanner");
if (weeklyPlannerEl) {
  weeklyPlannerEl.innerHTML = Object.entries(weeklyPlannerData).map(([day, workout]) => `
    <div class="planner-day">
      <h3>${day}</h3>
      <ul><li>${workout}</li></ul>
    </div>
  `).join("");
}

// ---------- PROGRAM & EXERCISE LIBRARY FILTERING ----------
document.addEventListener("DOMContentLoaded", () => {
  // Program filtering
  const chips = document.querySelectorAll(".chip-row .chip");
  const programCards = document.querySelectorAll("#programCards .program-card");
  chips.forEach(chip => {
    chip.addEventListener("click", () => {
      chips.forEach(c => c.classList.remove("active"));
      chip.classList.add("active");
      const filter = chip.dataset.filter;
      programCards.forEach(card => {
        if (filter === "all") {
          card.style.display = "";
        } else {
          const heading = card.querySelector("h3").textContent.toLowerCase();
          if (heading.includes(filter)) {
            card.style.display = "";
          } else {
            card.style.display = "none";
          }
        }
      });
    });
  });

  // Exercise library search
  const searchInput = document.getElementById("searchWorkouts");
  const exerciseCards = document.querySelectorAll("#exerciseCards .exercise-card");
  if (searchInput && exerciseCards.length) {
    searchInput.addEventListener("input", () => {
      const query = searchInput.value.trim().toLowerCase();
      exerciseCards.forEach(card => {
        const name = card.querySelector("h3").textContent.toLowerCase();
        if (!query || name.includes(query)) {
          card.style.display = "";
        } else {
          card.style.display = "none";
        }
      });
    });
  }
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/service-worker.js")
      .then(registration => {
        console.log("Service Worker registered with scope:", registration.scope);
      })
      .catch(error => {
        console.error("Service Worker registration failed:", error);
      });
  });
}