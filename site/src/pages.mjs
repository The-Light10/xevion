import {
  site,
  features,
  plannedFeatures,
  terminalLines,
  osTabs,
  manualSteps,
  manualNote,
  docs,
  roadmap,
  faq,
  providers,
} from "./data.mjs";
import {
  esc,
  inline,
  icon,
  badge,
  copyBlock,
  sectionHead,
  featureCard,
  layout,
} from "./components.mjs";

const releaseNote = `Xevion ${site.version} installs straight from GitHub with the command below; Node.js 20 or newer is required. The npm registry still carries the older ${site.npmVersion} release.`;

function hero() {
  const lines = terminalLines
    .map((line) => {
      const prompt = line.kind === "command" ? '<span class="t-prompt">$</span> ' : "";
      return `<p class="t-line t-line--${line.kind}" data-terminal-line>${prompt}<span class="t-content">${esc(line.text)}</span></p>`;
    })
    .join("\n");
  return `<section class="hero">
  <div class="container hero__grid">
    <div class="hero__copy">
      <p class="eyebrow">Terminal-first AI coding client</p>
      <h1>${esc(site.title)}</h1>
      <p class="hero__lead">${esc(site.description)}</p>
      <p class="hero__sub">${esc(site.tagline)}</p>
      <div class="hero__actions">
        <a class="btn btn--primary" href="download.html">Download Xevion ${icon("arrow")}</a>
        <a class="btn btn--ghost" href="#features">Explore features</a>
      </div>
      <ul class="hero__facts">
        <li>Free local &amp; cloud models</li>
        <li>Diff before every change</li>
        <li>Zero telemetry</li>
      </ul>
    </div>
    <div class="hero__visual">
      <div class="terminal">
        <div class="terminal__bar">
          <span class="terminal__dots"><i></i><i></i><i></i></span>
          <span class="terminal__title">xevion — free session</span>
          <span class="terminal__badge">openrouter/free</span>
        </div>
        <div class="terminal__body" id="demo-terminal" aria-label="Example Xevion session">
${lines}
          <p class="t-line t-line--cursor"><span class="t-cursor" aria-hidden="true"></span></p>
        </div>
      </div>
      <p class="hero__caption">Interactive loop · streaming output · tool calls with confirmation</p>
    </div>
  </div>
</section>`;
}

function shortFeatures() {
  return `<section class="section" id="features">
  <div class="container">
    ${sectionHead("What it does", "Built for the way you work", "Every feature below is implemented in the current source tree.")}
    <div class="card-grid">
      ${features.map((feature) => featureCard(feature)).join("\n")}
    </div>
    <div class="planned-strip">
      <div>
        <h3>On the horizon</h3>
        <p>These are planned, not shipped yet.</p>
      </div>
      <ul>${plannedFeatures.map((item) => `<li>${esc(item)}</li>`).join("")}</ul>
    </div>
  </div>
</section>`;
}

function quickStart() {
  return `<section class="section section--alt" id="quickstart">
  <div class="container start-grid">
    <div>
      ${sectionHead("Quick start", "From zero to first task", "Node.js 20 or newer is the only requirement for the client itself.")}
      <div class="callout callout--notice">
        ${icon("spark")}
        <p>${esc(releaseNote)}</p>
      </div>
    </div>
    <ol class="steps">
      <li><span class="steps__num">1</span><div><h3>Install</h3>${copyBlock(site.install)}</div></li>
      <li><span class="steps__num">2</span><div><h3>Launch and pick a free provider in the wizard</h3>${copyBlock("xevion")}</div></li>
      <li><span class="steps__num">3</span><div><h3>See which models are free right now</h3>${copyBlock("xevion models --free")}</div></li>
    </ol>
  </div>
</section>`;
}

function providerTable() {
  return `<section class="section" id="providers">
  <div class="container">
    ${sectionHead("Providers", "Free models, wherever they run", "Local runtimes cost nothing. Cloud free tiers need only a free key. Limits are set by each provider and can change.")}
    <div class="provider-grid">
      ${providers
        .map(
          (item) => `<article class="provider">
        <div class="provider__top"><h3>${esc(item.name)}</h3>${badge(item.kind, item.kind === "Paid" ? "neutral" : item.kind === "Local" ? "success" : "progress")}</div>
        <p class="provider__key">${esc(item.key)}</p>
        <p>${inline(item.note)}</p>
      </article>`,
        )
        .join("\n")}
    </div>
  </div>
</section>`;
}

