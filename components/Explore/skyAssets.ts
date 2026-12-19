// Share the viewport cut-off between HTML preloads and the Three texture loader.
export const compactSky = "(max-width: 540px), (max-height: 540px)";
export const skyLayers = ["clouds", "skyline", "cirrus"] as const;

export function skyURL(layer: (typeof skyLayers)[number], compact: boolean) {
  return `/explore/${layer}${compact ? "-small" : ""}.webp`;
}
