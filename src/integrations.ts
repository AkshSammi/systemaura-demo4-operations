export type BrandTheme = { version: 1; name: string; accent: string };
const hex = /^#[a-f\d]{6}$/i;
function luminance(colour: string) {
  const rgb = [1, 3, 5]
    .map((i) => parseInt(colour.slice(i, i + 2), 16) / 255)
    .map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
}
export function validateTheme(data: unknown): BrandTheme | null {
  if (!data || typeof data !== "object") return null;
  const { version, name, accent } = data as Partial<BrandTheme>;
  if (
    version !== 1 ||
    typeof name !== "string" ||
    !name.trim() ||
    name.length > 28 ||
    typeof accent !== "string" ||
    !hex.test(accent) ||
    (luminance("#f5eaf3") + 0.05) / (luminance(accent) + 0.05) < 4.5
  )
    return null;
  return { version, name: name.trim(), accent };
}
export async function loadTheme(signal: AbortSignal) {
  const source = process.env.NEXT_PUBLIC_BRAND_MANIFEST_URL;
  if (!source) return null;
  try {
    const url = new URL(source);
    if (url.protocol !== "https:" || url.username || url.password) return null;
    const response = await fetch(url, {
      signal: AbortSignal.any([signal, AbortSignal.timeout(3500)]),
      credentials: "omit",
      referrerPolicy: "no-referrer",
      cache: "no-store",
      redirect: "error",
    });
    if (!response.ok) return null;
    const raw = await response.text();
    return raw.length < 4096 ? validateTheme(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}
type Metric =
  "visit" | "module" | "tour-start" | "tour-complete" | "workflow" | "contact";
const allowed = new Set([
  "/",
  "/employees",
  "/schedule",
  "/tasks",
  "/checklists",
  "/inventory",
  "/purchasing",
  "/reports",
  "/settings",
  "check",
  "receipt",
  "transition",
]);
// An approved host integration may subscribe to this anonymous, page-local event.
export function track(event: Metric, detail?: string) {
  if (process.env.NEXT_PUBLIC_ENABLE_DEMO_METRICS !== "true") return;
  window.dispatchEvent(
    new CustomEvent("systemaura-demo-metric", {
      detail: {
        event,
        context: detail && allowed.has(detail) ? detail : undefined,
      },
    }),
  );
}
