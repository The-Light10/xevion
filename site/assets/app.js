(() => {
  "use strict";

  const root = document.documentElement;

  /* ---- Color scheme ---- */
  const themeButton = document.querySelector(".theme-toggle");
  function setTheme(theme) {
    root.dataset.theme = theme;
    try {
      localStorage.setItem("xevion-theme", theme);
    } catch (error) {
      /* storage may be unavailable in private contexts */
    }
    if (themeButton) {
      themeButton.setAttribute("aria-label", theme === "dark" ? "Switch to light mode" : "Switch to dark mode");
    }
  }
  if (themeButton) {
    setTheme(root.dataset.theme || "dark");
    themeButton.addEventListener("click", () => {
      setTheme(root.dataset.theme === "dark" ? "light" : "dark");
    });
  }

  /* ---- Mobile navigation ---- */
  const header = document.querySelector(".site-header");
  const navToggle = document.querySelector(".nav-toggle");
  function closeMenu() {
    header?.classList.remove("is-open");
    navToggle?.setAttribute("aria-expanded", "false");
    navToggle?.setAttribute("aria-label", "Open menu");
  }
  if (header && navToggle) {
    navToggle.addEventListener("click", () => {
      const open = header.classList.toggle("is-open");
      navToggle.setAttribute("aria-expanded", String(open));
      navToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    });
    document.querySelectorAll(".primary-nav a").forEach((link) => {
      link.addEventListener("click", closeMenu);
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") closeMenu();
    });
  }

  /* ---- Accessible tabs ---- */
  document.querySelectorAll("[data-tabs]").forEach((group) => {
    const tabs = [...group.querySelectorAll('[role="tab"]')].filter((tab) => tab.closest("[data-tabs]") === group);
    function activate(tab) {
      tabs.forEach((item) => {
        const selected = item === tab;
        item.setAttribute("aria-selected", String(selected));
        item.tabIndex = selected ? 0 : -1;
        const panel = document.getElementById(item.getAttribute("aria-controls"));
        if (panel) panel.hidden = !selected;
      });
      tab.focus();
    }
    tabs.forEach((tab) => {
      tab.addEventListener("click", () => activate(tab));
      tab.addEventListener("keydown", (event) => {
        const index = tabs.indexOf(tab);
        let next = null;
        if (event.key === "ArrowRight") next = tabs[(index + 1) % tabs.length];
        else if (event.key === "ArrowLeft") next = tabs[(index - 1 + tabs.length) % tabs.length];
        else if (event.key === "Home") next = tabs[0];
        else if (event.key === "End") next = tabs[tabs.length - 1];
        if (next) {
          event.preventDefault();
          activate(next);
        }
      });
    });
  });

  /* ---- Copy buttons ---- */
  async function writeToClipboard(text) {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return;
    }
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    let copied = false;
    try {
      copied = document.execCommand("copy");
    } finally {
      area.remove();
    }
    if (!copied) throw new Error("Clipboard unavailable");
  }

  document.querySelectorAll("[data-copy]").forEach((button) => {
    let timer;
    button.addEventListener("click", async () => {
      const feedback = button.parentElement?.querySelector(".cmd__feedback");
      const show = (message, ok) => {
        if (!feedback) return;
        feedback.textContent = message;
        feedback.style.color = ok ? "var(--success)" : "var(--danger)";
        feedback.classList.add("is-visible");
        clearTimeout(timer);
        timer = setTimeout(() => {
          feedback.classList.remove("is-visible");
          feedback.textContent = "";
        }, 2000);
      };
      try {
        await writeToClipboard(button.dataset.copy || "");
        show("Copied!", true);
      } catch (error) {
        show("Copy failed — select manually", false);
      }
    });
  });

  /* ---- Terminal demo ---- */
  const terminal = document.getElementById("demo-terminal");
  const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (terminal && !reducedMotion) {
    const lines = [...terminal.querySelectorAll("[data-terminal-line]")];
    const entries = lines.map((line) => ({
      element: line.querySelector(".t-content"),
      text: line.querySelector(".t-content")?.textContent || "",
      command: line.classList.contains("t-line--command"),
    }));
    entries.forEach((entry) => {
      if (entry.element) entry.element.textContent = "";
    });
    let index = 0;
    function typeNext() {
      if (index >= entries.length) return;
      const entry = entries[index];
      if (!entry.element) {
        index += 1;
        typeNext();
        return;
      }
      let position = 0;
      const speed = entry.command ? 24 : 10;
      const timer = setInterval(() => {
        position += 1;
        entry.element.textContent = entry.text.slice(0, position);
        if (position >= entry.text.length) {
          clearInterval(timer);
          index += 1;
          setTimeout(typeNext, entry.command ? 380 : 200);
        }
      }, speed);
    }
    if ("IntersectionObserver" in window) {
      const observer = new IntersectionObserver(
        (observed) => {
          if (observed.some((item) => item.isIntersecting)) {
            observer.disconnect();
            setTimeout(typeNext, 300);
          }
        },
        { threshold: 0.25 },
      );
      observer.observe(terminal);
    } else {
      setTimeout(typeNext, 300);
    }
  }
})();
