const PATTERNS = [
    { re: /\b(?:sk-ant-|sk-proj-|sk-live-|sk-)[A-Za-z0-9_\-]{12,}/g, label: "api_key" },
    { re: /\bAIza[0-9A-Za-z_\-]{30,}/g, label: "api_key" },
    { re: /\bsk-or-v1-[A-Za-z0-9]{20,}/g, label: "api_key" },
    { re: /\bgsk_[A-Za-z0-9]{20,}/g, label: "api_key" },
    { re: /\bcsk-[A-Za-z0-9]{20,}/g, label: "api_key" },
    { re: /\bgithub_pat_[A-Za-z0-9_]{20,}/g, label: "token" },
    { re: /\bgh[pousr]_[A-Za-z0-9]{20,}/g, label: "token" },
    { re: /\bxox[baprs]-[A-Za-z0-9-]{10,}/g, label: "token" },
    { re: /\bAKIA[0-9A-Z]{16}\b/g, label: "access_key" },
    { re: /-----BEGIN (?:RSA|OPENSSH|EC|DSA)? ?PRIVATE KEY-----[\s\S]*?-----END (?:RSA|OPENSSH|EC|DSA)? ?PRIVATE KEY-----/g, label: "private_key" },
];
const SECRET_ENV = [
    "ANTHROPIC_API_KEY",
    "OPENAI_API_KEY",
    "GOOGLE_API_KEY",
    "GEMINI_API_KEY",
    "OPENROUTER_API_KEY",
    "GROQ_API_KEY",
    "CEREBRAS_API_KEY",
    "MISTRAL_API_KEY",
    "GITHUB_TOKEN",
    "GH_TOKEN",
];
const extraSecrets = new Set();
/** Registra un segreto (es. una chiave letta dal file auth) da oscurare ovunque. */
export function registerSecret(value) {
    if (value && value.length >= 8)
        extraSecrets.add(value);
}
function environmentSecrets() {
    const values = [...extraSecrets];
    for (const key of SECRET_ENV) {
        const value = process.env[key];
        if (value && value.length >= 8)
            values.push(value);
    }
    return values;
}
export function redact(input) {
    let output = input;
    for (const value of environmentSecrets()) {
        output = output.split(value).join("[REDACTED]");
    }
    for (const { re, label } of PATTERNS) {
        output = output.replace(re, `[REDACTED:${label}]`);
    }
    return output;
}
export function redactUnknown(value) {
    return redact(typeof value === "string" ? value : JSON.stringify(value, null, 2) ?? String(value));
}
//# sourceMappingURL=redact.js.map