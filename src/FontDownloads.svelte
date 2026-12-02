<script lang="ts">
  import Download from "@lucide/svelte/icons/download";
  import { tick } from "svelte";
  import { downloadSize, type DownloadKind } from "./fonts/downloads";
  import type { FontFamily } from "./fonts/types";
  import { buildSelectionZip, type SelectedDownload } from "./selection-zip";

  const {
    selected,
    downloadableCount,
    visibleCount,
    visibleSelectionLabel,
    toggleVisible,
    clearSelection,
  }: {
    selected: readonly FontFamily[];
    downloadableCount: number;
    visibleCount: number;
    visibleSelectionLabel: string;
    toggleVisible: () => void;
    clearSelection: () => void;
  } = $props();

  const choices = [
    { kind: "webfonts", title: "웹폰트" },
    { kind: "npm", title: "npm 패키지" },
  ] as const;

  type ZipChoice = (typeof choices)[number];
  const canPrepare = $derived(selected.length > 0 && selected.length < downloadableCount);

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
    section?.querySelector<HTMLButtonElement>(".bulk-actions button")?.focus();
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

{#if visibleCount || selected.length}
  <section
    bind:this={section}
    class={["bulk-downloads", { "has-selection": selected.length > 0 }]}
    aria-label="선택 다운로드"
  >
    <div class="bulk-row bulk-selection">
      <span aria-live="polite">
        {#if selected.length}
          <strong>{selected.length}종 선택</strong>
          {#if selected.length === downloadableCount - 1}
            · 다른 글꼴을 고르려면 한 종을 해제하세요.
          {/if}
        {:else}
          ZIP으로 받을 글꼴을 고르세요.
        {/if}
      </span>
      {#if visibleSelectionLabel}
        <button class="bulk-clear" type="button" onclick={toggleVisible}>
          {visibleSelectionLabel}
        </button>
      {/if}
      {#if selected.length}
        <button type="button" class="bulk-clear" onclick={clearSelection}>선택 초기화</button>
      {/if}
    </div>
    {#if prepared}
      <div class="bulk-actions">
        <a
          bind:this={saveLink}
          class="download-link bulk-primary"
          href={prepared.url}
          download={prepared.name}
          onclick={() => {
            if (prepared) prepared.exported = true;
          }}
        >
          <Download size={16} aria-hidden="true" />
          {prepared.choice.title} ZIP 저장
          <span class="download-size">{downloadSize(prepared.bytes)}</span>
        </a>
        <button class="bulk-clear" type="button" onclick={chooseZipAgain}>다른 ZIP 만들기</button>
      </div>
    {:else if canPrepare}
      <div class="bulk-actions">
        {#each choices as choice (choice.kind)}
          {@const bytes = selection(choice.kind).reduce(
            (total, { asset }) => total + asset.bytes,
            0,
          )}
          <button
            class={["download-link", { "bulk-primary": choice.kind === "webfonts" }]}
            type="button"
            aria-disabled={Boolean(active)}
            onclick={(event) => makeZip(choice, event.currentTarget)}
          >
            {choice.title} ZIP 만들기
            <span class="download-size">{downloadSize(bytes)}</span>
          </button>
        {/each}
      </div>
    {/if}
    <span class="sr-only" role="status">{announcement}</span>
    {#if active}
      <div class="bulk-row bulk-progress">
        <span id="zip-progress-label">{active.choice.title} ZIP 만드는 중</span>
        <progress
          aria-labelledby="zip-progress-label"
          max={progress.total}
          value={progress.completed}
        ></progress>
        <span>{progress.completed}/{progress.total}종</span>
        <button
          bind:this={cancelButton}
          class="bulk-clear"
          type="button"
          onclick={() => active?.controller.abort()}
        >
          취소
        </button>
      </div>
    {/if}
    {#if failure}
      <div class="bulk-problem">
        <p>{failure.message}</p>
        <ul>
          {#each failure.downloads as { asset } (asset.url)}
            <li><a href={asset.url}>{asset.name}</a></li>
          {/each}
        </ul>
      </div>
    {/if}
  </section>
{/if}
