<script lang="ts">
  import Check from "@lucide/svelte/icons/check";
  import CircleAlert from "@lucide/svelte/icons/circle-alert";
  import { onDestroy } from "svelte";
  import FontCart from "./FontCart.svelte";
  import FontCatalog from "./FontCatalog.svelte";
  import FontDetail from "./FontDetail.svelte";
  import { catalog, catalogHref, readCatalogFilters } from "./catalog";
  import { cartCapacity, readCart, saveCart } from "./font-cart";
  import type { FontFamily } from "./fonts/types";

  const params = new URLSearchParams(location.search);
  const font = catalog.find(({ id }) => id === params.get("font"));
  const filters = readCatalogFilters(params);
  const pageTitle = font ? font.name + " | Bunny Holes Fonts" : "글꼴 찾기 | Bunny Holes Fonts";

  let cart = $state.raw<FontFamily[]>(readCart() ?? []);
  const cartIds = $derived(new Set(cart.map(({ id }) => id)));
  let toast = $state<HTMLElement>();
  let notice = $state<{ message: string; added: boolean }>();
  let toastTimer: ReturnType<typeof setTimeout> | undefined;

  function updateCart(fonts: FontFamily[]) {
    cart = fonts;
    saveCart(fonts);
  }

  function showNotice(message: string, added: boolean) {
    clearTimeout(toastTimer);
    notice = { message, added };
    toast?.showPopover?.();
    toastTimer = setTimeout(() => {
      toast?.hidePopover?.();
      notice = undefined;
    }, 2800);
  }

  function addToCart(font: FontFamily) {
    if (!font.downloads || cartIds.has(font.id)) return;
    if (cart.length >= cartCapacity) {
      showNotice("카트에서 글꼴 하나를 빼고 다시 담으세요.", false);
      return;
    }
    updateCart([...cart, font]);
    showNotice(`“${font.name}” 카트에 담겼습니다.`, true);
  }

  function restoreCart(event: PageTransitionEvent) {
    if (!event.persisted) return;
    const saved = readCart();
    if (saved) cart = saved;
  }

  onDestroy(() => clearTimeout(toastTimer));

  if (font?.usageTerms) {
    const description = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (description) {
      description.content = [font.name, ...font.usageTerms.summary.map(({ text }) => text)].join(
        " · ",
      );
    }
  }
</script>

<svelte:window onpageshow={restoreCart} />

<svelte:head>
  <title>{pageTitle}</title>
</svelte:head>

<header class={["site-header", { "catalog-header": !font }]}>
  <div class="shell header-content">
    <a class="wordmark" href="./" lang="en">Bunny Holes <strong>Fonts</strong></a>
    <FontCart
      fonts={cart}
      remove={(id) => updateCart(cart.filter((font) => font.id !== id))}
      clear={() => updateCart([])}
    />
    {#if font}
      <nav aria-label="글꼴 상세 메뉴">
        <a href={catalogHref(filters)}>글꼴 목록</a>
        <a href="#preview">굵기 견본</a>
        <a href="#coverage">지원 범위</a>
      </nav>
    {/if}
  </div>
</header>

<main class="shell" id="top">
  {#if font}
    <FontDetail {font} added={cartIds.has(font.id)} add={() => addToCart(font)} />
  {:else}
    <FontCatalog initial={filters} {cartIds} {addToCart} />
  {/if}
</main>

<span class="sr-only" role="status">{notice?.message ?? ""}</span>
<div
  bind:this={toast}
  popover="manual"
  class="cart-toast"
  data-visible={notice ? "" : undefined}
  aria-hidden="true"
>
  <div class="cart-toast-content">
    {#if notice?.added}
      <Check size={18} />
    {:else}
      <CircleAlert size={18} />
    {/if}
    <span>{notice?.message}</span>
  </div>
</div>

<footer>
  <div class="shell footer-content">
    <a class="wordmark" href="https://github.com/bunny-holes" lang="en">Bunny Holes</a>
    <div class="credit">
      {#if font?.source}
        <a href={font.source}>{font.download?.provider ?? "공식"} 배포처</a>
      {:else}
        <a href="https://github.com/bunny-holes/fonts">GitHub</a>
      {/if}
    </div>
  </div>
</footer>
