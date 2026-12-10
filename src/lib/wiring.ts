// Wiring diagrams are images exported from Fritzing or Cirkit Designer, saved as src/assets/wiring/<slug>.<ext>.
export const WIRING_EXTS = ['svg', 'png', 'webp', 'jpg', 'jpeg'] as const;

/** The diagram for a project, picked from an import.meta.glob result; SVG wins over raster exports. */
export function wiringImage<T>(slug: string, files: Record<string, T>): T | undefined {
  for (const ext of WIRING_EXTS) {
    const file = files[`/src/assets/wiring/${slug}.${ext}`];
    if (file !== undefined) return file;
  }
  return undefined;
}
