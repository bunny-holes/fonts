import { catalog } from "./catalog";
import type { FontFamily } from "./fonts/types";

const cartKey = "bunny-holes-fonts-cart";
const available = new Map(catalog.filter((font) => font.downloads).map((font) => [font.id, font]));

export const cartId = "font-cart";
export const cartCapacity = Math.max(0, available.size - 1);

export function readCart() {
  try {
    const saved: unknown = JSON.parse(sessionStorage.getItem(cartKey) ?? "[]");
    if (!Array.isArray(saved)) return [];
    const ids = new Set(saved.filter((id): id is string => typeof id === "string"));
    return [...ids]
      .flatMap((id) => {
        const font = available.get(id);
        return font ? [font] : [];
      })
      .slice(0, cartCapacity);
  } catch {
    return undefined;
  }
}

export function saveCart(fonts: readonly FontFamily[]) {
  try {
    sessionStorage.setItem(cartKey, JSON.stringify(fonts.map(({ id }) => id)));
  } catch {
    // The in-memory cart remains usable when browser storage is blocked.
  }
}

export function cartCommandFallback(command: "show-modal" | "close") {
  if ("commandForElement" in HTMLButtonElement.prototype) return;
  const dialog = document.querySelector<HTMLDialogElement>("#" + cartId);
  if (command === "show-modal") dialog?.showModal?.();
  else dialog?.close?.();
}
