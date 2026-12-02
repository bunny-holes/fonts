<script lang="ts">
  import ArrowUpRight from "@lucide/svelte/icons/arrow-up-right";
  import Download from "@lucide/svelte/icons/download";
  import RotateCcw from "@lucide/svelte/icons/rotate-ccw";
  import Search from "@lucide/svelte/icons/search";
  import Sparkles from "@lucide/svelte/icons/sparkles";
  import { untrack } from "svelte";
  import CartAddButton from "./CartAddButton.svelte";
  import {
    catalogHref,
    emptyCatalogFilters,
    kinds,
    licenses,
    scripts,
    searchFonts,
    styles,
    weights,
    type CatalogFilters,
  } from "./catalog";
  import { fontImages } from "./font-images";
  import type { FontFamily } from "./fonts/types";

  const {
    initial,
    cartIds,
    addToCart,
  }: {
    initial: CatalogFilters;
    cartIds: ReadonlySet<string>;
    addToCart: (font: FontFamily) => void;
  } = $props();
  const kindLabels = { static: "고정 굵기", variable: "가변" } as const;
  const licenseLabels: Record<string, string> = {
    "OFL-1.1": "OFL 1.1",
    publisher: "제작사 조건",
    unverified: "미확인",
  };
  let filters = $state({ ...untrack(() => initial) });
  let searchInput: HTMLInputElement;
  const results = $derived(searchFonts(filters));
  const listHref = $derived(catalogHref(filters));
  const filterWeights = $derived(
    filters.weight && !weights.includes(filters.weight)
      ? [...weights, filters.weight].sort((a, b) => a - b)
      : weights,
  );
  const hasFilters = $derived(Object.values(filters).some(Boolean));

  function updateAddress(href: string) {
    const address = new URL(href, location.href);
    if (address.href !== location.href) history.replaceState(history.state, "", address);
  }

  function resetFilters() {
    filters = { ...emptyCatalogFilters };
    searchInput.focus();
  }

  $effect(() => {
    const href = listHref;
    const timer = setTimeout(() => updateAddress(href), 180);
    return () => clearTimeout(timer);
  });
</script>

