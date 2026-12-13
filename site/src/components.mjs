import { site, nav } from "./data.mjs";
import { logoSvg } from "./logo.mjs";

export function esc(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function inline(text) {
  return esc(text).replace(/`([^`]+)`/g, "<code>$1</code>");
}

const ICONS = {
  terminal: '<path d="m5 7 5 5-5 5M13 17h6"/>',
  cpu: '<rect x="7" y="7" width="10" height="10" rx="2"/><path d="M10 3v4m4-4v4m-4 10v4m4-4v4M3 10h4m-4 4h4m10-4h4m-4 4h4"/>',
  cloud: '<path d="M7 18h10a4 4 0 0 0 .4-8A6 6 0 0 0 6 11a3.5 3.5 0 0 0 1 7Z"/>',
  tool: '<path d="M14 6a4 4 0 0 0-5 5l-5 5 4 4 5-5a4 4 0 0 0 5-5l-3 3-3-3 2-4Z"/>',
  shield: '<path d="M12 3l8 3v6c0 5-3.4 8.2-8 9-4.6-.8-8-4-8-9V6l8-3Z"/><path d="m9 12 2 2 4-4"/>',
  history: '<path d="M4 12a8 8 0 1 0 2.3-5.7L4 8.6"/><path d="M4 4v5h5m3-1v4l3 2"/>',
  lock: '<rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  blocks: '<rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="3" width="8" height="8" rx="1.5"/><rect x="3" y="13" width="8" height="8" rx="1.5"/><rect x="13" y="13" width="8" height="8" rx="1.5"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M15 9V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h3"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4"/>',
  moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  linux: '<rect x="4" y="4" width="16" height="12" rx="2"/><path d="m8 10 2 2-2 2m5 0h4M9 20h6"/>',
  windows: '<rect x="4" y="5" width="7" height="7"/><rect x="13" y="5" width="7" height="7"/><rect x="4" y="14" width="7" height="7"/><rect x="13" y="14" width="7" height="7"/>',
  apple: '<path d="M16 12.5c0-2.2 1.8-3.2 1.9-3.3a4.4 4.4 0 0 0-3.5-1.9c-1.5-.1-2.9.9-3.6.9s-1.9-.9-3.1-.8a4.6 4.6 0 0 0-3.9 2.4c-1.7 2.9-.4 7.2 1.2 9.5.8 1.1 1.7 2.4 2.9 2.3 1.2 0 1.6-.7 3.1-.7s1.9.7 3.1.7c1.3 0 2.1-1.1 2.9-2.3a9.6 9.6 0 0 0 1.3-2.7 4.2 4.2 0 0 1-2.3-3.8ZM14 5.6A4.2 4.2 0 0 0 15 2.7a4.3 4.3 0 0 0-2.8 1.5 4 4 0 0 0-1 2.8 3.5 3.5 0 0 0 2.8-1.4Z"/>',
  arrow: '<path d="M5 12h14m-6-6 6 6-6 6"/>',
  github: '<path d="M9 19c-4 1.3-4-2.2-5.5-2.7m11 5v-3.4a3 3 0 0 0-.8-2.3c2.8-.3 5.7-1.4 5.7-6.1a4.8 4.8 0 0 0-1.3-3.3 4.4 4.4 0 0 0-.1-3.3s-1.1-.3-3.5 1.3a12 12 0 0 0-6.3 0C5.2 2.5 4.1 2.8 4.1 2.8a4.4 4.4 0 0 0-.1 3.3 4.8 4.8 0 0 0-1.3 3.3c0 4.7 2.9 5.8 5.7 6.1a3 3 0 0 0-.8 2.3V22"/>',
  chevron: '<path d="m6 9 6 6 6-6"/>',
  spark: '<path d="M12 3v4m0 10v4M3 12h4m10 0h4M6 6l2.5 2.5m7 7L18 18M18 6l-2.5 2.5m-7 7L6 18"/>',
};

export function brandMark(size = 32) {
  return `${logoSvg({ size, className: "brand-mark brand-mark--dark" })}${logoSvg({ light: true, size, className: "brand-mark brand-mark--light" })}`;
}

export function icon(name, className = "icon") {
  const path = ICONS[name] ?? ICONS.spark;
  return `<svg class="${className}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${path}</svg>`;
}

export function badge(text, kind = "neutral") {
  return `<span class="badge badge--${kind}">${esc(text)}</span>`;
}

export function copyBlock(command) {
  return `<div class="cmd">
    <code class="cmd__text">${esc(command)}</code>
    <button class="cmd__copy" type="button" data-copy="${esc(command)}" aria-label="Copy command: ${esc(command)}">${icon("copy")}<span>Copy</span></button>
    <span class="cmd__feedback" role="status" aria-live="polite"></span>
  </div>`;
}

