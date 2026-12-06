const picture = (sky: string, hill: string, width: number, height: number) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${String(width)}" height="${String(height)}" viewBox="0 0 96 64" preserveAspectRatio="xMidYMid slice"><rect width="96" height="64" fill="${sky}"/><circle cx="70" cy="18" r="9" fill="#fde68a"/><path d="M0 64 30 28l22 24 14-14 30 26z" fill="${hill}"/></svg>`,
  )}`;

/** Three photos at a full-screen size, two wide and one tall, cropped from the same scene. */
export const DUSK = picture("#4f46e5", "#1e1b4b", 1536, 1024);
export const MEADOW = picture("#38bdf8", "#15803d", 1536, 1024);
export const DESERT = picture("#fb923c", "#9a3412", 800, 1200);
