<script lang="ts">
  import Archive from "@lucide/svelte/icons/archive";
  import Download from "@lucide/svelte/icons/download";
  import Package from "@lucide/svelte/icons/package";
  import RotateCcw from "@lucide/svelte/icons/rotate-ccw";
  import TriangleAlert from "@lucide/svelte/icons/triangle-alert";
  import X from "@lucide/svelte/icons/x";
  import { tick } from "svelte";
  import { cartCapacity } from "./font-cart";
  import { downloadSize } from "./fonts/downloads";
  import type { FontFamily } from "./fonts/types";
  import { buildSelectionZip, type SelectedDownload } from "./selection-zip";

  const { selected }: { selected: readonly FontFamily[] } = $props();

  interface ZipChoice {
    id: "bundle" | "npm";
    title: string;
    slug: string;
    primary: boolean;
    downloads: SelectedDownload[];
  }

  const canPrepare = $derived(selected.length > 0 && selected.length <= cartCapacity);

  const choices = $derived.by<ZipChoice[]>(() => {
    const bundle: SelectedDownload[] = selected.flatMap(({ id, version, source, downloads }) => {
      if (downloads?.webfonts) {
        return [{ id, version, source, kind: "webfonts", asset: downloads.webfonts }];
      }
      if (downloads?.original) {
        return [{ id, version, source, kind: "original", asset: downloads.original }];
      }
      return [];
    });
    const npm: SelectedDownload[] = selected.flatMap(({ id, version, source, downloads }) =>
      downloads?.npm ? [{ id, version, source, kind: "npm", asset: downloads.npm }] : [],
    );
    const hasWebfonts = bundle.some(({ kind }) => kind === "webfonts");
    const hasOriginals = bundle.some(({ kind }) => kind === "original");

    const list: ZipChoice[] = [];
    if (bundle.length) {
      const title =
        hasWebfonts && hasOriginals ? "선택 글꼴" : hasWebfonts ? "웹폰트" : "원본 폰트";
      const slug =
        hasWebfonts && hasOriginals ? "fonts" : hasWebfonts ? "webfonts" : "original-fonts";
      list.push({ id: "bundle", title, slug, primary: true, downloads: bundle });
    }
    if (npm.length) {
      const title = npm.length < selected.length ? `npm 패키지 (${npm.length}종)` : "npm 패키지";
      list.push({ id: "npm", title, slug: "npm-packages", primary: false, downloads: npm });
    }
    return list;
  });

  let active = $state<{ controller: AbortController; choice: ZipChoice }>();
  let progress = $state({ completed: 0, total: 0 });
  let prepared = $state<{
    choice: ZipChoice;
    url: string;
    name: string;
    bytes: number;
    exported: boolean;
    remove?: () => Promise<void>;
  }>();
  let failure = $state<{ message: string; downloads: SelectedDownload[] }>();
  let announcement = $state("");
  let section = $state<HTMLElement>();
  let saveLink = $state<HTMLAnchorElement>();
  let cancelButton = $state<HTMLButtonElement>();

  function releasePrepared() {
    if (!prepared) return;
    URL.revokeObjectURL(prepared.url);
    if (!prepared.exported) void prepared.remove?.();
    prepared = undefined;
  }

  async function makeZip(choice: ZipChoice, trigger: HTMLButtonElement) {
    if (!canPrepare || active || !choice.downloads.length) return;
    const { downloads, title, slug } = choice;
    const controller = new AbortController();
    active = { controller, choice };
    failure = undefined;
    progress = { completed: 0, total: downloads.length };
    announcement = title + " ZIP을 만드는 중입니다.";

    try {
      const { blob, remove } = await buildSelectionZip(
        downloads,
        controller.signal,
        (completed) => {
          progress = { completed, total: downloads.length };
        },
      );
      if (controller.signal.aborted) {
        await remove?.();
        return;
      }
      const name = `bunny-holes-${slug}-${downloads.length}.zip`;
      prepared = {
        choice,
        url: URL.createObjectURL(blob),
        name,
        bytes: blob.size,
        exported: false,
        remove,
      };
      announcement = `${downloads.length}종의 ${title} ZIP이 준비됐습니다.`;
    } catch (error) {
      if (controller.signal.aborted) {
        announcement = "ZIP 만들기를 취소했습니다.";
      } else {
        const message =
          error instanceof Error && error.message ? error.message : "ZIP을 만들지 못했습니다.";
        failure = { message, downloads };
        announcement = "선택한 ZIP을 만들지 못했습니다.";
      }
    } finally {
      const restoreFocus =
        document.activeElement === cancelButton || (prepared && document.activeElement === trigger);
      active = undefined;
      if (restoreFocus) {
        await tick();
        if (document.activeElement === document.body) {
          (saveLink ?? trigger).focus({ preventScroll: true });
        }
      }
    }
  }

  async function chooseZipAgain() {
    releasePrepared();
    announcement = "";
    await tick();
    section?.querySelector<HTMLButtonElement>("[data-zip-action]")?.focus();
  }

  $effect(() => {
    if (!selected.length) return;
    return () => {
      active?.controller.abort();
      releasePrepared();
      failure = undefined;
      announcement = "";
    };
  });
