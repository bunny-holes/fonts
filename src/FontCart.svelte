<script lang="ts">
  import ShoppingCart from "@lucide/svelte/icons/shopping-cart";
  import Trash2 from "@lucide/svelte/icons/trash-2";
  import X from "@lucide/svelte/icons/x";
  import { tick } from "svelte";
  import FontDownloads from "./FontDownloads.svelte";
  import { cartCommandFallback, cartId } from "./font-cart";
  import type { FontFamily } from "./fonts/types";

  const {
    fonts,
    remove,
    clear,
  }: {
    fonts: readonly FontFamily[];
    remove: (id: string) => void;
    clear: () => void;
  } = $props();

  let dialog = $state<HTMLDialogElement>();
  let closeButton = $state<HTMLButtonElement>();

  async function removeFont(id: string, index: number) {
    remove(id);
    await tick();
    if (!dialog?.open) return;
    const buttons = dialog.querySelectorAll<HTMLButtonElement>("[data-cart-remove]");
    (buttons[index] ?? buttons[index - 1] ?? closeButton)?.focus();
  }

  async function clearCart() {
    clear();
    await tick();
    closeButton?.focus();
  }
</script>

<button
  class={[
    "btn text-sm font-semibold",
    fonts.length > 0
      ? "preset-filled-primary-500"
      : "border border-surface-700 preset-tonal-surface",
  ]}
  type="button"
  commandfor={cartId}
  command="show-modal"
  aria-haspopup="dialog"
  aria-label={"카트 " + fonts.length + "종"}
  onclick={() => cartCommandFallback("show-modal")}
>
  <ShoppingCart size={18} aria-hidden="true" />
  <span>카트</span>
  <span
    class={[
      "badge tabular-nums",
      fonts.length > 0
        ? "bg-surface-950/25 text-primary-contrast-500"
        : "preset-filled-surface-800-200",
    ]}
  >
    {fonts.length}
  </span>
</button>

<dialog
  bind:this={dialog}
  id={cartId}
  class="fixed dialog right-0 m-0 max-h-none gap-0 border-l border-surface-800 bg-surface-950 p-0 text-surface-50 animate-dialog shadow-2xl [--dialog-height:100dvh] [--dialog-left:auto] [--dialog-max-width:none] [--dialog-radius:0] [--dialog-top:0] [--dialog-translate:none] [--dialog-width:min(100%,28rem)]"
  aria-labelledby="cart-title"
  closedby="any"
>
  <header class="flex items-center gap-2.5 border-b border-surface-800 px-4 py-3">
    <ShoppingCart size={20} class="text-primary-400" aria-hidden="true" />
    <h2 id="cart-title" class="text-lg font-bold tracking-tight">카트</h2>
    <span class="badge preset-tonal-primary tabular-nums" role="status">{fonts.length}종</span>
    <button
      bind:this={closeButton}
      class="ml-auto btn-icon preset-tonal-surface"
      type="button"
      aria-label="카트 닫기"
      commandfor={cartId}
      command="close"
      onclick={() => cartCommandFallback("close")}
    >
      <X size={18} aria-hidden="true" />
    </button>
  </header>

  <article class="flex-1 overflow-y-auto overscroll-contain px-4 py-2">
    {#if fonts.length}
      <ul class="divide-y divide-surface-800" role="list">
        {#each fonts as font, index (font.id)}
          <li class="flex items-center justify-between gap-3 py-3">
            <div class="min-w-0">
              <div class="flex items-center gap-2">
                <p class="truncate font-semibold text-surface-50">{font.name}</p>
                <span class="badge shrink-0 preset-tonal-surface">
                  {font.downloads?.webfonts ? "WOFF2 동적 서브셋" : "TTF 원본"}
                </span>
              </div>
              <p class="truncate text-xs text-surface-400">
                {font.publisher} · {font.style}
              </p>
            </div>
            <button
              data-cart-remove=""
              class="btn-icon preset-tonal-surface text-surface-300 hover:preset-tonal-error"
              type="button"
              aria-label={"카트에서 빼기 · " + font.name}
              title="카트에서 빼기"
              onclick={() => removeFont(font.id, index)}
            >
              <Trash2 size={16} aria-hidden="true" />
            </button>
          </li>
        {/each}
      </ul>
    {:else}
      <div class="flex flex-col items-center justify-center gap-3 py-16 text-center">
        <span
          class="inline-flex size-12 items-center justify-center rounded-full bg-surface-900 text-surface-500 ring-1 ring-surface-800"
        >
          <ShoppingCart size={22} aria-hidden="true" />
        </span>
        <p class="text-sm font-medium text-surface-200">카트가 비어 있습니다.</p>
        <p class="max-w-xs text-xs text-surface-400">
          목록이나 상세 화면에서 <strong>카트에 담기</strong>를 누르면 여러 글꼴을 한꺼번에 ZIP으로
          내려받을 수 있습니다.
        </p>
      </div>
    {/if}
  </article>

  {#if fonts.length}
    <footer
      class="flex flex-col gap-3 border-t border-surface-800 bg-surface-900/90 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
    >
      <FontDownloads selected={fonts} />
      <button
        class="btn w-full preset-tonal-surface text-sm text-surface-300"
        type="button"
        onclick={clearCart}
      >
        <Trash2 size={15} aria-hidden="true" />
        카트 비우기
      </button>
    </footer>
  {/if}
</dialog>
