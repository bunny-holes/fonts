<script lang="ts">
  import { onDestroy } from "svelte";
  import { SvelteMap } from "svelte/reactivity";
  import { catalog, officialSource, usageTerms } from "./catalog";

  const requestedFont = new URLSearchParams(location.search).get("font");
  const font = catalog.find(({ id }) => id === requestedFont) ?? catalog[0];
  const displayName = font.name + " " + font.variant;
  const pageTitle = displayName + " | Bunny Holes Fonts";
  const previewFamily = font.family + " Preview";
  const fontFaces = new SvelteMap<number, FontFace>();
  const cssExample = [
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
  ].join("\n\n");

  let previewText = $state(font.sample);
  let previewSize = $state(40);
  let previewWeight = $state(500);
  let loading = $state(false);
  let loadMessage = $state("");
  let copyMessage = $state("");
  const activeFont = $derived(fontFaces.has(previewWeight));
  let disposed = false;

  async function loadFonts(event: Event & { currentTarget: HTMLInputElement }) {
    const input = event.currentTarget;
    const files = Array.from(input.files ?? []);
    if (loading || files.length === 0) return;

    input.value = "";
    loading = true;
    loadMessage = "글꼴을 읽고 있습니다.";
    let rejected = 0;

    try {
      for (const file of files) {
        const name = file.name.toLowerCase();
        const weight = font.weights.find(({ file }) => name === file.toLowerCase());
        if (!weight) {
          rejected += 1;
          continue;
        }

        try {
          const face = new FontFace(previewFamily, await file.arrayBuffer(), {
            weight: String(weight.value),
          });
          await face.load();
          if (disposed) return;

          const previous = fontFaces.get(weight.value);
          document.fonts.add(face);
          if (previous) document.fonts.delete(previous);
          fontFaces.set(weight.value, face);
        } catch {
          rejected += 1;
        }
      }
    } finally {
      if (!disposed) {
        const [firstWeight] = fontFaces.keys();
        if (!fontFaces.has(previewWeight) && firstWeight !== undefined) {
          previewWeight = firstWeight;
        }
        loadMessage = fontFaces.size + "개 굵기를 불러왔습니다.";
        if (rejected > 0) {
          loadMessage += " 파일 " + rejected + "개의 이름과 TTF 형식을 확인해 주세요.";
        }
        loading = false;
      }
    }
  }

  async function copyCss() {
    try {
      await navigator.clipboard.writeText(cssExample);
      copyMessage = "CSS를 복사했습니다.";
    } catch {
      copyMessage = "아래 코드를 선택해 복사하세요.";
    }
  }

  onDestroy(() => {
    disposed = true;
    for (const face of fontFaces.values()) document.fonts.delete(face);
  });
</script>

<svelte:head>
  <title>{pageTitle}</title>
</svelte:head>

<header class="site-header">
  <div class="shell header-content">
    <a class="wordmark" href="#top" lang="en">Bunny Holes <strong>Fonts</strong></a>
    <nav aria-label="페이지 내 이동">
      <a href="#preview">미리보기</a>
      <a href="#coverage">지원 범위</a>
      <a href="#use">적용 방법</a>
    </nav>
  </div>
</header>