function roadmapTeaser() {
  return `<section class="section">
  <div class="container">
    ${sectionHead("Roadmap", "Where it goes next", "A clear line between what exists today and what is still being built.")}
    <div class="mini-grid">
      ${roadmap
        .map(
          (column) => `<article class="mini-card mini-card--${column.status}">
        <div class="mini-card__top">${badge(column.title, column.status)}</div>
        <ul>${column.items.slice(0, 3).map((item) => `<li>${esc(item)}</li>`).join("")}</ul>
        <a class="text-link" href="roadmap.html">Full roadmap ${icon("arrow")}</a>
      </article>`,
        )
        .join("\n")}
    </div>
  </div>
</section>`;
}

export function homePage() {
  return layout({
    title: "Xevion — Code without limits.",
    description: site.description,
    active: "home",
    file: "index.html",
    body: `${hero()}
${shortFeatures()}
${providerTable()}
${quickStart()}
${roadmapTeaser()}
<section class="cta">
  <div class="container cta__inner">
    <div><h2>Ready when you are.</h2><p>Start free on your own machine or on a free cloud tier. Pay only if you want to.</p></div>
    <a class="btn btn--primary" href="download.html">Get Xevion ${icon("arrow")}</a>
  </div>
</section>`,
  });
}

function saasCard() {
  return `<article class="saas-card">
  <div class="saas-card__icon">${icon("cloud")}</div>
  <div class="saas-card__body">
    <div class="title-with-badge"><h2>Xevion SaaS</h2>${badge("Coming Soon", "planned")}</div>
    <p>Use Xevion directly from your browser. No installation required.</p>
    <p class="muted">This service is not available. Nothing is being hosted today, and no account or payment is collected.</p>
  </div>
  <button class="btn btn--disabled" type="button" disabled aria-disabled="true">Coming Soon</button>
</article>`;
}

function tablist(tabs, prefix) {
  return `<div class="tablist" role="tablist" aria-label="Choose an option" data-tabs>
    ${tabs
      .map(
        (tab, index) => `<button class="tab" type="button" role="tab" id="${prefix}-tab-${tab.id}" aria-controls="${prefix}-panel-${tab.id}" aria-selected="${index === 0}" tabindex="${index === 0 ? "0" : "-1"}" data-tab="${tab.id}">
        ${icon(tab.icon ?? "terminal")}<span>${esc(tab.label)}</span>
      </button>`,
      )
      .join("\n")}
  </div>`;
}

function linuxPanel(os) {
  return `<div class="subtabs">
    <p class="subtabs__label">Distribution</p>
    ${tablist(os.distros, "distro")}
    ${os.distros
      .map(
        (distro, index) => `<section class="tabpanel" role="tabpanel" id="distro-panel-${distro.id}" aria-labelledby="distro-tab-${distro.id}" data-panel="${distro.id}" ${index === 0 ? "" : "hidden"}>
        <p class="panel-note">${esc(os.note)}</p>
        <h4>Install</h4>${copyBlock(distro.command)}
        <h4>Start</h4>${copyBlock(os.start)}
      </section>`,
      )
      .join("\n")}
  </div>`;
}

function osPanel(os, index) {
  return `<section class="tabpanel" role="tabpanel" id="os-panel-${os.id}" aria-labelledby="os-tab-${os.id}" data-panel="${os.id}" ${index === 0 ? "" : "hidden"}>
    <div class="os-panel__head">
      <div class="os-panel__icon">${icon(os.icon)}</div>
      <div><h3>${esc(os.name)}</h3><p>${esc(os.requirement)}</p></div>
    </div>
    <div class="callout callout--notice">${icon("spark")}<p>${esc(releaseNote)}</p></div>
    <h4>Install</h4>${copyBlock(os.command)}
    <h4>Start after installation</h4>${copyBlock(os.start)}
    ${os.distros ? linuxPanel(os) : `<p class="panel-note">${esc(os.note)}</p>`}
  </section>`;
}

