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

<div class="code-block">
  <div class="code-header">
    <h3>{label}</h3>
    <div class="code-actions">
      <span role="status">{current?.message ?? ""}</span>
      <button type="button" class="download-link" onclick={copy}>
        {#if current?.copied}
          <Check size={16} aria-hidden="true" />
        {:else}
          <Copy size={16} aria-hidden="true" />
        {/if}
        복사<span class="sr-only"> · {label}</span>
      </button>
    </div>
  </div>
  <pre><code>{code}</code></pre>
</div>
