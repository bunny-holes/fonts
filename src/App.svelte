<script lang="ts">
  import FontCatalog from "./FontCatalog.svelte";
  import FontDetail from "./FontDetail.svelte";
  import { catalog, catalogHref, readCatalogFilters } from "./catalog";

  const params = new URLSearchParams(location.search);
  const font = catalog.find(({ id }) => id === params.get("font"));
  const filters = readCatalogFilters(params);
  const pageTitle = font ? font.name + " | Bunny Holes Fonts" : "글꼴 찾기 | Bunny Holes Fonts";

  if (font?.usageTerms) {
    const description = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (description) {
      description.content = [
        font.name,
        ...font.usageTerms.summary.map(({ label, value }) => label + " " + value),
      ].join(" · ");
    }
  }
</script>

<svelte:head>
  <title>{pageTitle}</title>
</svelte:head>

<header class="site-header">
  <div class="shell header-content">
    <a class="wordmark" href="./" lang="en">Bunny Holes <strong>Fonts</strong></a>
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
    <FontDetail {font} />
  {:else}
    <FontCatalog initial={filters} />
  {/if}
</main>

<footer>
  <div class="shell footer-content">
    <a class="wordmark" href="https://github.com/bunny-holes" lang="en">Bunny Holes</a>
    <div class="credit">
      {#if font}
        <a href={font.source}>{font.publisher} 공식 배포</a>
      {:else}
        <a href="https://github.com/bunny-holes/fonts">GitHub</a>
      {/if}
    </div>
  </div>
</footer>
