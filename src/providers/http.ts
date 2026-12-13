// Richieste verso i provider con riprova automatica: i piani gratuiti
// rispondono spesso 429 (limite di frequenza) o 5xx quando sono sovraccarichi.

export class ToolsUnsupportedError extends Error {
  constructor(detail: string) {
    super(`Il modello non supporta il tool calling nativo: ${detail.slice(0, 200)}`);
    this.name = "ToolsUnsupportedError";
  }
}

const RETRYABLE = new Set([408, 429, 500, 502, 503, 504, 529]);

export interface RetryOptions {
  retries?: number;
  /** Notifica all'utente l'attesa prima della prossima prova. */
  onRetry?: (message: string) => void;
  signal?: AbortSignal;
  /** Attesa massima per singola pausa, in millisecondi. */
  maxDelayMs?: number;
}

export function retryDelayMs(response: Response | undefined, attempt: number, maxDelayMs: number): number {
  const header = response?.headers.get("retry-after");
  if (header) {
    const seconds = Number(header);
    if (Number.isFinite(seconds) && seconds >= 0) return Math.min(seconds * 1000, maxDelayMs);
    const date = Date.parse(header);
    if (!Number.isNaN(date)) return Math.min(Math.max(date - Date.now(), 0), maxDelayMs);
  }
  return Math.min(1000 * 2 ** attempt, maxDelayMs);
}

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(signal.reason ?? new DOMException("Aborted", "AbortError"));
      return;
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    const onAbort = (): void => {
      clearTimeout(timer);
      reject(signal?.reason ?? new DOMException("Aborted", "AbortError"));
    };
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

export function looksLikeToolsUnsupported(status: number, body: string): boolean {
  if (status !== 400 && status !== 404 && status !== 422) return false;
  return /(tool[s _-]?(use|call|calling)?|function[ _-]?call(ing)?)[^.]{0,60}(not supported|unsupported|does not support|isn't supported|no endpoints)|(does not support|doesn't support|no endpoints found that support)[^.]{0,40}(tool|function)/i.test(
    body,
  );
}

/** Esegue fetch con riprova su errori temporanei. Restituisce sempre una risposta ok. */
export async function fetchWithRetry(url: string, init: RequestInit, options: RetryOptions = {}): Promise<Response> {
  const retries = options.retries ?? 3;
  const maxDelayMs = options.maxDelayMs ?? 30_000;
  for (let attempt = 0; ; attempt += 1) {
    const response = await fetch(url, init);
    if (response.ok) return response;
    const detail = await response.text().catch(() => "");
    if (looksLikeToolsUnsupported(response.status, detail)) throw new ToolsUnsupportedError(detail);
    if (!RETRYABLE.has(response.status) || attempt >= retries) {
      throw new Error(describeHttpError(response.status, detail));
    }
    const wait = retryDelayMs(response, attempt, maxDelayMs);
    const reason = response.status === 429 ? "limite di frequenza raggiunto" : `provider non disponibile (HTTP ${response.status})`;
    options.onRetry?.(`${reason}: riprovo tra ${Math.ceil(wait / 1000)}s (${attempt + 1}/${retries})`);
    await sleep(wait, options.signal);
  }
}

export function describeHttpError(status: number, detail: string): string {
  const snippet = detail.slice(0, 500);
  if (status === 401 || status === 403) {
    return `Chiave mancante o non valida (HTTP ${status}). Usa \`xevion auth login\`, /connect o esporta la variabile della chiave.`;
  }
  if (status === 404) return `Modello o endpoint non trovato (HTTP 404). Controlla con \`xevion models\`. ${snippet}`;
  if (status === 429) return `Limite del piano gratuito raggiunto (HTTP 429). Attendi o cambia modello con /model. ${snippet}`;
  return `Provider HTTP ${status}: ${snippet}`;
}
