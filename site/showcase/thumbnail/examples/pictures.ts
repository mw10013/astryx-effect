const picture = (sky: string, hill: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 64"><rect width="96" height="64" fill="${sky}"/><circle cx="70" cy="18" r="9" fill="#fde68a"/><path d="M0 64 30 28l22 24 14-14 30 26z" fill="${hill}"/></svg>`,
  )}`;

/** Three landscapes, wider than tall, so a thumbnail crops their sides. */
export const DUSK = picture("#4f46e5", "#1e1b4b");
export const MEADOW = picture("#38bdf8", "#15803d");
export const DESERT = picture("#fb923c", "#9a3412");
