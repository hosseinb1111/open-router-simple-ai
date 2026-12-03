/* =========================================================
   Free AI — sign-in page
   Google sign-in through Supabase Auth.
========================================================= */

(() => {
  "use strict";

  /* =====================================================
     CONFIGURATION
  ===================================================== */

  /*
   * Set by config.js, which the GitHub Pages workflow generates from
   * repository secrets. The publishable key is meant for browsers, and
   * Row Level Security protects the data. Never add the service_role key.
   */
  const APP_CONFIG = window.APP_CONFIG || {};
  const SUPABASE_URL = APP_CONFIG.SUPABASE_URL || "";
  const SUPABASE_PUBLISHABLE_KEY = APP_CONFIG.SUPABASE_PUBLISHABLE_KEY || "";

  /* Resolved against this page, so it works on GitHub Pages and locally. */
  const CHAT_URL = new URL("../chat.html", window.location.href).href;

  const THEME_KEY = "free-ai-theme";
  const DIR_KEY = "free-ai-dir";

  /* =====================================================
     DOM
  ===================================================== */

  const root = document.documentElement;
  const themeBtn = document.getElementById("themeBtn");
  const dirBtn = document.getElementById("dirBtn");
  const dirLabel = document.getElementById("dirLabel");
  const googleButton = document.getElementById("googleButton");
  const googleButtonText = document.getElementById("googleButtonText");
  const messageEl = document.getElementById("message");
  const overlay = document.getElementById("notice-overlay");
  const noticeTitle = document.getElementById("notice-title");
  const noticeText = document.getElementById("notice-text");
  const noticeRetry = document.getElementById("noticeRetry");
  const noticeDismiss = document.getElementById("noticeDismiss");

  /* =====================================================
     STATE
  ===================================================== */

  let supabaseClient = null;
  let navigating = false;
  let lastFocused = null;
  let themeTimer = null;

  /* =====================================================
     STORAGE (localStorage can throw in some private modes)
  ===================================================== */

  function save(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch (error) {
      /* Ignore: the choice simply will not persist. */
    }
  }

  /* =====================================================
     THEME AND TEXT DIRECTION
  ===================================================== */

  function setTheme(theme) {
    /* Animate colour changes only during the switch. */
    root.classList.add("tz");
    root.dataset.theme = theme;
    save(THEME_KEY, theme);

    clearTimeout(themeTimer);
    themeTimer = setTimeout(() => {
      root.classList.remove("tz");
    }, 450);
  }

  function setDirection(dir) {
    root.dir = dir;
    save(DIR_KEY, dir);
    dirLabel.textContent = dir === "rtl" ? "RTL" : "LTR";
  }

  themeBtn.addEventListener("click", () => {
    setTheme(root.dataset.theme === "light" ? "dark" : "light");
  });

  dirBtn.addEventListener("click", () => {
    setDirection(root.dir === "rtl" ? "ltr" : "rtl");
  });

  dirLabel.textContent = root.dir === "rtl" ? "RTL" : "LTR";

  /* =====================================================
     MESSAGES AND LOADING STATE
  ===================================================== */

  function showMessage(text, type = "error") {
    messageEl.textContent = text;
    messageEl.className = type === "info" ? "msg info" : "msg";
  }

  function setLoading(loading) {
    googleButton.disabled = loading;
    googleButtonText.textContent = loading
      ? "Connecting…"
      : "Continue with Google";
  }

  /* =====================================================
     NOTICE OVERLAY
  ===================================================== */

  function showNotice(title, text) {
    lastFocused = document.activeElement;

    noticeTitle.textContent = title;
    noticeText.textContent = text;

    overlay.classList.remove("hidden");
    overlay.inert = false;
    overlay.setAttribute("aria-hidden", "false");

    noticeRetry.focus();
  }

  function hideNotice() {
    overlay.classList.add("hidden");
    overlay.inert = true;
    overlay.setAttribute("aria-hidden", "true");

    if (lastFocused && typeof lastFocused.focus === "function") {
      lastFocused.focus();
    }
  }

  noticeDismiss.addEventListener("click", hideNotice);

  noticeRetry.addEventListener("click", () => {
    /* Without a client, the library never loaded: reload the page. */
    if (!supabaseClient) {
      window.location.reload();
      return;
    }

    hideNotice();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !overlay.classList.contains("hidden")) {
      hideNotice();
    }
  });

  /* =====================================================
     NAVIGATION
  ===================================================== */

  function goToChat() {
    if (navigating) {
      return;
    }

    navigating = true;
    window.location.replace(CHAT_URL);
  }

  /* =====================================================
     SESSION CHECK
  ===================================================== */

  async function checkExistingSession() {
    try {
      /* Supabase restores the persisted session here. */
      const { data, error } = await supabaseClient.auth.getSession();

      if (error) {
        console.error("Session check failed:", error);
        return;
      }

      if (data?.session) {
        goToChat();
      }
    } catch (error) {
      console.error("Unexpected session error:", error);
    }
  }

  /* =====================================================
     GOOGLE SIGN-IN
  ===================================================== */

  async function signInWithGoogle() {
    if (!supabaseClient || googleButton.disabled) {
      return;
    }

    if (!navigator.onLine) {
      showNotice(
        "You're offline",
        "Connect to the internet, then try signing in again."
      );
      return;
    }

    showMessage("Redirecting to Google…", "info");
    setLoading(true);

    try {
      const { data, error } = await supabaseClient.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: CHAT_URL,
          queryParams: {
            access_type: "offline",
            prompt: "select_account"
          }
        }
      });

      if (error) {
        throw error;
      }

      /* With OAuth, Supabase returns the Google URL to open. */
      if (data?.url) {
        window.location.assign(data.url);
      }
    } catch (error) {
      console.error("Google sign-in failed:", error);

      showMessage(
        error?.message || "Could not start Google sign-in."
      );

      setLoading(false);
    }
  }

  /* =====================================================
     START
  ===================================================== */

  function start() {
    if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY) {
      googleButton.disabled = true;

      showNotice(
        "Sign-in is not configured",
        "config.js is missing the Supabase URL or key."
      );

      return;
    }

    if (
      !window.supabase ||
      typeof window.supabase.createClient !== "function"
    ) {
      googleButton.disabled = true;

      showNotice(
        "Sign-in is unavailable",
        "The sign-in library did not load."
      );

      return;
    }

    supabaseClient = window.supabase.createClient(
      SUPABASE_URL,
      SUPABASE_PUBLISHABLE_KEY,
      {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true
        }
      }
    );

    /* Only redirect when there is definitely a valid session. */
    supabaseClient.auth.onAuthStateChange((event, session) => {
      if (
        session &&
        (event === "SIGNED_IN" || event === "INITIAL_SESSION")
      ) {
        goToChat();
      }
    });

    googleButton.addEventListener("click", signInWithGoogle);

    /* Clear a stuck "Connecting…" state when returning from the back-forward cache. */
    window.addEventListener("pageshow", (event) => {
      if (event.persisted) {
        setLoading(false);
      }
    });

    checkExistingSession();
  }

  start();
})();