export function sectionHead(eyebrow, title, text = "") {
  return `<div class="section-head">
    <p class="eyebrow">${esc(eyebrow)}</p>
    <h2>${esc(title)}</h2>
    ${text ? `<p class="section-head__text">${inline(text)}</p>` : ""}
  </div>`;
}

export function featureCard(feature, planned = false) {
  return `<article class="card">
    <div class="card__icon">${icon(feature.icon ?? "spark")}</div>
    <div class="card__body">
      <div class="card__title-row"><h3>${esc(feature.title)}</h3>${planned ? badge("Planned", "planned") : ""}</div>
      <p>${inline(feature.text)}</p>
    </div>
  </article>`;
}

function navbar(active) {
  const links = nav
    .map((item) => {
      const external = item.external ? ' target="_blank" rel="noopener noreferrer"' : "";
      const current = item.key === active ? ' aria-current="page"' : "";
      return `<li><a href="${esc(item.href)}"${external}${current}>${esc(item.label)}${item.external ? '<span class="sr-only"> (opens in a new tab)</span>' : ""}</a></li>`;
    })
    .join("\n");
  return `<header class="site-header">
  <div class="container nav-inner">
    <a class="brand" href="index.html" aria-label="Xevion home">
      ${brandMark(32)}
      <span class="brand__name">XEVION</span>
    </a>
    <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="primary-nav" aria-label="Open menu">${icon("menu")}</button>
    <nav class="primary-nav" id="primary-nav" aria-label="Primary navigation"><ul>${links}</ul></nav>
    <div class="nav-actions">
      <button class="theme-toggle" type="button" aria-label="Switch to light mode" title="Toggle color scheme">
        ${icon("moon", "icon icon--moon")}${icon("sun", "icon icon--sun")}
      </button>
    </div>
  </div>
</header>`;
}

function footer() {
  return `<footer class="site-footer">
  <div class="container footer-grid">
    <div class="footer-brand">
      <a class="brand" href="index.html" aria-label="Xevion home">${brandMark(30)}<span class="brand__name">XEVION</span></a>
      <p>${esc(site.description)}</p>
    </div>
    <nav aria-label="Footer navigation">
      <h2>Product</h2>
      <ul>
        <li><a href="download.html">Download</a></li>
        <li><a href="docs.html">Documentation</a></li>
        <li><a href="roadmap.html">Roadmap</a></li>
        <li><a href="faq.html">FAQ</a></li>
      </ul>
    </nav>
    <nav aria-label="Legal navigation">
      <h2>Project</h2>
      <ul>
        <li><a href="${esc(site.github)}" target="_blank" rel="noopener noreferrer">GitHub</a></li>
        <li><a href="${esc(site.npm)}" target="_blank" rel="noopener noreferrer">npm</a></li>
        <li><a href="${esc(site.releases)}" target="_blank" rel="noopener noreferrer">Releases</a></li>
        <li><a href="privacy.html">Privacy Policy</a></li>
        <li><a href="terms.html">Terms of Service</a></li>
      </ul>
    </nav>
  </div>
  <div class="container footer-bottom">
    <p>© ${new Date().getFullYear()} Xevion. Released under the MIT License.</p>
    <p>Zero telemetry. Your machine, your keys, your code.</p>
  </div>
</footer>`;
}

export function layout({ title, description, active, file, body, extraHead = "" }) {
  const canonical = `${site.url}/${file}`;
  // La 404 viene servita da qualsiasi percorso: un <base> tiene validi i link relativi.
  const base = file === "404.html" ? `<base href="${esc(new URL(site.url + "/").pathname)}">` : "";
  return `<!doctype html>
<html lang="en" data-theme="dark">
<head>
  <meta charset="utf-8">
  ${base}
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <meta name="color-scheme" content="dark light">
  <meta name="theme-color" content="#0a0c12">
  <link rel="canonical" href="${esc(canonical)}">
  <link rel="icon" href="assets/favicon.svg" type="image/svg+xml">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Xevion">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:url" content="${esc(canonical)}">
  <meta property="og:image" content="${esc(site.url)}/assets/og-image.svg">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${esc(title)}">
  <meta name="twitter:description" content="${esc(description)}">
  ${extraHead}
  <script>
    (function () {
      try {
        var saved = localStorage.getItem("xevion-theme");
        var theme = saved || (window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark");
        document.documentElement.dataset.theme = theme;
      } catch (error) {
        document.documentElement.dataset.theme = "dark";
      }
    })();
  </script>
  <link rel="stylesheet" href="assets/styles.css">
  <script src="assets/app.js" defer></script>
</head>
<body>
  <a class="skip-link" href="#main">Skip to content</a>
  ${navbar(active)}
  <main id="main">
${body}
  </main>
  ${footer()}
</body>
</html>
`;
}
