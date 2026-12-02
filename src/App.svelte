<script lang="ts">
  import ArrowLeft from "@lucide/svelte/icons/arrow-left";
  import ArrowUpRight from "@lucide/svelte/icons/arrow-up-right";
  import Check from "@lucide/svelte/icons/check";
  import CircleAlert from "@lucide/svelte/icons/circle-alert";
  import Type from "@lucide/svelte/icons/type";
  import X from "@lucide/svelte/icons/x";
  import { onDestroy } from "svelte";
  import FontCart from "./FontCart.svelte";
  import FontCatalog from "./FontCatalog.svelte";
  import FontDetail from "./FontDetail.svelte";
  import { catalog, catalogHref, readCatalogFilters, readCatalogPage } from "./catalog";
  import { cartCapacity, readCart, saveCart } from "./font-cart";
  import type { FontFamily } from "./fonts/types";

  const params = new URLSearchParams(location.search);
  const font = catalog.find(({ id }) => id === params.get("font"));
  const filters = readCatalogFilters(params);
  const initialPage = readCatalogPage(params);
  const pageTitle = font ? font.name + " | Bunny Holes Fonts" : "글꼴 찾기 | Bunny Holes Fonts";

  let cart = $state.raw<FontFamily[]>(readCart() ?? []);
  const cartIds = $derived(new Set(cart.map(({ id }) => id)));
  let toast = $state<HTMLElement>();
  let notice = $state<{ message: string; added: boolean }>();
  let liveAnnouncement = $state("");
  let toastTimer: ReturnType<typeof setTimeout> | undefined;
  let toastPaused = false;

  function updateCart(fonts: FontFamily[]) {
    cart = fonts;
    saveCart(fonts);
  }

  function scheduleToastHide() {
    clearTimeout(toastTimer);
    if (toastPaused) return;
    toastTimer = setTimeout(() => hideNotice(), 3200);
  }

  function hideNotice() {
    clearTimeout(toastTimer);
    toast?.hidePopover?.();
    notice = undefined;
  }

  function announce(message: string) {
    const doc = document as Document & { ariaNotify?: (text: string) => void };
    if (typeof doc.ariaNotify === "function") {
      doc.ariaNotify(message);
    } else {
      liveAnnouncement = "";
      queueMicrotask(() => {
        liveAnnouncement = message;
      });
    }
  }

  function showNotice(message: string, added: boolean) {
    if (document.querySelector("dialog[open]")) return;
    notice = { message, added };
    announce(message);
    toast?.showPopover?.();
    scheduleToastHide();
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

<header class="sticky top-0 z-20 border-b border-surface-800 bg-surface-950/90 backdrop-blur-md">
  <div
    class="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2.5 sm:px-6"
  >
    <a
      class="inline-flex min-h-11 items-center gap-2.5 text-base font-semibold tracking-tight text-surface-50 no-underline transition-colors hover:text-primary-300"
      href="./"
      lang="en"
    >
      <span
        class="inline-flex size-8 items-center justify-center rounded-base bg-primary-500/15 text-primary-400 ring-1 ring-primary-500/30"
      >
        <Type size={18} aria-hidden="true" />
      </span>
      <span>Bunny Holes <strong class="font-medium text-surface-400">Fonts</strong></span>
    </a>

    <div class="flex flex-wrap items-center gap-2 sm:gap-3">
      {#if font}
        <nav aria-label="글꼴 상세 메뉴" class="flex flex-wrap items-center gap-1 text-sm">
          <a class="btn preset-tonal-surface text-sm" href={catalogHref(filters)}>
            <ArrowLeft size={16} aria-hidden="true" />
            글꼴 목록
          </a>
          <a
            class="hidden min-h-11 items-center rounded-base px-3 text-surface-300 no-underline hover:bg-surface-900 hover:text-surface-50 sm:inline-flex"
            href="#preview"
          >
            굵기 견본
          </a>
          <a
            class="hidden min-h-11 items-center rounded-base px-3 text-surface-300 no-underline hover:bg-surface-900 hover:text-surface-50 sm:inline-flex"
            href="#coverage"
          >
            지원 범위
          </a>
        </nav>
      {/if}

      <FontCart
        fonts={cart}
        remove={(id) => updateCart(cart.filter((item) => item.id !== id))}
        clear={() => updateCart([])}
      />
    </div>
  </div>
</header>

<main class="mx-auto w-full max-w-6xl px-4 sm:px-6" id="top">
  {#if font}
    <FontDetail {font} added={cartIds.has(font.id)} add={() => addToCart(font)} />
  {:else}
    <FontCatalog initial={filters} {initialPage} {cartIds} {addToCart} />
  {/if}
</main>

<div role="region" aria-label="알림">
  <span class="sr-only" role="status" aria-live="polite">{liveAnnouncement}</span>
  <div
    bind:this={toast}
    id="cart-toast"
    role="group"
    aria-label="카트 알림"
    popover="manual"
    data-toast=""
    class="fixed inset-x-4 top-auto bottom-4 z-50 mx-auto my-0 w-fit max-w-[calc(100%-2rem)] card border border-surface-700 bg-surface-900 p-0 text-surface-50 shadow-2xl"
    onmouseenter={() => {
      toastPaused = true;
      clearTimeout(toastTimer);
    }}
    onmouseleave={() => {
      toastPaused = false;
      if (notice) scheduleToastHide();
    }}
    onfocusin={() => {
      toastPaused = true;
      clearTimeout(toastTimer);
    }}
    onfocusout={() => {
      toastPaused = false;
      if (notice) scheduleToastHide();
    }}
  >
    {#if notice}
      <div class="flex items-center gap-3 py-2 pr-2 pl-3.5 text-sm">
        {#if notice.added}
          <span
            class="inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-success-500/20 text-success-400"
          >
            <Check size={15} aria-hidden="true" />
          </span>
        {:else}
          <span
            class="inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-warning-500/20 text-warning-400"
          >
            <CircleAlert size={15} aria-hidden="true" />
          </span>
        {/if}
        <span class="wrap-anywhere">{notice.message}</span>
        <button
          type="button"
          class="btn-icon min-h-8 min-w-8 preset-tonal-surface p-1.5"
          aria-label="알림 닫기"
          popovertarget="cart-toast"
          popovertargetaction="hide"
          onclick={hideNotice}
        >
          <X size={15} aria-hidden="true" />
        </button>
      </div>
    {/if}
  </div>
</div>

<footer class="border-t border-surface-800 bg-surface-950">
  <div
    class="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4 text-sm text-surface-400 sm:px-6"
  >
    <a
      class="inline-flex min-h-11 items-center gap-2 font-semibold text-surface-200 no-underline hover:text-surface-50"
      href="https://github.com/bunny-holes"
      lang="en"
    >
      Bunny Holes
    </a>
    <div class="flex items-center gap-4">
      {#if font?.source}
        <a
          class="inline-flex min-h-11 items-center gap-1.5 text-surface-300 no-underline hover:text-surface-50 hover:underline"
          href={font.source}
        >
          {font.download?.provider ?? "공식"} 배포처
          <ArrowUpRight size={15} aria-hidden="true" />
        </a>
      {:else}
        <a
          class="inline-flex min-h-11 items-center gap-1.5 text-surface-300 no-underline hover:text-surface-50 hover:underline"
          href="https://github.com/bunny-holes/fonts"
        >
          GitHub
          <ArrowUpRight size={15} aria-hidden="true" />
        </a>
      {/if}
    </div>
  </div>
</footer>
