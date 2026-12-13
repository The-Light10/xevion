// Single source of truth for the site. Every claim below is taken from the
// Xevion source tree; nothing here describes an unimplemented capability as
// available.

const configuredUrl = process.env.SITE_URL || "https://the-light10.github.io/xevion/";

export const site = {
  name: "Xevion",
  version: "0.2.0",
  title: "Code without limits.",
  description: "Your AI coding companion. Built for developers who want more control.",
  tagline: "A terminal coding agent that runs on free models — locally, or on the free tiers of cloud providers.",
  url: configuredUrl.replace(/\/$/, ""),
  github: "https://github.com/The-Light10/xevion",
  npm: "https://www.npmjs.com/package/xevion",
  releases: "https://github.com/The-Light10/xevion/releases",
  license: "MIT",
  install: "npm install -g https://github.com/The-Light10/xevion/archive/refs/heads/main.tar.gz",
  npmVersion: "0.1.1",
};

export const nav = [
  { label: "Home", href: "index.html", key: "home" },
  { label: "Download", href: "download.html", key: "download" },
  { label: "Documentation", href: "docs.html", key: "docs" },
  { label: "Roadmap", href: "roadmap.html", key: "roadmap" },
  { label: "FAQ", href: "faq.html", key: "faq" },
  { label: "GitHub", href: site.github, key: "github", external: true },
];

export const features = [
  {
    icon: "spark",
    title: "Free models, first",
    text: "Run on Ollama or LM Studio on your machine, or on the free tiers of OpenRouter, Groq, Google Gemini, Cerebras and Mistral. `xevion models --free` lists what is free right now.",
  },
  {
    icon: "terminal",
    title: "Terminal native",
    text: "Interactive sessions, one-shot `xevion run \"prompt\"`, streaming output and slash commands. Ctrl+C stops the current answer without closing the session.",
  },
  {
    icon: "cpu",
    title: "Local and offline",
    text: "With Ollama nothing leaves your machine. Xevion detects your hardware and installed models, and can download the runtime and a model for you after asking.",
  },
  {
    icon: "cloud",
    title: "Switch provider in seconds",
    text: "`/connect` walks you through provider, key and model, reading the live model list. `/model` switches model mid-session.",
  },
  {
    icon: "tool",
    title: "Real coding tools",
    text: "read, write, edit, glob, grep, bash with timeout, webfetch and todo. File changes are shown as a diff before you approve them.",
  },
  {
    icon: "blocks",
    title: "Works with weaker models",
    text: "If a free model rejects native tool calling, Xevion switches on its own to a text protocol and keeps working. Rate limits (429) are retried automatically.",
  },
  {
    icon: "shield",
    title: "Permissions first",
    text: "allow / ask / deny rules per tool and command pattern. Answer `a` to trust a tool for the rest of the session.",
  },
  {
    icon: "lock",
    title: "Keys stay yours",
    text: "Keys come from environment variables or from a separate auth file readable only by you. The config never holds secrets, and keys are redacted from logs and model messages.",
  },
  {
    icon: "history",
    title: "Sessions that persist",
    text: "Every conversation is stored locally as JSONL. Resume with `xevion -c`, undo a turn, or export to Markdown.",
  },
];

export const providers = [
  { id: "ollama", name: "Ollama", kind: "Local", key: "No key", note: "Offline. Runtime and model can be installed by `xevion setup`." },
  { id: "lmstudio", name: "LM Studio", kind: "Local", key: "No key", note: "Uses the LM Studio local server." },
  { id: "openrouter", name: "OpenRouter", kind: "Free tier", key: "Free key", note: "`:free` models and the `openrouter/free` router. Daily limits." },
  { id: "groq", name: "Groq", kind: "Free tier", key: "Free key", note: "Very fast. Per-minute limits." },
  { id: "gemini", name: "Google Gemini", kind: "Free tier", key: "Free key", note: "Google AI Studio free tier." },
  { id: "cerebras", name: "Cerebras", kind: "Free tier", key: "Free key", note: "Daily token limits." },
  { id: "mistral", name: "Mistral", kind: "Free tier", key: "Free key", note: "Experiment plan." },
  { id: "openai", name: "OpenAI · Anthropic · custom", kind: "Paid", key: "Your key", note: "Any OpenAI-compatible endpoint also works (vLLM, llama.cpp, LiteLLM)." },
];

export const plannedFeatures = [
  "System keychain storage (macOS Keychain, Windows Credential Manager, libsecret)",
  "Sub-agents with isolated context",
  "Model catalog with verified checksums",
  "Standalone binaries without Node.js",
];

export const terminalLines = [
  { prompt: "$", text: "xevion run -p openrouter \"add a test for the parser\"", kind: "command" },
  { text: "xevion openrouter/openrouter/free [cloud · free tier]", kind: "meta" },
  { text: "› read src/parser.ts", kind: "tool" },
  { text: "✔ read", kind: "tool" },
  { text: "› edit test/parser.test.ts", kind: "tool" },
  { text: "✔ edit", kind: "tool" },
  { text: "Added 3 tests. No subscription, no bill.", kind: "answer" },
  { text: "token 1840 in / 412 out · free", kind: "usage" },
];

