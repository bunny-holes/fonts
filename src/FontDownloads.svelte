<script lang="ts">
  import Archive from "@lucide/svelte/icons/archive";
  import Download from "@lucide/svelte/icons/download";
  import { onDestroy } from "svelte";
  import {
    downloadSize,
    publication,
    publishedFontCount,
    type DownloadKind,
  } from "./fonts/downloads";
  import type { FontFamily } from "./fonts/types";
  import { buildSelectionZip, type SelectedDownload } from "./selection-zip";

  const {
    selected,
    visibleCount,
    visibleSelected,
    toggleVisible,
    clearSelection,
  }: {
    selected: readonly FontFamily[];
    visibleCount: number;
    visibleSelected: boolean;
    toggleVisible: () => void;
    clearSelection: () => void;
  } = $props();

  const choices = [
    { kind: "webfonts", title: "웹폰트" },
    { kind: "original", title: "원본 패키지" },
  ] as const;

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
    const downloads = selection(kind);
    if (!downloads.length || active) return;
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
      const name = `bunny-holes-${kind === "original" ? "originals" : kind}-${downloads.length}.zip`;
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

<section class="bulk-downloads" aria-label="묶음 다운로드">
  <div class="bulk-row">
    <p class="bulk-count"><Archive size={18} aria-hidden="true" /> 묶음 {publishedFontCount}종</p>
    <div class="bulk-actions">
      {#each choices as { kind, title } (kind)}
        {@const builds = publication.bundles[kind]}
        {#each builds as file, index (file.url)}
          <a class="download-link" href={file.url}>
            <Download size={16} aria-hidden="true" />
            전체 {title} ZIP{builds.length > 1 ? " " + (index + 1) + "/" + builds.length : ""}
            <span class="download-size">{downloadSize(file.bytes)}</span>
          </a>
        {/each}
      {/each}
    </div>
  </div>
  <div class="bulk-row bulk-selection">
    <button class="download-link" type="button" disabled={!visibleCount} onclick={toggleVisible}>
      {visibleSelected ? "검색 결과 선택 해제" : "검색 결과 모두 선택"}
    </button>
    {#if selected.length}
      <span aria-live="polite">{selected.length}종 선택</span>
      <button type="button" class="bulk-clear" onclick={clearSelection}>선택 초기화</button>
      <div class="bulk-actions">
        {#each choices as { kind, title } (kind)}
          {@const files = selection(kind)}
          {@const all =
            files.length === publishedFontCount && publication.bundles[kind].length === 1}
          {@const bytes = files.reduce((total, { asset }) => total + asset.bytes, 0)}
          {#if all}
            <a class="download-link" href={publication.bundles[kind][0].url}>
              선택 {title} ZIP
              <span class="download-size">{downloadSize(publication.bundles[kind][0].bytes)}</span>
            </a>
          {:else}
            <button
              class="download-link"
              type="button"
              disabled={Boolean(active)}
              onclick={() => makeZip(kind)}
            >
              선택 {title} ZIP 만들기
              <span class="download-size">{downloadSize(bytes)}</span>
            </button>
          {/if}
        {/each}
      </div>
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
