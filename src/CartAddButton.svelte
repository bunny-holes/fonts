<script lang="ts">
  import Check from "@lucide/svelte/icons/check";
  import ShoppingCart from "@lucide/svelte/icons/shopping-cart";
  import { cartCommandFallback, cartId } from "./font-cart";

  const {
    name,
    added,
    add,
    class: className = "",
  }: {
    name: string;
    added: boolean;
    add: () => void;
    class?: string;
  } = $props();
</script>

{#if added}
  <button
    class={[
      "btn border border-success-500/40 preset-tonal-success text-sm font-semibold",
      className,
    ]}
    type="button"
    data-in-cart=""
    aria-label={"카트 보기 · " + name}
    aria-haspopup="dialog"
    commandfor={cartId}
    command="show-modal"
    onclick={() => cartCommandFallback("show-modal")}
  >
    <Check size={16} aria-hidden="true" />
    <span>카트 보기</span>
  </button>
{:else}
  <button
    class={["btn preset-filled-primary-500 text-sm font-semibold", className]}
    type="button"
    aria-label={"카트에 담기 · " + name}
    onclick={add}
  >
    <ShoppingCart size={16} aria-hidden="true" />
    <span>카트에 담기</span>
  </button>
{/if}