export const osTabs = [
  {
    id: "linux",
    label: "Linux",
    icon: "linux",
    name: "Linux",
    requirement: "Node.js 20 or newer and npm. For local mode Xevion can install Ollama for you.",
    note: "There is no native .deb / .rpm / .pkg.tar package yet. All Linux distributions install the same way, through npm.",
    command: "npm install -g https://github.com/The-Light10/xevion/archive/refs/heads/main.tar.gz",
    start: "xevion",
    distros: [
      { id: "debian", label: "Debian / Ubuntu", command: "npm install -g https://github.com/The-Light10/xevion/archive/refs/heads/main.tar.gz" },
      { id: "fedora", label: "Fedora", command: "npm install -g https://github.com/The-Light10/xevion/archive/refs/heads/main.tar.gz" },
      { id: "arch", label: "Arch Linux", command: "npm install -g https://github.com/The-Light10/xevion/archive/refs/heads/main.tar.gz" },
    ],
  },
  {
    id: "windows",
    label: "Windows",
    icon: "windows",
    name: "Windows",
    requirement: "Node.js 20 or newer (includes npm), Windows 10 or newer.",
    note: "Use PowerShell or Windows Terminal. A standalone .exe installer is not available yet.",
    command: "npm install -g https://github.com/The-Light10/xevion/archive/refs/heads/main.tar.gz",
    start: "xevion",
  },
  {
    id: "macos",
    label: "macOS",
    icon: "apple",
    name: "macOS",
    requirement: "Node.js 20 or newer, macOS 12 or newer.",
    note: "A .dmg / Homebrew formula is not available yet. Install through npm.",
    command: "npm install -g https://github.com/The-Light10/xevion/archive/refs/heads/main.tar.gz",
    start: "xevion",
  },
];

export const manualSteps = [
  {
    label: "1. Clone the source",
    command: "git clone https://github.com/The-Light10/xevion.git && cd xevion",
  },
  {
    label: "2. Install dependencies and build",
    command: "npm install && npm run build",
  },
  {
    label: "3. Install globally from the local folder",
    command: "npm install -g .",
  },
  {
    label: "4. Verify",
    command: "xevion --version",
  },
];

export const manualNote =
  "If npm reports EACCES on /usr/local, install into your user prefix instead: npm_config_prefix=\"$HOME/.local\" npm install -g . — then make sure ~/.local/bin is in your PATH.";

export const docs = [
  {
    id: "getting-started",
    title: "Getting Started",
    status: "available",
    items: [
      "Run `xevion`. The first-run wizard asks for a provider, a key if needed, and a model picked from the live list.",
      "Choose Ollama for free offline use, or a free cloud tier such as OpenRouter, Groq or Gemini.",
      "Ask for a task in plain language. Xevion reads files, edits them and runs commands after confirmation.",
      "Use `xevion run \"prompt\"` for a single non-interactive task, and `xevion -c` to resume the last session in a folder.",
    ],
  },
  {
    id: "installation",
    title: "Installation",
    status: "available",
    items: [
      "Requirement: Node.js 20 or newer.",
      "Global install, latest version from GitHub: `npm install -g https://github.com/The-Light10/xevion/archive/refs/heads/main.tar.gz`.",
      "`npm install -g xevion` from the npm registry still gives the older 0.1.1 release.",
      "From source: clone the repo, then `npm install && npm run build && npm install -g .`.",
      "Local mode: `xevion setup` finds Ollama, starts it, and offers to download the runtime and model if they are missing.",
    ],
  },
  {
    id: "providers",
    title: "Providers",
    status: "available",
    items: [
      "Local: `ollama`, `lmstudio`.",
      "Free tiers: `openrouter`, `groq`, `gemini`, `cerebras`, `mistral`.",
      "Paid: `openai`, `anthropic`, and `custom` for any OpenAI-compatible endpoint (set `baseUrl`).",
      "`xevion providers` lists them; `xevion models --free` shows the models that cost nothing right now.",
      "Free-tier limits are set by each provider and can change. HTTP 429 responses are retried automatically.",
    ],
  },
  {
    id: "keys",
    title: "API keys",
    status: "available",
    items: [
      "Lookup order: the provider environment variable (for example `OPENROUTER_API_KEY`, `GROQ_API_KEY`, `GEMINI_API_KEY`), then the auth file.",
      "`xevion auth login <provider>` stores a key in a separate auth.json with permissions 600. `xevion auth list` and `xevion auth logout` manage it.",
      "The configuration file never contains keys. Keys are redacted from logs and from messages sent to the model.",
    ],
  },
  {
    id: "configuration",
    title: "Configuration",
    status: "available",
    items: [
      "Global config: ~/.config/xevion/xevion.json on Linux, ~/Library/Application Support/xevion/xevion.json on macOS, %APPDATA%\\xevion\\xevion.json on Windows.",
      "Project config: xevion.json in the repository root overrides global values.",
      "Project instructions: AGENTS.md in the repository root are added to the system context.",
      "Useful keys: provider, model, baseUrl, apiKeyEnv, maxSteps, defaultPermission, rules, asciiOnly.",
    ],
  },
  {
    id: "commands",
    title: "Commands",
    status: "available",
    items: [
      "CLI: `run`, `connect`, `providers`, `models [--free]`, `auth login|logout|list`, `setup`, `sessions`.",
      "Flags: `-p/--provider`, `-m/--model`, `--base-url`, `--api-key-env`, `-s/--session`, `-c/--continue`, `--fallback`, `--ascii`, `-y/--yes`.",
      "In-session: /connect /models /model /providers /new /sessions /cost /undo /compact /export /help /quit.",
      "Ctrl+C stops the current answer; on an empty prompt it exits. `--yes` auto-approves permissions: use it only in trusted environments.",
    ],
  },
  {
    id: "troubleshooting",
    title: "Troubleshooting",
    status: "available",
    items: [
      "Local runtime not reachable: run `xevion setup`, or check http://127.0.0.1:11434/api/tags.",
      "HTTP 401/403: the key is missing or wrong. Run `xevion auth login <provider>` or export the variable.",
      "HTTP 429: the free tier limit was reached. Xevion waits and retries; otherwise pick another model with /models free.",
      "A model ignores tools: Xevion switches to the text protocol automatically; you can force it with --fallback.",
      "npm EACCES: use npm_config_prefix=\"$HOME/.local\" and add ~/.local/bin to PATH.",
    ],
  },
];

