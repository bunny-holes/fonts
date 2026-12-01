<script lang="ts">
  import Ban from "@lucide/svelte/icons/ban";
  import CircleQuestionMark from "@lucide/svelte/icons/circle-question-mark";
  import LockKeyhole from "@lucide/svelte/icons/lock-keyhole";
  import TriangleExclamationPoint from "@lucide/svelte/icons/triangle-exclamation-point";
  import type { FontFamily } from "./fonts/types";

  const { font }: { font: FontFamily } = $props();

  const usageIcons = {
    conditional: TriangleExclamationPoint,
    prohibited: Ban,
    required: LockKeyhole,
    unverified: CircleQuestionMark,
  };
</script>

<section class="hero" aria-labelledby="font-name">
  <div class="intro">
    <p class="origin">
      {font.publisher} · 원본 {font.version}{font.build ? " · Build " + font.build : ""}
    </p>
    <h1 id="font-name">{font.name}</h1>
    <p class="english-name" lang="en">{font.family}</p>
    <p class="lead">{font.description}</p>
    {#if font.usageTerms}
      <dl class="usage-summary" aria-label="글꼴 이용조건 요약">
        {#each font.usageTerms.summary as { label, value, status } (label)}
          {@const StatusIcon = usageIcons[status]}
          <div>
            <dt>
              <StatusIcon class="usage-symbol" size={22} strokeWidth={1.8} aria-hidden="true" />
              <span>{label}</span>
            </dt>
            <dd>
              <span>{value}</span>
            </dd>
          </div>
        {/each}
      </dl>
      {#if font.usageTerms.highlightedRestriction}
        <p class="usage-restriction">{font.usageTerms.highlightedRestriction}</p>
      {/if}
    {/if}
    <a class="download-link" href={font.archive}>공식 TTF 다운로드</a>
  </div>

  <figure class="specimen" id="preview">
    <img
      src={font.specimen}
      alt={font.name + " 원본의 " + font.weights.length + "개 굵기로 같은 문구를 표시한 견본"}
      fetchpriority="high"
      width="1000"
      height="640"
    />
    <figcaption lang="en">
      {font.weights.map(({ label, value }) => label + " " + value).join(" · ")}
    </figcaption>
  </figure>
</section>

{#if font.usageTerms}
  <section class="page-section usage-terms" aria-labelledby="usage-title">
    <h2 id="usage-title">이용조건</h2>
    <ul>
      {#each font.usageTerms.rules as rule (rule)}
        <li>{rule}</li>
      {/each}
    </ul>
    <a class="inline-link" href={font.usageTerms.reference.href}>{font.usageTerms.reference.name}</a
    >
  </section>
{/if}

<section id="coverage" class="page-section" aria-labelledby="coverage-title">
  <h2 id="coverage-title">지원 범위</h2>
  <p class="section-intro">
    원본 TTF {font.weights.length}개 굵기에서 각각 {font.codepoints}개 코드포인트를 확인했습니다.
  </p>
  <dl class="coverage">
    {#each font.coverage as range (range.label)}
      <div>
        <dt>{range.label}</dt>
        <dd>{range.detail}</dd>
      </div>
    {/each}
  </dl>
  {#if font.coverageGuide}
    <a class="inline-link" href={font.coverageGuide}>전체 지원 문자</a>
  {/if}
</section>