<main class="shell" id="top">
  <nav class="family-nav" aria-label="아리따 글꼴 선택">
    <ul class="family-links">
      {#each catalog as family (family.id)}
        <li>
          <a href={"?font=" + family.id} aria-current={family.id === font.id ? "page" : undefined}>
            <span class="family-name">{family.name}</span>
            <span class="family-script">{family.script}</span>
          </a>
        </li>
      {/each}
    </ul>
  </nav>

  <section class="hero" aria-labelledby="font-name">
    <div class="intro">
      <p class="origin">
        아모레퍼시픽 · 원본 {font.version}{font.build ? " · Build " + font.build : ""}
      </p>
      <h1 id="font-name">{font.name}&nbsp;<span lang="en">{font.variant}</span></h1>
      <p class="english-name" lang="en">{font.family}</p>
      <p class="lead">{font.description}</p>
      <div class="actions">
        <a class="primary-link" href={font.archive}>공식 TTF 다운로드</a>
        {#if font.repository}
          <a class="secondary-link" href={font.repository}>GitHub 저장소</a>
        {:else}
          <a class="secondary-link" href={officialSource}>공식 글꼴 소개</a>
        {/if}
      </div>
    </div>

    <figure class="specimen">
      <a href={font.specimen} aria-label={displayName + " 굵기 견본 크게 보기"}>
        <img
          src={font.specimen}
          alt={displayName + " 원본의 " + font.weights.length + "개 굵기로 같은 문구를 표시한 견본"}
          width="1000"
          height="640"
        />
      </a>
      <figcaption>원본 {font.weights.length}개 굵기 견본</figcaption>
    </figure>
  </section>

  <section id="preview" class="page-section" aria-labelledby="preview-title">
    <h2 id="preview-title">직접 입력해 보기</h2>
    <div class="preview-panel">
      <div class="preview-controls">
        <div class="field">
          <label for="font-files">{displayName} TTF 선택</label>
          <input
            id="font-files"
            type="file"
            accept=".ttf,font/ttf"
            multiple
            disabled={loading}
            aria-describedby="font-file-help"
            onchange={loadFonts}
          />
          <p id="font-file-help" class="field-help">
            공식 ZIP을 푼 뒤 TTF 파일을 선택하세요. 선택한 파일은 브라우저 안에서만 읽습니다.
          </p>
          <p class="file-status" role="status">{loadMessage}</p>
        </div>

        <div class="field">
          <label for="preview-text">문구</label>
          <textarea
            id="preview-text"
            bind:value={previewText}
            maxlength="400"
            rows="3"
            lang={font.language}></textarea>
        </div>

        <div class="field">
          <label for="preview-size"
            >글자 크기 <output for="preview-size">{previewSize}px</output></label
          >
          <input id="preview-size" type="range" min="16" max="96" bind:value={previewSize} />
        </div>

        <fieldset class="weight-picker">
          <legend>굵기</legend>
          <div class="weights">
            {#each font.weights as weight (weight.value)}
              <label class="weight">
                <input
                  type="radio"
                  name="preview-weight"
                  value={weight.value}
                  bind:group={previewWeight}
                />
                <span>{weight.label} {weight.value}</span>
              </label>
            {/each}
          </div>
        </fieldset>
      </div>

      <div class="preview-surface">
        <p class="preview-status">
          {activeFont ? displayName : "시스템 글꼴"} · {previewWeight}
        </p>
        <p
          class="preview-sample"
          lang={font.language}
          style:font-family={activeFont
            ? '"' + previewFamily + '", ' + font.fallback
            : font.fallback}
          style:font-size={previewSize + "px"}
          style:font-weight={previewWeight}
        >
          {previewText || "여기에 문구를 입력해 보세요."}
        </p>
      </div>
    </div>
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
    {#if font.repository}
      <a class="inline-link" href={font.repository + "#지원-문자"}>전체 문자 범위와 서브셋별 차이</a
      >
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
    {#if font.repository}
      <div class="actions">
        <a class="primary-link" href={font.repository + "#프레임워크별-적용"}
          >프레임워크별 설치 가이드</a
        >
        <a class="secondary-link" href={font.repository + "/releases/tag/v4.0.0"}
          >4.0.0 릴리스 노트</a
        >
      </div>
    {/if}
  </section>
</main>

<footer>
  <div class="shell footer-content">
    <a class="wordmark" href="https://github.com/bunny-holes" lang="en">Bunny Holes</a>
    <div class="credit">
      <a href={officialSource}>아모레퍼시픽 공식 자료</a>
      <a href={usageTerms}>글꼴 이용조건</a>
    </div>
  </div>
</footer>
