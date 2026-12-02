<script lang="ts">
  import Download from "@lucide/svelte/icons/download";
  import { onDestroy } from "svelte";
  import { downloadSize, type DownloadKind } from "./fonts/downloads";
  import type { FontFamily } from "./fonts/types";
  import { buildSelectionZip, type SelectedDownload } from "./selection-zip";

  const {
    selected,
    downloadableCount,
    visibleCount,
    visibleSelected,
    toggleVisible,
    clearSelection,
  }: {
    selected: readonly FontFamily[];
    downloadableCount: number;
    visibleCount: number;
    visibleSelected: boolean;
    toggleVisible: () => void;
    clearSelection: () => void;
  } = $props();

  const choices = [
    { kind: "webfonts", title: "웹폰트" },
    { kind: "npm", title: "npm 패키지" },
  ] as const;

  const allSelected = $derived(selected.length > 0 && selected.length === downloadableCount);

  let active = $state<AbortController>();
  let progress = $state({ completed: 0, total: 0 });
  let prepared = $state<{
    url: string;
    name: string;
    bytes: number;
    exported: boolean;
    remove?: () => Promise<void>;
  }>();
  let failure = $state<{ message: string; downloads: SelectedDownload[] }>();
  let announcement = $state("");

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

  async function makeZip(kind: DownloadKind) {
    if (!selected.length || allSelected || active) return;
    const downloads = selection(kind);
    const controller = new AbortController();
    active = controller;
    releasePrepared();
    failure = undefined;
    progress = { completed: 0, total: downloads.length };
    announcement = "선택한 글꼴의 ZIP을 만드는 중입니다.";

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
        url: URL.createObjectURL(blob),
        name,
        bytes: blob.size,
        exported: false,
        remove,
      };
      announcement = `${downloads.length}종의 ZIP을 저장할 수 있습니다.`;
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
      active = undefined;
    }
  }

  onDestroy(() => {
    active?.abort();
    releasePrepared();
  });
</script>

<section class="bulk-downloads" aria-label="선택 다운로드">
  <div class="bulk-row bulk-selection">
    <button class="download-link" type="button" disabled={!visibleCount} onclick={toggleVisible}>
      {visibleSelected ? "검색 결과 선택 해제" : "검색 결과 모두 선택"}
    </button>
    <span aria-live="polite">
      {#if selected.length}
        {selected.length}종 선택{allSelected ? " · 한 종 이상 선택 해제하세요." : ""}
      {/if}
    </span>
    {#if selected.length}
      <button type="button" class="bulk-clear" onclick={clearSelection}>선택 초기화</button>
      {#if !allSelected}
        <div class="bulk-actions">
          {#each choices as { kind, title } (kind)}
            {@const bytes = selection(kind).reduce((total, { asset }) => total + asset.bytes, 0)}
            <button
              class="download-link"
              type="button"
              disabled={Boolean(active)}
              onclick={() => makeZip(kind)}
            >
              선택 {title} ZIP 만들기
              <span class="download-size">{downloadSize(bytes)}</span>
            </button>
          {/each}
        </div>
      {/if}
    {/if}
  </div>
  <p class="sr-only" role="status">{announcement}</p>
  {#if active}
    <div class="bulk-row bulk-progress">
      <progress aria-label="ZIP 만들기" max={progress.total} value={progress.completed}></progress>
      <span>{progress.completed}/{progress.total}종</span>
      <button class="bulk-clear" type="button" onclick={() => active?.abort()}>취소</button>
    </div>
  {/if}
  {#if prepared}
    <div class="bulk-row bulk-progress">
      <a
        class="download-link"
        href={prepared.url}
        download={prepared.name}
        onclick={() => {
          if (prepared) prepared.exported = true;
        }}
      >
        <Download size={16} aria-hidden="true" />
        ZIP 저장
        <span class="download-size">{downloadSize(prepared.bytes)}</span>
      </a>
      <button class="bulk-clear" type="button" onclick={releasePrepared}>닫기</button>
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
