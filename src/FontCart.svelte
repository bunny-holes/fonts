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
    const buttons = dialog.querySelectorAll<HTMLButtonElement>(".cart-item button");
    (buttons[index] ?? buttons[index - 1] ?? closeButton)?.focus();
  }

  async function clearCart() {
    clear();
    await tick();
    closeButton?.focus();
  }
</script>

<button
  class="download-link cart-trigger"
  type="button"
  commandfor={cartId}
  command="show-modal"
  aria-haspopup="dialog"
  aria-label={"카트 " + fonts.length + "종"}
  onclick={() => cartCommandFallback("show-modal")}
>
  <ShoppingCart size={18} aria-hidden="true" />
  카트 <span class="cart-count">{fonts.length}</span>
</button>

<dialog
  bind:this={dialog}
  id={cartId}
  class="font-cart"
  aria-labelledby="cart-title"
  closedby="any"
>
  <div class="cart-heading">
    <h1 id="cart-title">카트</h1>
    <span class="cart-total" role="status">{fonts.length}종</span>
    <button
      bind:this={closeButton}
      class="download-link cart-icon-button"
      type="button"
      aria-label="카트 닫기"
      commandfor={cartId}
      command="close"
      onclick={() => cartCommandFallback("close")}
    >
      <X size={20} aria-hidden="true" />
    </button>
  </div>

  <div class="cart-content">
    {#if fonts.length}
      <ul class="cart-list" role="list">
        {#each fonts as font, index (font.id)}
          <li class="cart-item">
            <div>
              <strong>{font.name}</strong>
              <span>{font.publisher}</span>
            </div>
            <button
              class="download-link cart-icon-button"
              type="button"
              aria-label={"카트에서 빼기 · " + font.name}
              title="카트에서 빼기"
              onclick={() => removeFont(font.id, index)}
            >
              <Trash2 size={17} aria-hidden="true" />
            </button>
          </li>
        {/each}
      </ul>
    {:else}
      <p class="cart-empty">카트가 비어 있습니다.</p>
    {/if}
  </div>

  {#if fonts.length}
    <div class="cart-footer">
      <button class="bulk-clear" type="button" onclick={clearCart}>카트 비우기</button>
      <FontDownloads selected={fonts} />
    </div>
  {/if}
</dialog>
