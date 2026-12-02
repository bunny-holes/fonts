<script lang="ts">
  import ArrowUpRight from "@lucide/svelte/icons/arrow-up-right";
  import Globe from "@lucide/svelte/icons/globe";
  import Package from "@lucide/svelte/icons/package";
  import { untrack } from "svelte";
  import CopyCode from "./CopyCode.svelte";
  import type { WebFont } from "./fonts/types";

  const { webfont, style }: { webfont: WebFont; style: string } = $props();
  const packageManagers = {
    npm: "npm install",
    pnpm: "pnpm add",
    Yarn: "yarn add",
    Bun: "bun add",
    "Vite+ (vp)": "vp add",
  } as const;
  const fallbacks: Record<string, string> = { 명조: "serif", 고정폭: "monospace" };
  let method = $state<"app" | "cdn">("app");
  let manager = $state<keyof typeof packageManagers>("npm");
  let selectedWeights = $state(
    untrack(() => (webfont.weightRange ? [] : [String(nearestRegular(webfont.stylesheets))])),
  );

  const sheets = $derived(
    webfont.weightRange
      ? webfont.stylesheets
      : webfont.stylesheets.filter(({ weight }) => selectedWeights.includes(weight)),
  );
  const defaultWeight = $derived(
    webfont.weightRange
      ? Math.min(webfont.weightRange.max, Math.max(webfont.weightRange.min, 400))
      : nearestRegular(sheets),
  );
  const css = $derived(
    'body {\n  font-family: "' +
      webfont.family +
      '", ' +
      (fallbacks[style] ?? "sans-serif") +
      ";\n  font-weight: " +
      defaultWeight +
      ";\n}",
  );

  function nearestRegular(sheets: WebFont["stylesheets"]) {
    const weights = sheets.map(({ weight }) => Number(weight));
    weights.sort((a, b) => Math.abs(a - 400) - Math.abs(b - 400));
    return weights[0] ?? 400;
  }
</script>

<section id="webfont" class="detail-section webfont-section" aria-labelledby="webfont-title">
  <div class="detail-heading">
    <h2 id="webfont-title"><Globe size={20} aria-hidden="true" />웹폰트 적용</h2>
    <p>WOFF2 · <code>unicode-range</code></p>
  </div>

  <div class="install-controls">
    <fieldset class="install-field">
      <legend>적용 방식</legend>
      <div class="install-options">
        <label>
          <input
            class="sr-only"
            type="radio"
            name="install-method"
            value="app"
            bind:group={method}
          />
          <Package size={16} aria-hidden="true" />
          앱에 설치
        </label>
        <label>
          <input
            class="sr-only"
            type="radio"
            name="install-method"
            value="cdn"
            bind:group={method}
          />
          <Globe size={16} aria-hidden="true" />
          CDN
        </label>
      </div>
    </fieldset>

    {#if method === "app"}
      <div class="search-field package-manager">
        <label for="package-manager">패키지 관리자</label>
        <select id="package-manager" name="package-manager" bind:value={manager}>
          {#each Object.keys(packageManagers) as managerName (managerName)}
            <option value={managerName}>{managerName}</option>
          {/each}
        </select>
      </div>
    {/if}

    {#if !webfont.weightRange && webfont.stylesheets.length > 1}
      <fieldset class="install-field install-weights">
        <legend>적용할 굵기</legend>
        <div class="install-options">
          {#each webfont.stylesheets as { weight } (weight)}
            <label>
              <input class="sr-only" type="checkbox" value={weight} bind:group={selectedWeights} />
              {weight}
            </label>
          {/each}
        </div>
      </fieldset>
    {/if}
  </div>

  {#if sheets.length}
    <div class="install-code">
      {#if method === "app"}
        <CopyCode label="설치 명령" code={packageManagers[manager] + " " + webfont.package} />
        <CopyCode
          label="앱 진입 파일"
          code={sheets.map(({ importPath }) => 'import "' + importPath + '";').join("\n")}
        />
      {:else}
        <CopyCode
          label="HTML <head>"
          code={sheets.map(({ url }) => '<link rel="stylesheet" href="' + url + '" />').join("\n")}
        />
      {/if}
      <CopyCode label="전역 CSS" code={css} />
    </div>
    {#if method === "cdn"}
      <ul class="webfont-stylesheets" role="list">
        {#each sheets as { weight, url } (url)}
          <li>
            <a class="usage-reference" href={url}>
              {weight.replace(" ", "–")} CSS 열기
              <ArrowUpRight size={15} aria-hidden="true" />
            </a>
          </li>
        {/each}
      </ul>
    {/if}
  {:else}
    <p class="install-hint" role="status">적용할 굵기를 선택하세요.</p>
  {/if}
</section>