</script>

<section bind:this={section} class="flex w-full flex-col gap-2.5 text-sm" aria-label="ZIP 다운로드">
  {#if prepared}
    <div class="flex flex-col gap-2">
      <a
        bind:this={saveLink}
        class="btn w-full preset-filled-success-500 font-semibold"
        href={prepared.url}
        download={prepared.name}
        onclick={() => {
          if (prepared) prepared.exported = true;
        }}
      >
        <Download size={16} aria-hidden="true" />
        <span>{prepared.choice.title} ZIP 저장</span>
        <span class="text-xs tabular-nums opacity-85">{downloadSize(prepared.bytes)}</span>
      </a>
      <button
        class="btn w-full preset-tonal-surface text-xs"
        type="button"
        onclick={chooseZipAgain}
      >
        <RotateCcw size={14} aria-hidden="true" />
        다른 ZIP 만들기
      </button>
    </div>
  {:else if canPrepare}
    <div class="flex flex-col gap-2">
      {#each choices as choice (choice.id)}
        {@const bytes = choice.downloads.reduce((total, { asset }) => total + asset.bytes, 0)}
        <button
          data-zip-action=""
          class={[
            "btn w-full justify-between font-semibold",
            choice.primary
              ? "preset-filled-primary-500"
              : "border border-surface-700 preset-tonal-surface",
            active && "pointer-events-none opacity-55",
          ]}
          type="button"
          aria-disabled={Boolean(active)}
          onclick={(event) => makeZip(choice, event.currentTarget)}
        >
          <span class="inline-flex items-center gap-2">
            {#if choice.id === "bundle"}
              <Archive size={16} aria-hidden="true" />
            {:else}
              <Package size={16} aria-hidden="true" />
            {/if}
            <span>{choice.title} ZIP 만들기</span>
          </span>
          <span class="text-xs font-normal tabular-nums opacity-80">{downloadSize(bytes)}</span>
        </button>
      {/each}
    </div>
  {/if}

  <span class="sr-only" role="status">{announcement}</span>

  {#if active}
    <div class="flex flex-col gap-2 card border border-surface-700 bg-surface-950 p-3">
      <div class="flex items-center justify-between gap-2 text-xs text-surface-300">
        <span id="zip-progress-label">{active.choice.title} ZIP 만드는 중</span>
        <span class="tabular-nums">{progress.completed}/{progress.total}종</span>
      </div>
      <progress
        class="progress"
        aria-labelledby="zip-progress-label"
        max={progress.total}
        value={progress.completed}
      ></progress>
      <button
        bind:this={cancelButton}
        class="btn preset-tonal-surface text-xs"
        type="button"
        onclick={() => active?.controller.abort()}
      >
        <X size={14} aria-hidden="true" />
        취소
      </button>
    </div>
  {/if}

  {#if failure}
    <div
      class="max-h-48 overflow-y-auto card border border-error-500/40 bg-error-950/50 p-3 text-xs text-error-200"
    >
      <p class="flex items-center gap-1.5 font-semibold">
        <TriangleAlert size={15} aria-hidden="true" />
        <span>{failure.message}</span>
      </p>
      <ul class="mt-2 list-disc space-y-1 pl-5">
        {#each failure.downloads as { asset } (asset.url)}
          <li>
            <a class="underline hover:text-surface-50" href={asset.url}>{asset.name}</a>
          </li>
        {/each}
      </ul>
    </div>
  {/if}
</section>
