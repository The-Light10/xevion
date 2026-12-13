import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "dist");
const pages = [
  "index.html",
  "download.html",
  "docs.html",
  "roadmap.html",
  "faq.html",
  "privacy.html",
  "terms.html",
  "404.html",
];
const html = Object.fromEntries(pages.map((file) => [file, readFileSync(join(root, file), "utf8")]));
const all = Object.values(html).join("\n");

function decode(value) {
  return value.replaceAll("&quot;", '"').replaceAll("&#39;", "'").replaceAll("&amp;", "&").replaceAll("&lt;", "<").replaceAll("&gt;", ">");
}

test("all pages and static files are generated", () => {
  for (const file of pages) assert.ok(existsSync(join(root, file)), `${file} missing`);
  for (const file of ["assets/styles.css", "assets/app.js", "assets/favicon.svg", "assets/og-image.svg", "robots.txt", "sitemap.xml", ".nojekyll"]) {
    assert.ok(existsSync(join(root, file)), `${file} missing`);
  }
});

test("no placeholder or fake content", () => {
  for (const word of ["Lorem", "TODO", "FIXME", "TUO-USER", "example.com", "href=\"#\"", "href=\"\""]) {
    assert.ok(!all.includes(word), `placeholder found: ${word}`);
  }
  assert.ok(!/(opencode|claude code|cursor ai|windsurf|github copilot)/i.test(all), "foreign agent reference found");
  assert.ok(!/(sk-ant-|sk-proj-|AIza[0-9A-Za-z_-]{20,})/.test(all), "possible secret found");
});

test("internal links and anchors resolve", () => {
  for (const [file, content] of Object.entries(html)) {
    const ids = new Set([...content.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]));
    for (const match of content.replace(/<base href="[^"]*">/, "").matchAll(/href="([^"]+)"/g)) {
      const href = match[1];
      if (/^(https?:|mailto:)/.test(href)) continue;
      if (href.startsWith("#")) {
        assert.ok(ids.has(href.slice(1)), `${file}: missing anchor ${href}`);
        continue;
      }
      const target = href.split("#")[0];
      assert.ok(existsSync(join(root, target)), `${file}: broken link ${href}`);
    }
  }
});

test("SEO metadata and favicon are present on every page", () => {
  for (const [file, content] of Object.entries(html)) {
    for (const needle of ["<title>", 'name="description"', 'rel="canonical"', 'property="og:title"', 'property="og:image"', 'rel="icon"']) {
      assert.ok(content.includes(needle), `${file}: missing ${needle}`);
    }
  }
});

test("homepage hero matches the requested copy and has a live terminal", () => {
  assert.ok(html["index.html"].includes("Code without limits."));
  assert.ok(html["index.html"].includes("Your AI coding companion. Built for developers who want more control."));
  assert.ok(html["index.html"].includes("Download Xevion"));
  assert.ok(html["index.html"].includes("Explore features"));
  assert.ok(html["index.html"].includes('id="demo-terminal"'));
  assert.ok(html["index.html"].includes("data-terminal-line"));
  assert.ok(html["index.html"].includes("xevion run"));
  assert.ok(html["index.html"].includes('id="providers"'), "free providers section missing");
  for (const name of ["OpenRouter", "Groq", "Google Gemini", "Cerebras", "Mistral", "Ollama"]) {
    assert.ok(html["index.html"].includes(name), `provider ${name} missing`);
  }
});

test("links are relative so the site works under a sub-path", () => {
  for (const [file, content] of Object.entries(html)) {
    const withoutBase = content.replace(/<base href="[^"]*">/, "");
    const absolute = [...withoutBase.matchAll(/(?:href|src)="(\/[^"]*)"/g)].map((match) => match[1]);
    assert.deepEqual(absolute, [], `${file}: root-absolute links`);
  }
  assert.ok(/<base href="\/[^"]*">/.test(html["404.html"]), "404 needs a <base> element");
});

test("site version matches the CLI package", () => {
  const cli = JSON.parse(readFileSync(join(root, "..", "..", "package.json"), "utf8"));
  assert.ok(html["download.html"].includes(`Xevion ${cli.version} installs straight from GitHub`), "release note must show the CLI version");
  assert.ok(!all.includes("is published on npm"), "must not claim an npm release that does not exist");
});

test("download page separates SaaS and terminal honestly", () => {
  const page = html["download.html"];
  assert.ok(page.includes("Xevion SaaS"));
  assert.ok(page.includes("Use Xevion directly from your browser. No installation required."));
  assert.ok(page.includes("Coming Soon"));
  assert.ok(page.includes("disabled aria-disabled=\"true\""));
  assert.ok(page.includes("Older npm package"), "npm release status must be explicit");
  assert.ok(page.includes("https://www.npmjs.com/package/xevion"), "npm package link missing");
  assert.ok(!page.includes("not published yet"), "stale unpublished note found");
  for (const os of ["Linux", "Windows", "macOS", "Debian / Ubuntu", "Fedora", "Arch Linux"]) {
    assert.ok(page.includes(os), `missing ${os}`);
  }
});

test("copy buttons carry real commands", () => {
  const page = html["download.html"];
  const commands = [...page.matchAll(/data-copy="([^"]+)"/g)].map((match) => decode(match[1]));
  assert.ok(commands.length >= 10, "expected copyable commands");
  assert.ok(commands.includes("npm install -g https://github.com/The-Light10/xevion/archive/refs/heads/main.tar.gz"));
  assert.ok(commands.includes("xevion --version"));
  assert.ok(commands.some((command) => command.includes("git clone https://github.com/The-Light10/xevion.git")));
  for (const command of commands) assert.ok(command.trim().length > 1, "empty copy command");
});

test("navigation, theme, tabs and clipboard are wired", () => {
  for (const needle of ['class="nav-toggle"', 'class="theme-toggle"', 'role="tablist"', 'role="tabpanel"', 'data-tabs', 'data-copy', 'class="skip-link"']) {
    assert.ok(html["index.html"].includes(needle) || html["download.html"].includes(needle), `missing: ${needle}`);
  }
  const script = readFileSync(join(root, "assets/app.js"), "utf8");
  for (const needle of ["clipboard.writeText", "execCommand", "aria-selected", "ArrowRight", "ArrowLeft", "localStorage", "IntersectionObserver"]) {
    assert.ok(script.includes(needle), `app.js missing: ${needle}`);
  }
});

test("roadmap and FAQ cover the real states", () => {
  for (const status of ["Completed", "In Progress", "Planned"]) assert.ok(html["roadmap.html"].includes(status));
  assert.ok(html["roadmap.html"].includes("Xevion SaaS"));
  for (const question of ["Do I need an API key?", "Does Xevion send telemetry?", "Is there a browser version?"]) {
    assert.ok(html["faq.html"].includes(question));
  }
});

test("documentation covers every section", () => {
  const docs = html["docs.html"];
  for (const section of ["Getting Started", "Installation", "Configuration", "Providers", "API keys", "Commands", "Troubleshooting"]) {
    assert.ok(docs.includes(section), `missing docs section ${section}`);
  }
  assert.ok(!docs.includes("Partially documented"), "all docs sections are complete now");
});

test("no third-party assets are loaded", () => {
  const patterns = [
    /<script[^>]*\ssrc="(https?:\/\/[^"]+)"/g,
    /<link[^>]*\srel="(?:stylesheet|preconnect|preload|icon)"[^>]*\shref="(https?:\/\/[^"]+)"/g,
  ];
  for (const pattern of patterns) {
    for (const match of all.matchAll(pattern)) {
      assert.fail(`external asset loaded: ${match[1]}`);
    }
  }
});
