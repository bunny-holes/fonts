<script lang="ts">
  import type { FontFamily } from "./fonts/types";

  const { font }: { font: FontFamily } = $props();
  const cssExample = $derived(
    [
      ...font.weights.map(({ file, value }) =>
        [
          "@font-face {",
          '  font-family: "' + font.family + '";',
          '  src: url("./' + file + '") format("truetype");',
          "  font-style: normal;",
          "  font-weight: " + value + ";",
          "  font-display: swap;",
          "}",
        ].join("\n"),
      ),
      ["body {", '  font-family: "' + font.family + '", ' + font.fallback + ";", "}"].join("\n"),
    ].join("\n\n"),
  );

  let copyMessage = $state("");

  async function copyCss() {
    try {
      await navigator.clipboard.writeText(cssExample);
      copyMessage = "CSS를 복사했습니다.";
    } catch {
      copyMessage = "아래 코드를 선택해 복사하세요.";
    }
  }
</script>

<section class="hero" aria-labelledby="font-name">
  <div class="intro">
    <p class="origin">
      {font.publisher} · 원본 {font.version}{font.build ? " · Build " + font.build : ""}
    </p>
    <h1 id="font-name">{font.name}</h1>
    <p class="english-name" lang="en">{font.family}</p>
    <p class="lead">{font.description}</p>
    <div class="actions">
      <a class="primary-link" href={font.archive}>공식 TTF 다운로드</a>
      {#if font.repository}
        <a class="secondary-link" href={font.repository}>GitHub 저장소</a>
      {:else}
        <a class="secondary-link" href={font.source}>공식 글꼴 소개</a>
      {/if}
    </div>
  </div>

  <figure class="specimen" id="preview">
    <a href={font.specimen} aria-label={font.name + " 굵기 견본 크게 보기"}>
      <img
        src={font.specimen}
        alt={font.name + " 원본의 " + font.weights.length + "개 굵기로 같은 문구를 표시한 견본"}
        fetchpriority="high"
        width="1000"
        height="640"
      />
    </a>
    <figcaption lang="en">
      {font.weights.map(({ label, value }) => label + " " + value).join(" · ")}
    </figcaption>
  </figure>
</section>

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
  {#if font.guides?.coverage}
    <a class="inline-link" href={font.guides.coverage}>전체 문자 범위와 서브셋별 차이</a>
  {/if}
</section>

<section id="use" class="page-section" aria-labelledby="use-title">
  <h2 id="use-title">적용 방법</h2>
  <p class="section-intro">공식 ZIP을 풀고 CSS 파일과 같은 폴더에 원본 TTF를 둡니다.</p>
  <details class="css-example">
    <summary>원본 TTF용 CSS 예제 · {font.weights.length}개 굵기</summary>
    <div class="copy-row">
      <button type="button" onclick={copyCss}>CSS 복사</button>
      <span role="status">{copyMessage}</span>
    </div>
    <pre><code>{cssExample}</code></pre>
  </details>
  {#if font.guides}
    <div class="actions">
      {#if font.guides.frameworks}
        <a class="primary-link" href={font.guides.frameworks}>프레임워크별 설치 가이드</a>
      {/if}
      {#if font.guides.release}
        <a class="secondary-link" href={font.guides.release.href}>{font.guides.release.label}</a>
      {/if}
    </div>
  {/if}
</section>