export function downloadPage() {
  return layout({
    title: "Download — Xevion",
    description: "Get the Xevion terminal client. See which install methods are available today and what is still planned.",
    active: "download",
    file: "download.html",
    body: `<section class="page-head">
  <div class="container">
    <p class="eyebrow">Download</p>
    <h1>Choose how you want to use Xevion.</h1>
    <p class="page-head__lead">The terminal client is the product available today. The browser version is planned and not yet released.</p>
  </div>
</section>

<section class="section">
  <div class="container">
    ${saasCard()}
  </div>
</section>

<section class="section section--alt">
  <div class="container">
    ${sectionHead("Xevion Terminal", "Available for every major platform", "One command on macOS, Linux and Windows. No native installers have been released yet.")}
    <div class="installer">
      ${tablist(osTabs, "os")}
      <div class="installer__panels">
        ${osTabs.map((os, index) => osPanel(os, index)).join("\n")}
      </div>
    </div>
    <p class="panel-note">Source and releases: <a class="text-link" href="${esc(site.github)}" target="_blank" rel="noopener noreferrer">github.com/The-Light10/xevion ${icon("arrow")}</a> · Older npm package: <a class="text-link" href="${esc(site.npm)}" target="_blank" rel="noopener noreferrer">npmjs.com/package/xevion</a></p>
  </div>
</section>

<section class="section">
  <div class="container">
    ${sectionHead("Manual Installation", "Install from source", "Works wherever Node.js 20+ runs, and is useful if you want to build or modify Xevion yourself.")}
    <ol class="steps steps--wide">
      ${manualSteps
        .map(
          (step) => `<li><span class="steps__num">${esc(step.label.slice(0, 1))}</span><div><h3>${esc(step.label.slice(3))}</h3>${copyBlock(step.command)}</div></li>`,
        )
        .join("\n")}
    </ol>
    <div class="callout callout--notice">${icon("shield")}<p>${esc(manualNote)}</p></div>
  </div>
</section>`,
  });
}

export function docsPage() {
  return layout({
    title: "Documentation — Xevion",
    description: "Guides and reference for Xevion: getting started, installation, configuration, providers, commands and troubleshooting.",
    active: "docs",
    file: "docs.html",
    body: `<section class="page-head">
  <div class="container">
    <p class="eyebrow">Documentation</p>
    <h1>Understand every part of Xevion.</h1>
    <p class="page-head__lead">This reference follows the current implementation. Sections still being written are marked clearly.</p>
  </div>
</section>
<section class="section docs-layout">
  <div class="container docs-grid">
    <nav class="docs-nav" aria-label="Documentation sections">
      <p class="docs-nav__title">On this page</p>
      <ul>${docs.map((doc) => `<li><a href="#${doc.id}">${esc(doc.title)}</a></li>`).join("")}</ul>
    </nav>
    <div class="docs-content">
      ${docs
        .map(
          (doc) => `<article class="doc-block" id="${doc.id}">
        <div class="title-with-badge"><h2>${esc(doc.title)}</h2>${badge(doc.status === "available" ? "Available" : doc.status === "partial" ? "Partially documented" : "To be completed", doc.status === "available" ? "success" : "planned")}</div>
        <ul class="doc-list">${doc.items.map((item) => `<li>${inline(item)}</li>`).join("")}</ul>
      </article>`,
        )
        .join("\n")}
      <div class="callout callout--notice">${icon("spark")}<p>More detailed guides and API notes will be added as the project grows. Nothing here describes a feature that is not in the source.</p></div>
    </div>
  </div>
</section>`,
  });
}

export function roadmapPage() {
  return layout({
    title: "Roadmap — Xevion",
    description: "Completed, in-progress and planned work for Xevion, including the future SaaS offering.",
    active: "roadmap",
    file: "roadmap.html",
    body: `<section class="page-head">
  <div class="container">
    <p class="eyebrow">Roadmap</p>
    <h1>What is done, what is next.</h1>
    <p class="page-head__lead">Statuses reflect the current source tree and the goals already stated by the project.</p>
  </div>
</section>
<section class="section">
  <div class="container roadmap-grid">
    ${roadmap
      .map(
        (column) => `<article class="roadmap-column roadmap-column--${column.status}">
      <h2>${esc(column.title)}</h2>
      <ul>${column.items.map((item) => `<li>${esc(item)}</li>`).join("")}</ul>
    </article>`,
      )
      .join("\n")}
  </div>
</section>`,
  });
}

