<script lang="ts">
  import ArrowUpRight from "@lucide/svelte/icons/arrow-up-right";
  import Globe from "@lucide/svelte/icons/globe";
  import Package from "@lucide/svelte/icons/package";
  import { untrack } from "svelte";
  import CopyCode from "./CopyCode.svelte";
  import { describeWeight } from "./catalog";
  import type { WebFont } from "./fonts/types";

  const { webfont, style }: { webfont: WebFont; style: string } = $props();
  const packageManagers = {
    npm: "npm install",
    pnpm: "pnpm add",
    Yarn: "yarn add",
    Bun: "bun add",
    "Vite+ (vp)": "vp add",
  } as const;
  const hasNpm = $derived(Boolean(webfont.package));
  const fallbacks: Record<string, string> = { 명조: "serif", 고정폭: "monospace" };
  let method = $state<"app" | "cdn">(untrack(() => (webfont.package ? "app" : "cdn")));
  let manager = $state<keyof typeof packageManagers>("npm");
  let selectedWeights = $state(
    untrack(() => (webfont.weightRange ? [] : [String(nearestRegular(webfont.stylesheets))])),
  );

  const sheets = $derived(
    webfont.weightRange
      ? webfont.stylesheets
      : webfont.stylesheets.filter(({ weight }) => selectedWeights.includes(weight)),
  );
  const importCode = $derived(
    [
      ...new Set(
        sheets.flatMap(({ importPath }) => (importPath ? ['import "' + importPath + '";'] : [])),
      ),
    ].join("\n"),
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

<section
  id="webfont"
  class="mb-6 flex flex-col gap-5 card border border-surface-800 bg-surface-900/60 p-5"
  aria-labelledby="webfont-title"
>
  <div class="flex flex-wrap items-center justify-between gap-2">
    <h2 id="webfont-title" class="flex items-center gap-2 text-lg font-bold text-surface-50">
      <Globe size={19} class="text-primary-400" aria-hidden="true" />
      웹폰트 적용
    </h2>
    <span class="badge preset-tonal-surface">WOFF2 · unicode-range</span>
  </div>

  <div class="flex flex-wrap items-end gap-4">
    {#if hasNpm}
      <fieldset class="flex flex-col gap-1.5">
        <legend class="text-xs font-medium text-surface-400">적용 방식</legend>
        <div class="flex flex-wrap gap-2">
          <label
            class={[
              "btn cursor-pointer text-sm",
              method === "app"
                ? "preset-filled-primary-500"
                : "border border-surface-700 preset-tonal-surface",
            ]}
          >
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
          <label
            class={[
              "btn cursor-pointer text-sm",
              method === "cdn"
                ? "preset-filled-primary-500"
                : "border border-surface-700 preset-tonal-surface",
            ]}
          >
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
    {/if}

    {#if hasNpm && method === "app"}
      <label class="label w-40">
        <span class="label-text text-xs font-medium text-surface-400">패키지 관리자</span>
        <select
          id="package-manager"
          name="package-manager"
          class="select bg-surface-950 text-sm"
          bind:value={manager}
        >
          {#each Object.keys(packageManagers) as managerName (managerName)}
            <option value={managerName}>{managerName}</option>
          {/each}
        </select>
      </label>
    {/if}

    {#if !webfont.weightRange && webfont.stylesheets.length > 1}
      <fieldset class="flex flex-col gap-1.5 tabular-nums">
        <legend class="text-xs font-medium text-surface-400">적용할 굵기</legend>
        <div class="flex flex-wrap gap-1.5">
          {#each webfont.stylesheets as { weight } (weight)}
            {@const checked = selectedWeights.includes(weight)}
            {@const guide = describeWeight(Number(weight))}
            <label
              class={[
                "btn min-w-12 cursor-pointer gap-1.5 px-3 text-sm",
                checked
                  ? "preset-filled-primary-500"
                  : "border border-surface-700 preset-tonal-surface",
              ]}
            >
              <input class="sr-only" type="checkbox" value={weight} bind:group={selectedWeights} />
              <span class="font-semibold">{weight}</span>
              <span class="text-xs opacity-80" lang="en">{guide.label}</span>
            </label>
          {/each}
        </div>
      </fieldset>
    {/if}
  </div>

  {#if sheets.length}
    <div class="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
      {#if hasNpm && method === "app" && webfont.package}
        <CopyCode label="설치 명령" code={packageManagers[manager] + " " + webfont.package} />
        {#if importCode}
          <CopyCode label="앱 진입 파일" code={importCode} />
        {/if}
      {:else}
        <CopyCode
          label="HTML <head>"
          code={sheets.map(({ url }) => '<link rel="stylesheet" href="' + url + '" />').join("\n")}
        />
      {/if}
      <CopyCode label="전역 CSS" code={css} />
    </div>
    {#if !hasNpm || method === "cdn"}
      <ul class="flex flex-wrap gap-3 text-xs" role="list">
        {#each sheets as { weight, url } (url)}
          <li>
            <a
              class="inline-flex min-h-11 items-center gap-1 text-primary-300 no-underline hover:underline"
              href={url}
            >
              {weight.replace(" ", "–")} CSS 열기
              <ArrowUpRight size={14} aria-hidden="true" />
            </a>
          </li>
        {/each}
      </ul>
    {/if}
  {:else}
    <p class="text-sm text-surface-400" role="status">적용할 굵기를 선택하세요.</p>
  {/if}
</section>
