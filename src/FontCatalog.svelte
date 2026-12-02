<script lang="ts">
  import ArrowUpRight from "@lucide/svelte/icons/arrow-up-right";
  import Download from "@lucide/svelte/icons/download";
  import { untrack } from "svelte";
  import { SvelteSet } from "svelte/reactivity";
  import FontDownloads from "./FontDownloads.svelte";
  import {
    catalog,
    catalogHref,
    scripts,
    searchFonts,
    styles,
    type CatalogFilters,
  } from "./catalog";
  import { fontImages } from "./font-images";

  const { initial }: { initial: CatalogFilters } = $props();
  const downloadable = catalog.filter((font) => font.downloads);
  let filters = $state({ ...untrack(() => initial) });
  let searchInput: HTMLInputElement;
  const selectedIds = new SvelteSet<string>();
  const results = $derived(searchFonts(filters));
  const visible = $derived(results.filter((font) => font.downloads));
  const selected = $derived(downloadable.filter(({ id }) => selectedIds.has(id)));
  const visibleSelected = $derived(
    visible.length > 0 && visible.every(({ id }) => selectedIds.has(id)),
  );
  const listHref = $derived(catalogHref(filters));
  const hasFilters = $derived(Boolean(filters.query || filters.script || filters.style));

  function updateAddress(href: string) {
    const address = new URL(href, location.href);
    if (address.href !== location.href) history.replaceState(history.state, "", address);
  }

  function resetFilters() {
    filters = { query: "", script: "", style: "" };
    searchInput.focus();
  }

  function select(id: string, checked: boolean) {
    if (checked) selectedIds.add(id);
    else selectedIds.delete(id);
  }

  function toggleVisible() {
    const checked = !visibleSelected;
    for (const { id } of visible) select(id, checked);
  }

  $effect(() => {
    const href = listHref;
    const timer = setTimeout(() => updateAddress(href), 180);
    return () => clearTimeout(timer);
  });
</script>

<section class="directory" aria-labelledby="directory-title">
  <h1 id="directory-title">글꼴 찾기</h1>
  <search class="filters" aria-label="글꼴 검색 및 필터">
    <div class="search-field">
      <label for="font-query">검색</label>
      <input
        bind:this={searchInput}
        id="font-query"
        type="search"
        placeholder="이름, 제작사 또는 스타일"
        autocomplete="off"
        bind:value={filters.query}
      />
    </div>
    <div class="search-field">
      <label for="font-script">주 문자</label>
      <select id="font-script" bind:value={filters.script}>
        <option value="">전체 문자</option>
        {#each scripts as script (script)}
          <option value={script}>{script}</option>
        {/each}
      </select>
    </div>
    <div class="search-field">
      <label for="font-style">스타일</label>
      <select id="font-style" bind:value={filters.style}>
        <option value="">전체 스타일</option>
        {#each styles as style (style)}
          <option value={style}>{style}</option>
        {/each}
      </select>
    </div>
  </search>

  <FontDownloads
    {selected}
    downloadableCount={downloadable.length}
    visibleCount={visible.length}
    {visibleSelected}
    {toggleVisible}
    clearSelection={() => selectedIds.clear()}
  />

  <div class="catalog-status">
    <p role="status">{results.length}개 글꼴</p>
    {#if hasFilters}
      <button type="button" onclick={resetFilters}>검색 초기화</button>
    {/if}
  </div>

  {#if results.length}
    <ul class="font-grid">
      {#each results as font (font.id)}
        <li>
          <article class="font-card">
            <img
              src={fontImages.get(font.id)?.thumbnail}
              alt=""
              width="820"
              height="270"
              loading="lazy"
              decoding="async"
            />
            <h2>
              <a
                class="font-card-link"
                href={catalogHref(filters, font.id)}
                onclick={() => updateAddress(listHref)}>{font.name}</a
              >
            </h2>
            <p>
              <span>{font.publisher}</span>
              <span>{font.script} · {font.style}</span>
              {#if font.webfont}<span>웹폰트</span>{/if}
            </p>
            <footer>
              {#if font.downloads}
                <label class="card-select">
                  <input
                    type="checkbox"
                    aria-label={font.name + " 선택"}
                    checked={selectedIds.has(font.id)}
                    onchange={(event) => select(font.id, event.currentTarget.checked)}
                  />
                </label>
              {/if}
              {#if font.download}
                {@const page = font.download.kind === "page"}
                <a
                  class="download-link"
                  href={font.download.url}
                  aria-label={(page ? "배포처 · " : "원본 · ") + font.name}
                >
                  {#if page}
                    <ArrowUpRight size={16} aria-hidden="true" />
                    배포처
                  {:else}
                    <Download size={16} aria-hidden="true" />
                    원본
                  {/if}
                </a>
              {:else if font.downloads}
                <a
                  class="download-link"
                  href={font.downloads.webfonts.url}
                  aria-label={"웹폰트 ZIP · " + font.name}
                >
                  <Download size={16} aria-hidden="true" />
                  웹폰트 ZIP
                </a>
              {/if}
            </footer>
          </article>
        </li>
      {/each}
    </ul>
  {:else}
    <p class="empty-results">조건에 맞는 글꼴이 없습니다. 검색어나 필터를 바꿔 보세요.</p>
  {/if}
</section>
