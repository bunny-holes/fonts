<script lang="ts">
  import ArrowUpRight from "@lucide/svelte/icons/arrow-up-right";
  import Ban from "@lucide/svelte/icons/ban";
  import BriefcaseBusiness from "@lucide/svelte/icons/briefcase-business";
  import Check from "@lucide/svelte/icons/check";
  import CircleQuestionMark from "@lucide/svelte/icons/circle-question-mark";
  import Copyright from "@lucide/svelte/icons/copyright";
  import Download from "@lucide/svelte/icons/download";
  import FilePenLine from "@lucide/svelte/icons/file-pen-line";
  import Globe from "@lucide/svelte/icons/globe";
  import Languages from "@lucide/svelte/icons/languages";
  import LockKeyhole from "@lucide/svelte/icons/lock-keyhole";
  import Minus from "@lucide/svelte/icons/minus";
  import Shield from "@lucide/svelte/icons/shield";
  import Tag from "@lucide/svelte/icons/tag";
  import CartAddButton from "./CartAddButton.svelte";
  import FontWebfont from "./FontWebfont.svelte";
  import { describeWeight, fontDetailSummary, fontSpec } from "./catalog";
  import { fontImages } from "./font-images";
  import { downloadSize } from "./fonts/downloads";
  import type { FontFamily, UsageTopic } from "./fonts/types";

  const {
    font,
    added,
    add,
  }: {
    font: FontFamily;
    added: boolean;
    add: () => void;
  } = $props();

  const topicIcons = {
    commercial: BriefcaseBusiness,
    modification: FilePenLine,
    sale: Tag,
    copyright: Copyright,
    unverified: CircleQuestionMark,
  } satisfies Record<UsageTopic, typeof BriefcaseBusiness>;

  const ruleIcons = {
    prohibited: Ban,
    required: LockKeyhole,
  };

  const spec = $derived(fontSpec(font));
  const detailSummary = $derived(fontDetailSummary(font));
  const weightGuides = $derived(
    font.weights.map(({ value, label }) => describeWeight(value, label)),
  );
</script>

<section
  class="grid items-center gap-8 py-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:py-10"
  aria-labelledby="font-name"
