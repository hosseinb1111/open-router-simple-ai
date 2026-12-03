/* =========================================================
   Free AI — landing page
   Theme toggle, text direction toggle, accordion.
   This page does not talk to Supabase.
========================================================= */

(() => {
  "use strict";

  const THEME_KEY = "free-ai-theme";
  const DIR_KEY = "free-ai-dir";

  const root = document.documentElement;
  const themeBtn = document.getElementById("themeBtn");
  const dirBtn = document.getElementById("dirBtn");
  const dirLabel = document.getElementById("dirLabel");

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
     THEME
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

  themeBtn.addEventListener("click", () => {
    setTheme(root.dataset.theme === "light" ? "dark" : "light");
  });

  /* =====================================================
     TEXT DIRECTION
  ===================================================== */

  function setDirection(dir) {
    root.dir = dir;
    save(DIR_KEY, dir);
    dirLabel.textContent = dir === "rtl" ? "RTL" : "LTR";
  }

  dirBtn.addEventListener("click", () => {
    setDirection(root.dir === "rtl" ? "ltr" : "rtl");
  });

  dirLabel.textContent = root.dir === "rtl" ? "RTL" : "LTR";

  /* =====================================================
     ACCORDION
  ===================================================== */

  document.querySelectorAll(".acard").forEach((item) => {
    const button = item.querySelector(".ah");
    const panel = item.querySelector(".acc");

    if (!button || !panel) {
      return;
    }

    button.addEventListener("click", () => {
      const open = !item.classList.contains("open");

      item.classList.toggle("open", open);
      button.setAttribute("aria-expanded", String(open));

      /* Closed panels must not be reachable by keyboard. */
      panel.inert = !open;
    });
  });
})();