export function faqPage() {
  return layout({
    title: "FAQ — Xevion",
    description: "Answers about Xevion installation, compatibility, configuration, privacy and everyday use.",
    active: "faq",
    file: "faq.html",
    body: `<section class="page-head">
  <div class="container">
    <p class="eyebrow">FAQ</p>
    <h1>Questions, answered honestly.</h1>
    <p class="page-head__lead">Every answer describes the behaviour of the current build.</p>
  </div>
</section>
<section class="section">
  <div class="container faq-list">
    ${faq
      .map(
        (item) => `<details class="faq-item">
      <summary><span>${esc(item.q)}</span>${icon("chevron")}</summary>
      <p>${esc(item.a)}</p>
    </details>`,
      )
      .join("\n")}
  </div>
</section>`,
  });
}

export function privacyPage() {
  return layout({
    title: "Privacy Policy — Xevion",
    description: "How Xevion handles local data, API keys and network requests.",
    active: "",
    file: "privacy.html",
    body: `<section class="page-head"><div class="container"><p class="eyebrow">Legal</p><h1>Privacy Policy</h1></div></section>
<section class="section"><div class="container prose">
  <h2>Local by design</h2>
  <p>Xevion stores conversations and settings on your machine. Sessions are written as JSONL files in an OS-specific state directory; configuration lives in an OS-specific config directory. Nothing is uploaded by the client.</p>
  <h2>No telemetry</h2>
  <p>The client contains no analytics, crash reporting or tracking calls. Network requests are made only to the provider you select, or to download a runtime or model when you explicitly ask for it.</p>
  <h2>API keys</h2>
  <p>Cloud mode reads your key from an environment variable. The config file stores only the variable name. Keys are redacted from logs and from messages sent back to the model.</p>
  <h2>External links</h2>
  <p>The website links to the project repository. That site has its own privacy practices.</p>
  <h2>Questions</h2>
  <p>Open an issue on the <a href="${esc(site.github)}" target="_blank" rel="noopener noreferrer">GitHub repository</a>.</p>
</div></section>`,
  });
}

export function termsPage() {
  return layout({
    title: "Terms of Service — Xevion",
    description: "Terms covering the use of the Xevion client and this website.",
    active: "",
    file: "terms.html",
    body: `<section class="page-head"><div class="container"><p class="eyebrow">Legal</p><h1>Terms of Service</h1></div></section>
<section class="section"><div class="container prose">
  <h2>Use of the software</h2>
  <p>Xevion is provided as an open-source tool under the MIT License. You are responsible for the commands you approve, the files you change and the API keys you supply.</p>
  <h2>Third-party providers</h2>
  <p>When you choose a cloud provider, its own terms, pricing and rate limits apply. Xevion does not proxy, resell or mark up those services.</p>
  <h2>Availability</h2>
  <p>The terminal client is available from GitHub, from source, and in an older version on npm. The browser service described as Coming Soon does not exist yet and no obligation is created by its description.</p>
  <h2>Warranty</h2>
  <p>The software is provided “as is”, without warranty of any kind. See the LICENSE file in the repository for the full text.</p>
</div></section>`,
  });
}

export function notFoundPage() {
  return layout({
    title: "Page not found — Xevion",
    description: "The page you requested does not exist.",
    active: "",
    file: "404.html",
    body: `<section class="page-head not-found">
  <div class="container">
    <p class="eyebrow">Error 404</p>
    <h1>This page drifted out of orbit.</h1>
    <p class="page-head__lead">The link may be wrong, or the page may not exist yet.</p>
    <div class="hero__actions"><a class="btn btn--primary" href="index.html">Back to home ${icon("arrow")}</a><a class="btn btn--ghost" href="docs.html">Read the docs</a></div>
  </div>
</section>`,
  });
}