>
  <div class="flex flex-col gap-4">
    <div class="flex flex-wrap items-center gap-2 text-xs font-medium text-surface-400">
      <span class="badge preset-tonal-surface">{font.publisher}</span>
      <span
        >{font.webfont ? "웹폰트 " : ""}{font.version}{font.build
          ? " · 빌드 " + font.build
          : ""}</span
      >
    </div>

    <div>
      <h1 id="font-name" class="text-3xl font-extrabold tracking-tight text-surface-50 sm:text-5xl">
        {font.name}
      </h1>
      <p class="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm text-surface-400">
        {#if font.family !== font.name}
          <strong class="font-semibold text-surface-200" lang="en">{font.family}</strong>
        {/if}
        <span>{font.script} · {font.style}</span>
      </p>
      <div class="mt-3 flex flex-wrap items-center gap-1.5">
        <span
          class={[
            "badge tabular-nums",
            spec.variable ? "preset-tonal-primary" : "preset-tonal-surface",
          ]}
        >
          {spec.weightSummary}
        </span>
        {#if spec.dynamicSubset}
          <span class="badge preset-tonal-primary">WOFF2 · 동적 서브셋</span>
        {/if}
        {#each spec.desktopFormats as fmt (fmt)}
          <span class="badge border border-surface-700 preset-tonal-surface">
            {spec.dynamicSubset ? fmt : `${fmt} 원본`}
          </span>
        {/each}
      </div>
      <p class="mt-3 text-sm leading-relaxed text-surface-300">{detailSummary}</p>
    </div>

    <div class="flex flex-wrap items-center gap-2.5 pt-1">
      {#if font.downloads}
        <CartAddButton name={font.name} {added} {add} />
      {/if}
      {#if font.download}
        <a
          class={[
            "btn text-sm font-semibold",
            font.downloads
              ? "border border-surface-700 preset-tonal-surface"
              : "preset-filled-primary-500",
          ]}
          href={font.download.url}
        >
          {#if font.download.kind === "file"}
            <Download size={17} aria-hidden="true" />
            <span>원본 다운로드</span>
            <span class="text-xs opacity-75">{font.download.formats.join(" · ").toUpperCase()}</span
            >
          {:else}
            <ArrowUpRight size={17} aria-hidden="true" />
            <span>공식 다운로드</span>
          {/if}
        </a>
      {/if}
      {#if font.downloads?.webfonts}
        <a
          class="btn border border-surface-700 preset-tonal-surface text-sm"
          href={font.downloads.webfonts.url}
        >
          <Download size={17} aria-hidden="true" />
          <span>웹폰트 ZIP</span>
          <span class="text-xs tabular-nums opacity-75">
            {downloadSize(font.downloads.webfonts.bytes)}
          </span>
        </a>
      {/if}
      {#if font.webfont}
        <a class="btn border border-surface-700 preset-tonal-surface text-sm" href="#webfont">
          <Globe size={17} aria-hidden="true" />
          <span>웹폰트 적용</span>
        </a>
      {/if}
    </div>

    {#if font.usageTerms}
      <ul
        class="mt-1 flex flex-wrap gap-x-4 gap-y-2 card border border-surface-800 bg-surface-900/60 p-4 text-xs text-surface-300"
        role="list"
        aria-label="이용 조건 요약"
      >
        {#each font.usageTerms.summary as { topic, text, status } (topic)}
          {@const TopicIcon = topicIcons[topic]}
          <li
            class={[
              "flex items-center gap-2",
              topic === "commercial" && "basis-full text-sm font-semibold text-surface-50",
            ]}
            data-topic={topic}
            data-status={status}
          >
            <TopicIcon
              size={16}
              class={status === "conditional"
                ? "text-warning-400"
                : status === "prohibited"
                  ? "text-error-400"
                  : status === "allowed"
                    ? "text-success-400"
                    : "text-surface-400"}
              aria-hidden="true"
            />
            <span>{text}</span>
          </li>
        {/each}
      </ul>
    {/if}
  </div>

  <figure class="overflow-hidden card border border-surface-800 bg-surface-900/60 p-3" id="preview">
    <img
      class="block w-full rounded-base border border-surface-800 bg-[#1d1d1c]"
      src={fontImages.get(font.id)?.specimen}
      alt={font.name + " 글꼴 견본"}
      fetchpriority="high"
      width={font.webfont ? 820 : 1000}
      height={font.webfont ? 270 : 640}
    />
    <figcaption class="mt-3 flex flex-col gap-2.5">
      <div class="flex flex-wrap items-center justify-between gap-2 text-xs text-surface-400">
        <span class="font-semibold text-surface-200">지원 굵기 안내</span>
        {#if font.webfont?.weightRange}
          {@const { min, max } = font.webfont.weightRange}
          <span class="badge preset-tonal-primary tabular-nums">
            가변 {min}–{max} · 연속 조절
          </span>
        {:else}
          <span class="tabular-nums">고정 {weightGuides.length}종</span>
        {/if}
      </div>
      <dl
        class="divide-y divide-surface-800/80 rounded-base border border-surface-800 bg-surface-950/60 px-3 text-xs"
      >
        {#each weightGuides as guide (guide.value)}
          <div class="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 py-2">
            <dt class="flex items-baseline gap-2 tabular-nums">
              <strong class="font-bold text-surface-50">{guide.value}</strong>
              <span class="font-medium text-primary-300" lang="en">{guide.label}</span>
              <span class="text-surface-400">({guide.ko})</span>
            </dt>
            <dd class="text-surface-400">{guide.description}</dd>
          </div>
        {/each}
      </dl>
    </figcaption>
  </figure>
</section>

{#if font.webfont}
  <FontWebfont webfont={font.webfont} style={font.style} />
{/if}

<div class="grid gap-6 pb-10 lg:grid-cols-2">
  {#if font.usageTerms}
    <section
      class="flex flex-col gap-4 card border border-surface-800 bg-surface-900/60 p-5"
      aria-labelledby="usage-title"
    >
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h2 id="usage-title" class="flex items-center gap-2 text-lg font-bold text-surface-50">
          <Shield size={19} class="text-primary-400" aria-hidden="true" />
          이용 제한
        </h2>
      </div>
      <ul class="flex flex-col gap-2.5 text-sm text-surface-300" role="list">
        {#each font.usageTerms.rules as { text, status } (text)}
          {@const RuleIcon = ruleIcons[status]}
          <li class="flex items-start gap-2.5">
            <RuleIcon
              size={16}
              class={[
                "mt-0.5 shrink-0",
                status === "prohibited" ? "text-error-400" : "text-warning-400",
              ]}
              aria-hidden="true"
            />
            <span>{text}</span>
          </li>
        {/each}
      </ul>
      <div class="mt-auto pt-1">
        <a
          class="inline-flex min-h-11 items-center gap-1.5 text-xs font-medium text-primary-300 no-underline hover:underline"
          href={font.usageTerms.reference.href}
        >
          {font.usageTerms.reference.name}
          <ArrowUpRight size={14} aria-hidden="true" />
        </a>
      </div>
    </section>
  {/if}

  <section
    id="coverage"
    class={[
      "flex flex-col gap-4 card border border-surface-800 bg-surface-900/60 p-5",
      !font.usageTerms && "lg:col-span-2",
    ]}
    aria-labelledby="coverage-title"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h2 id="coverage-title" class="flex items-center gap-2 text-lg font-bold text-surface-50">
        <Languages size={19} class="text-primary-400" aria-hidden="true" />
        지원 범위
      </h2>
      <span class="badge preset-tonal-surface tabular-nums">
        {font.webfont ? "공통" : "굵기당"} 코드포인트 {font.codepoints.toLocaleString("ko-KR")}개
      </span>
    </div>
    <dl class="divide-y divide-surface-800 text-sm">
      {#each font.coverage as { label, detail, unsupported } (label)}
        <div class="grid grid-cols-1 gap-1 py-2.5 sm:grid-cols-[minmax(0,11rem)_1fr] sm:gap-3">
          <dt class="flex items-center gap-2 font-semibold text-surface-100">
            {#if unsupported}
              <Minus size={15} class="text-surface-500" aria-hidden="true" />
            {:else}
              <Check size={15} class="text-success-400" aria-hidden="true" />
            {/if}
            <span>{label}</span>
          </dt>
          <dd class="text-surface-400">{detail}</dd>
        </div>
      {/each}
    </dl>
  </section>
</div>
