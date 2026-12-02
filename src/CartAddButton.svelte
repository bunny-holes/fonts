<script lang="ts">
  import Check from "@lucide/svelte/icons/check";
  import ShoppingCart from "@lucide/svelte/icons/shopping-cart";
  import { cartCommandFallback, cartId } from "./font-cart";

  const { name, added, add }: { name: string; added: boolean; add: () => void } = $props();
  const label = $derived(added ? "카트 보기" : "카트에 담기");
</script>

<button
  class="download-link cart-add"
  type="button"
  data-in-cart={added ? "" : undefined}
  aria-label={label + " · " + name}
  aria-haspopup={added ? "dialog" : undefined}
  commandfor={added ? cartId : undefined}
  command={added ? "show-modal" : undefined}
  onclick={added ? () => cartCommandFallback("show-modal") : add}
>
  {#if added}
    <Check size={16} aria-hidden="true" />
  {:else}
    <ShoppingCart size={16} aria-hidden="true" />
  {/if}
  {label}
</button>
