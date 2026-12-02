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

  function selectMethod(next: "app" | "cdn", tab?: HTMLElement) {
    method = next;
    tab?.scrollIntoView({
      block: "nearest",
      inline: "nearest",
      container: "nearest",
    } as ScrollIntoViewOptions);
  }

  function syncBeforeMatch(node: HTMLElement, next: "app" | "cdn") {
    const handleBeforeMatch = () => {
      method = next;
    };
    node.addEventListener("beforematch", handleBeforeMatch);
    return {
      destroy() {
        node.removeEventListener("beforematch", handleBeforeMatch);
      },
    };
  }
</script>

{#snippet weightPicker()}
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
{/snippet}

{#snippet cdnPanelContent()}
  {@render weightPicker()}

  {#if sheets.length}
    <div class="grid grid-cols-1 gap-3 md:grid-cols-2">
      <CopyCode
        label="HTML <head>"
        code={sheets.map(({ url }) => '<link rel="stylesheet" href="' + url + '" />').join("\n")}
      />
      <CopyCode label="전역 CSS" code={css} />
    </div>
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
  {:else}
    <p class="text-sm text-surface-400" role="status">적용할 굵기를 선택하세요.</p>
  {/if}
{/snippet}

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

  {#if hasNpm}
    <div class="flex flex-col gap-5">
      <div
        class="webfont-tablist gap-1 border-b border-surface-800"
        role="tablist"
        aria-label="웹폰트 적용 방식"
        {...{ focusgroup: "tablist nomemory" }}
      >
        <button
          id="webfont-tab-app"
          type="button"
          role="tab"
          aria-selected={method === "app"}
          class="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-t-base px-4 py-2.5 text-sm font-semibold whitespace-nowrap text-surface-400 transition-colors hover:text-surface-100"
          onclick={(e) => selectMethod("app", e.currentTarget)}
          onfocus={(e) => selectMethod("app", e.currentTarget)}
          {...method === "app" ? { focusgroupstart: "" } : {}}
        >
          <Package size={16} aria-hidden="true" />
          앱에 설치
        </button>
        <button
          id="webfont-tab-cdn"
          type="button"
          role="tab"
          aria-selected={method === "cdn"}
          class="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-t-base px-4 py-2.5 text-sm font-semibold whitespace-nowrap text-surface-400 transition-colors hover:text-surface-100"
          onclick={(e) => selectMethod("cdn", e.currentTarget)}
          onfocus={(e) => selectMethod("cdn", e.currentTarget)}
          {...method === "cdn" ? { focusgroupstart: "" } : {}}
        >
          <Globe size={16} aria-hidden="true" />
          CDN
        </button>
      </div>

      <div class="grid">
        <div
          class="col-start-1 row-start-1 min-w-0"
          role="tabpanel"
          aria-labelledby="webfont-tab-app"
          hidden={method === "app" ? undefined : ("until-found" as unknown as boolean)}
          use:syncBeforeMatch={"app"}
        >
          <div class="flex flex-col gap-5">
            <div class="flex flex-wrap items-end gap-4">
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

              {@render weightPicker()}
            </div>

            {#if sheets.length && webfont.package}
              <div class="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
                <CopyCode
                  label="설치 명령"
                  code={packageManagers[manager] + " " + webfont.package}
                />
                {#if importCode}
                  <CopyCode label="앱 진입 파일" code={importCode} />
                {/if}
                <CopyCode label="전역 CSS" code={css} />
              </div>
            {:else}
              <p class="text-sm text-surface-400" role="status">적용할 굵기를 선택하세요.</p>
            {/if}
          </div>
        </div>

        <div
          class="col-start-1 row-start-1 min-w-0"
          role="tabpanel"
          aria-labelledby="webfont-tab-cdn"
          hidden={method === "cdn" ? undefined : ("until-found" as unknown as boolean)}
          use:syncBeforeMatch={"cdn"}
        >
          <div class="flex flex-col gap-5">
            {@render cdnPanelContent()}
          </div>
        </div>
      </div>
    </div>
  {:else}
    {@render cdnPanelContent()}
  {/if}
</section>
