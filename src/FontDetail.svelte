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
  import { fontImages } from "./font-images";
  import { downloadSize } from "./fonts/downloads";
  import type { FontFamily, UsageTopic } from "./fonts/types";

  const { font }: { font: FontFamily } = $props();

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
</script>

<section class="hero" aria-labelledby="font-name">
  <div class="intro">
    <p class="origin">
      {font.publisher} · {font.webfont ? "웹폰트 " : ""}{font.version}{font.build
        ? " · 빌드 " + font.build
        : ""}
    </p>
    <h1 id="font-name">{font.name}</h1>
    <p class="font-info">
      {#if font.family !== font.name}<strong lang="en">{font.family}</strong>{/if}
      <span>{font.script} · {font.style}</span>
    </p>

    <div class="download-actions">
      {#if font.download}
        <a class="download-link primary-download" href={font.download.url}>
          {#if font.download.kind === "file"}
            <Download size={18} aria-hidden="true" />
            원본 다운로드
            <span class="download-size">{font.download.formats.join(" · ").toUpperCase()}</span>
          {:else}
            <ArrowUpRight size={18} aria-hidden="true" />
            공식 다운로드
          {/if}
        </a>
      {/if}
      {#if font.downloads}
        <a class="download-link" href={font.downloads.webfonts.url}>
          <Download size={18} aria-hidden="true" />
          웹폰트 ZIP
          <span class="download-size">{downloadSize(font.downloads.webfonts.bytes)}</span>
        </a>
      {/if}
      {#if font.webfont}
        <a class="download-link" href="#webfont">
          <Globe size={18} aria-hidden="true" />
          CDN CSS
        </a>
      {/if}
    </div>

    {#if font.usageTerms}
      <ul class="usage-summary" role="list" aria-label="이용 조건 요약">
        {#each font.usageTerms.summary as { topic, text, status } (topic)}
          {@const TopicIcon = topicIcons[topic]}
          <li data-topic={topic} data-status={status}>
            <TopicIcon size={18} strokeWidth={1.75} aria-hidden="true" />
            <span>{text}</span>
          </li>
        {/each}
      </ul>
    {/if}
  </div>

  <figure class="specimen" id="preview">
    <img
      src={fontImages.get(font.id)?.specimen}
      alt={font.name + " 글꼴 견본"}
      fetchpriority="high"
      width={font.webfont ? 820 : 1000}
      height={font.webfont ? 270 : 640}
    />
    <figcaption>
      <ul class="weight-list" role="list" aria-label="굵기">
        {#each font.weights as { label, value } (value)}
          <li><strong>{value}</strong> <span lang="en">{label}</span></li>
        {/each}
      </ul>
    </figcaption>
  </figure>
</section>

{#if font.webfont}
  <section id="webfont" class="detail-section webfont-section" aria-labelledby="webfont-title">
    <div class="detail-heading">
      <h2 id="webfont-title"><Globe size={20} aria-hidden="true" />웹폰트 CSS</h2>
      <p>{font.downloads ? "Bunny Holes Fonts CDN" : "jsDelivr"}</p>
    </div>
    <p class="webfont-family"><code>font-family: "{font.webfont.family}"</code></p>
    <ul class="webfont-stylesheets" role="list">
      {#each font.webfont.stylesheets as sheet (sheet.url)}
        <li>
          <a class="download-link" href={sheet.url}>
            {sheet.weight.replace(" ", "–")} CSS
            <ArrowUpRight size={15} aria-hidden="true" />
          </a>
        </li>
      {/each}
    </ul>
  </section>
{/if}

<div class="font-details">
  {#if font.usageTerms}
    <section class="detail-section" aria-labelledby="usage-title">
      <div class="detail-heading">
        <h2 id="usage-title"><Shield size={20} aria-hidden="true" />이용 제한</h2>
      </div>
      <ul class="usage-rules" role="list">
        {#each font.usageTerms.rules as { text, status } (text)}
          {@const RuleIcon = ruleIcons[status]}
          <li>
            <RuleIcon size={16} aria-hidden="true" />
            <span>{text}</span>
          </li>
        {/each}
      </ul>
      <a class="usage-reference" href={font.usageTerms.reference.href}>
        {font.usageTerms.reference.name}
        <ArrowUpRight size={15} aria-hidden="true" />
      </a>
    </section>
  {/if}

  <section id="coverage" class="detail-section" aria-labelledby="coverage-title">
    <div class="detail-heading">
      <h2 id="coverage-title"><Languages size={20} aria-hidden="true" />지원 범위</h2>
      <p>
        {font.webfont ? "공통" : "굵기당"} 코드포인트 {font.codepoints.toLocaleString("ko-KR")}개
      </p>
    </div>
    <dl class="coverage">
      {#each font.coverage as { label, detail, unsupported } (label)}
        <div>
          <dt>
            {#if unsupported}
              <Minus size={16} aria-hidden="true" />
            {:else}
              <Check size={16} aria-hidden="true" />
            {/if}
            <span>{label}</span>
          </dt>
          <dd>{detail}</dd>
        </div>
      {/each}
    </dl>
  </section>
</div>
