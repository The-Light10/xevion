let gradientCounter = 0;

export function logoSvg({ light = false, className = "brand-mark", size = 36, ariaLabel = "Xevion" } = {}) {
  const id = `xevion-gradient-${++gradientCounter}`;
  const stops = light
    ? ['#6d4bd8', '#2f6fd0', '#1a9f9a']
    : ['#a78bfa', '#5b9cff', '#3ad6c6'];
  return `<svg class="${className}" width="${size}" height="${size}" viewBox="0 0 64 64" role="img" aria-label="${ariaLabel}" focusable="false" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="${id}" x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="${stops[0]}"/>
      <stop offset="0.52" stop-color="${stops[1]}"/>
      <stop offset="1" stop-color="${stops[2]}"/>
    </linearGradient>
  </defs>
  <path fill="url(#${id})" d="M11 8h11.4L32 24.6 41.6 8H53L37.1 31.9 53.5 56H42L32 39.4 22 56H10.5L26.9 31.9 11 8Z"/>
  <path fill="#ffffff" opacity="0.16" d="M11 8h11.4L32 24.6 26.9 31.9 11 8Z"/>
</svg>`;
}

export const faviconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="14" fill="#0d1018"/>
  <defs><linearGradient id="xg" x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
    <stop offset="0" stop-color="#a78bfa"/><stop offset="0.52" stop-color="#5b9cff"/><stop offset="1" stop-color="#3ad6c6"/>
  </linearGradient></defs>
  <path fill="url(#xg)" d="M14 12h9.4L32 27.6 40.6 12H50L36.2 32.4 50.5 52H41L32 37.6 23 52H13.5L27.8 32.4 14 12Z"/>
</svg>`;
