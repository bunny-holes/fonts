<script lang="ts">
  import Archive from "@lucide/svelte/icons/archive";
  import Download from "@lucide/svelte/icons/download";
  import Package from "@lucide/svelte/icons/package";
  import RotateCcw from "@lucide/svelte/icons/rotate-ccw";
  import TriangleAlert from "@lucide/svelte/icons/triangle-alert";
  import X from "@lucide/svelte/icons/x";
  import { tick } from "svelte";
  import { cartCapacity } from "./font-cart";
  import { downloadSize, type DownloadKind } from "./fonts/downloads";
  import type { FontFamily } from "./fonts/types";
  import { buildSelectionZip, type SelectedDownload } from "./selection-zip";

  const { selected }: { selected: readonly FontFamily[] } = $props();

  const choices = [
    { kind: "webfonts", title: "웹폰트" },
    { kind: "npm", title: "npm 패키지" },
  ] as const;

  type ZipChoice = (typeof choices)[number];
  const canPrepare = $derived(selected.length > 0 && selected.length <= cartCapacity);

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

  function selection(kind: DownloadKind) {
    return selected.flatMap(({ id, version, source, downloads }) =>
      downloads ? [{ id, version, source, asset: downloads[kind] }] : [],
    );
  }

  async function makeZip(choice: ZipChoice, trigger: HTMLButtonElement) {
    if (!canPrepare || active) return;
    const { kind, title } = choice;
    const downloads = selection(kind);
    const controller = new AbortController();
    active = { controller, choice };
    failure = undefined;
    progress = { completed: 0, total: downloads.length };
    announcement = title + " ZIP을 만드는 중입니다.";

    try {
      const { blob, remove } = await buildSelectionZip(
        downloads,
        kind,
        controller.signal,
        (completed) => {
          progress = { completed, total: downloads.length };
        },
      );
      if (controller.signal.aborted) {
        await remove?.();
        return;
      }
      const name = `bunny-holes-${kind === "npm" ? "npm-packages" : kind}-${downloads.length}.zip`;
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
      {#each choices as choice (choice.kind)}
        {@const bytes = selection(choice.kind).reduce((total, { asset }) => total + asset.bytes, 0)}
        <button
          data-zip-action=""
          class={[
            "btn w-full justify-between font-semibold",
            choice.kind === "webfonts"
              ? "preset-filled-primary-500"
              : "border border-surface-700 preset-tonal-surface",
            active && "pointer-events-none opacity-55",
          ]}
          type="button"
          aria-disabled={Boolean(active)}
          onclick={(event) => makeZip(choice, event.currentTarget)}
        >
          <span class="inline-flex items-center gap-2">
            {#if choice.kind === "webfonts"}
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