export const roadmap = [
  {
    status: "completed",
    title: "Completed",
    items: [
      "Free cloud providers: OpenRouter, Groq, Gemini, Cerebras, Mistral (v0.2.0)",
      "Live model lists with free/paid and tool-support flags (v0.2.0)",
      "Automatic fallback for models without tool calling, retry on rate limits (v0.2.0)",
      "Key storage with `xevion auth`, guided `/connect` (v0.2.0)",
      "Diff preview before file changes, interruptible answers (v0.2.0)",
      "Automatic Ollama runtime and model setup",
      "Agent loop with tool calling, compaction and permission rules",
      "JSONL sessions, resume and Markdown export",
      "Zero-telemetry architecture and secret redaction",
      "CI on Ubuntu, macOS and Windows (Node 20 / 22)",
    ],
  },
  {
    status: "progress",
    title: "In Progress",
    items: [
      "Expanded documentation and guides",
      "First stable 1.0 release",
    ],
  },
  {
    status: "planned",
    title: "Planned",
    items: [
      "Xevion SaaS in the browser",
      "System keychain integration",
      "Sub-agents with isolated context",
      "Model catalog with checksums",
      "Standalone binaries for macOS, Linux and Windows",
    ],
  },
];

export const faq = [
  {
    q: "Is Xevion really free?",
    a: "Xevion itself is free and open source (MIT). The models are free when you run them locally with Ollama or LM Studio, or when you use the free tiers of OpenRouter, Groq, Google Gemini, Cerebras or Mistral. Paid providers are optional.",
  },
  {
    q: "Do I need an API key?",
    a: "Not for local mode. Free cloud tiers need a free key from the provider; the wizard shows where to create it.",
  },
  {
    q: "Where does my API key go?",
    a: "Either in an environment variable or, if you choose to save it, in a separate auth.json readable only by your user (permissions 600). The config file never stores keys, and keys are redacted from logs and from messages sent to the model.",
  },
  {
    q: "What happens when I hit a free-tier limit?",
    a: "On HTTP 429 Xevion waits (honouring Retry-After) and retries up to three times. If the limit persists, switch model with /models free and /model.",
  },
  {
    q: "My free model does not call tools. What now?",
    a: "Nothing to do: when a provider rejects native tool calling, Xevion switches to a text protocol and keeps going. You can force it with --fallback.",
  },
  {
    q: "Which operating systems are supported?",
    a: "macOS, Linux and Windows. CI runs typecheck, tests and build on all three with Node 20 and 22.",
  },
  {
    q: "Does Xevion send telemetry?",
    a: "No. Network requests go only to the provider you select, or to a runtime/model download you approve.",
  },
  {
    q: "Can it work offline?",
    a: "Yes, with Ollama or LM Studio and a local model. No account, key or internet connection is needed for inference.",
  },
  {
    q: "What happens before a file is changed?",
    a: "Xevion shows a diff of the change and asks for confirmation. Rules can be set to allow, ask or deny per tool and per command pattern.",
  },
  {
    q: "Where are my sessions stored?",
    a: "Locally, in an OS-specific state directory: XDG_STATE_HOME or ~/.local/state/xevion on Linux, ~/Library/Application Support/xevion/state on macOS, %LOCALAPPDATA%\\xevion\\state on Windows.",
  },
  {
    q: "Is there a browser version?",
    a: "Not yet. Xevion SaaS is planned and clearly marked as Coming Soon on the Download page. Today the terminal client is the product.",
  },
];
