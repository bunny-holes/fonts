<script lang="ts">
  import Check from "@lucide/svelte/icons/check";
  import Copy from "@lucide/svelte/icons/copy";
  import { onDestroy } from "svelte";

  const { label, code }: { label: string; code: string } = $props();
  let feedback = $state<{ source: string; message: string; copied: boolean }>();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let request = 0;
  let lastMessage = "";
  const current = $derived(feedback?.source === code ? feedback : undefined);

  async function copy() {
    const attempt = ++request;
    const source = code;
    let copied = false;
    try {
      await navigator.clipboard.writeText(source);
      copied = true;
    } catch {
      // The code remains selectable if clipboard access is unavailable.
    }
    if (attempt !== request) return;
    clearTimeout(timer);
    const message = copied ? "복사됨" : "복사 실패";
    lastMessage = message === lastMessage ? message + "\u00a0" : message;
    feedback = { source, message: lastMessage, copied };
    timer = setTimeout(() => (feedback = undefined), 2500);
  }

  onDestroy(() => {
    request++;
    clearTimeout(timer);
  });
</script>

<div class="flex min-w-0 flex-col overflow-hidden card border border-surface-800 bg-surface-950">
  <div class="flex items-center justify-between gap-2 border-b border-surface-800 px-3 py-1.5">
    <h3 class="text-xs font-semibold text-surface-300">{label}</h3>
    <div class="flex items-center gap-2 text-xs text-surface-400">
      <span role="status">{current?.message ?? ""}</span>
      <button
        type="button"
        class={["btn text-xs", current?.copied ? "preset-tonal-success" : "preset-tonal-surface"]}
        onclick={copy}
      >
        {#if current?.copied}
          <Check size={14} aria-hidden="true" />
        {:else}
          <Copy size={14} aria-hidden="true" />
        {/if}
        <span>복사</span><span class="sr-only"> · {label}</span>
      </button>
    </div>
  </div>
  <pre
    class="overflow-x-auto p-3 font-mono text-xs leading-relaxed wrap-anywhere whitespace-pre-wrap text-surface-100"><code
      >{code}</code
    ></pre>
</div>