<section class="py-6 sm:py-8" aria-labelledby="directory-title">
  <div class="mb-5 flex flex-wrap items-end justify-between gap-3">
    <div>
      <h1
        id="directory-title"
        class="text-3xl font-bold tracking-tight text-surface-50 sm:text-4xl"
      >
        글꼴 찾기
      </h1>
      <p class="mt-1 text-sm text-surface-400">
        필요한 글꼴을 카트에 담아 웹폰트·npm 패키지 ZIP으로 한꺼번에 내려받으세요.
      </p>
    </div>
    <div class="flex items-center gap-2">
      <span class="badge preset-tonal-surface px-3 py-1.5 text-xs tabular-nums" role="status">
        {results.length}개 글꼴
      </span>
      {#if hasFilters}
        <button type="button" class="btn preset-tonal-surface text-xs" onclick={resetFilters}>
          <RotateCcw size={14} aria-hidden="true" />
          검색 초기화
        </button>
      {/if}
    </div>
  </div>

  <search
    aria-label="글꼴 검색 및 필터"
    class="mb-6 card border border-surface-800 bg-surface-900/70 p-3.5 sm:p-4"
  >
    <div
      class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-[minmax(0,2.2fr)_repeat(5,minmax(0,1fr))]"
    >
      <label class="col-span-2 label sm:col-span-3 lg:col-span-1">
        <span class="label-text text-xs font-medium text-surface-400">검색</span>
        <div class="relative">
          <Search
            size={16}
            class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-surface-400"
            aria-hidden="true"
          />
          <input
            bind:this={searchInput}
            id="font-query"
            name="q"
            type="search"
            class="input bg-surface-950 pl-9 text-sm"
            placeholder="이름, 제작사 또는 스타일"
            autocomplete="off"
            bind:value={filters.query}
          />
        </div>
      </label>

      <label class="label">
        <span class="label-text text-xs font-medium text-surface-400">주 문자</span>
        <select
          id="font-script"
          name="script"
          class="select bg-surface-950 text-sm"
          bind:value={filters.script}
        >
          <option value="">전체 문자</option>
          {#each scripts as script (script)}
            <option value={script}>{script}</option>
          {/each}
        </select>
      </label>

      <label class="label">
        <span class="label-text text-xs font-medium text-surface-400">스타일</span>
        <select
          id="font-style"
          name="style"
          class="select bg-surface-950 text-sm"
          bind:value={filters.style}
        >
          <option value="">전체 스타일</option>
          {#each styles as style (style)}
            <option value={style}>{style}</option>
          {/each}
        </select>
      </label>

      <label class="label">
        <span class="label-text text-xs font-medium text-surface-400">글꼴 유형</span>
        <select
          id="font-kind"
          name="kind"
          class="select bg-surface-950 text-sm"
          bind:value={filters.kind}
        >
          <option value="">전체 유형</option>
          {#each kinds as kind (kind)}
            <option value={kind}>{kindLabels[kind]}</option>
          {/each}
        </select>
      </label>

      <label class="label">
        <span class="label-text text-xs font-medium text-surface-400">굵기</span>
        <select
          id="font-weight"
          name="weight"
          class="select bg-surface-950 text-sm"
          bind:value={filters.weight}
        >
          <option value="">전체 굵기</option>
          {#each filterWeights as weight (weight)}
            <option value={weight}>{weight}</option>
          {/each}
        </select>
      </label>

      <label class="col-span-2 label sm:col-span-1">
        <span class="label-text text-xs font-medium text-surface-400">이용 조건</span>
        <select
          id="font-license"
          name="license"
          class="select bg-surface-950 text-sm"
          bind:value={filters.license}
        >
          <option value="">전체 조건</option>
          {#each licenses as license (license)}
            <option value={license}>{licenseLabels[license] ?? license}</option>
          {/each}
        </select>
      </label>
    </div>
  </search>

  {#if results.length}
    <ul class="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3" role="list">
      {#each results as font (font.id)}
        {@const inCart = cartIds.has(font.id)}
        <li class="flex">
          <article
            class={[
              "relative isolate flex w-full flex-col overflow-hidden card border bg-surface-900/75 transition-colors has-[.font-card-link:focus-visible]:outline-2 has-[.font-card-link:focus-visible]:outline-offset-2 has-[.font-card-link:focus-visible]:outline-primary-400",
              inCart
                ? "border-success-500/70 ring-1 ring-success-500/40"
                : "border-surface-800 hover:border-surface-600",
            ]}
          >
            <img
              class="block aspect-[820/270] w-full border-b border-surface-800 bg-[#1d1d1c] object-cover"
              src={fontImages.get(font.id)?.thumbnail}
              alt=""
              width="820"
              height="270"
              loading="lazy"
              decoding="async"
            />

            <div class="flex flex-1 flex-col gap-2 px-4 pt-3.5 pb-3">
              <div class="flex items-start justify-between gap-2">
                <h2 class="text-lg font-bold tracking-tight text-surface-50">
                  <a
                    class="font-card-link no-underline after:absolute after:inset-0 hover:underline focus-visible:outline-none"
                    href={catalogHref(filters, font.id)}
                    onclick={() => updateAddress(listHref)}
                  >
                    {font.name}
                  </a>
                </h2>
                {#if font.webfont?.weightRange}
                  <span class="badge shrink-0 preset-tonal-primary">
                    <Sparkles size={11} aria-hidden="true" />
                    가변
                  </span>
                {:else if font.webfont}
                  <span class="badge shrink-0 preset-tonal-surface">웹폰트</span>
                {:else if font.downloads?.original}
                  <span class="badge shrink-0 preset-tonal-surface">원본 TTF</span>
                {/if}
              </div>

              <p class="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-surface-400">
                <span>{font.publisher}</span>
                <span aria-hidden="true">·</span>
                <span>{font.script} · {font.style}</span>
              </p>
            </div>

            <footer
              class="relative z-10 mt-auto flex flex-wrap items-center gap-2 border-t border-surface-800/80 bg-surface-950/45 px-4 py-3"
            >
              {#if font.downloads}
                <CartAddButton
                  class="flex-1"
                  name={font.name}
                  added={inCart}
                  add={() => addToCart(font)}
                />
              {/if}

              {#if font.download}
                {@const page = font.download.kind === "page"}
                <a
                  class={[
                    "btn border border-surface-700 preset-tonal-surface text-sm",
                    !font.downloads && "flex-1",
                  ]}
                  href={font.download.url}
                  aria-label={(page ? "배포처 · " : "원본 · ") + font.name}
                >
                  {#if page}
                    <ArrowUpRight size={16} aria-hidden="true" />
                    <span>배포처</span>
                  {:else}
                    <Download size={16} aria-hidden="true" />
                    <span>원본</span>
                  {/if}
                </a>
              {:else if font.downloads?.webfonts}
                <a
                  class="btn border border-surface-700 preset-tonal-surface text-sm"
                  href={font.downloads.webfonts.url}
                  aria-label={"웹폰트 ZIP · " + font.name}
                >
                  <Download size={16} aria-hidden="true" />
                  <span>ZIP</span>
                </a>
              {:else if font.downloads?.original}
                <a
                  class="btn border border-surface-700 preset-tonal-surface text-sm"
                  href={font.downloads.original.url}
                  aria-label={"원본 ZIP · " + font.name}
                >
                  <Download size={16} aria-hidden="true" />
                  <span>원본</span>
                </a>
              {/if}
            </footer>
          </article>
        </li>
      {/each}
    </ul>
  {:else}
    <div
      class="flex flex-col items-center justify-center gap-3 card border border-surface-800 bg-surface-900/50 px-6 py-16 text-center"
    >
      <Search size={28} class="text-surface-500" aria-hidden="true" />
      <p class="text-sm text-surface-300">
        조건에 맞는 글꼴이 없습니다. 검색어나 필터를 바꿔 보세요.
      </p>
      {#if hasFilters}
        <button type="button" class="btn preset-tonal-primary text-sm" onclick={resetFilters}>
          <RotateCcw size={15} aria-hidden="true" />
          검색 초기화
        </button>
      {/if}
    </div>
  {/if}
</section>
