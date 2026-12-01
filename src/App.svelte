<script lang="ts">
  import { onDestroy } from "svelte";
  import { SvelteMap } from "svelte/reactivity";
  import aritaSpecimen from "./assets/arita-dotum-kr.png";

  const repository = "https://github.com/bunny-holes/arita-dotum-kr";
  const source = "https://www.apgroup.com/int/ko/about-us/visual-identity/arita-typeface/arita-typeface.html";
  const original = "https://www.apgroup.com/int/ko/resource/attach/dam/about-us/visual-identity/Arita_Dotum_KR.zip";
  const usageTerms = "https://gongu.copyright.or.kr/gongu/bbs/B0000018/list.do?bbsSeCd=04&menuNo=200196";
  const weights = [
    { label: "Thin", value: 250 },
    { label: "Light", value: 300 },
    { label: "Medium", value: 500 },
    { label: "SemiBold", value: 600 },
    { label: "Bold", value: 700 },
  ] as const;

  type FontWeight = (typeof weights)[number]["value"];

  const previewFamily = "Arita Dotum KR Preview";
  const fontFaces = new SvelteMap<FontWeight, FontFace>();
  const defaultText = "품격 있는 말씨를 나누다.\nArita Dotum KR · ₩ 0123456789";
  let previewText = $state(defaultText);
  let previewSize = $state(40);
  let previewWeight = $state<FontWeight>(500);
  let loading = $state(false);
  let loadMessage = $state("");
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
        const weight = weights.find(
          ({ label }) => name === "aritadotumkr-" + label.toLowerCase() + ".ttf",
        );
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

  onDestroy(() => {
    disposed = true;
    for (const face of fontFaces.values()) document.fonts.delete(face);
  });
</script>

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
  <section class="hero" aria-labelledby="font-name">
    <div class="intro">
      <p class="origin">아모레퍼시픽 · 원본 4.00</p>
      <h1 id="font-name">아리따 돋움&nbsp;<span lang="en">KR</span></h1>
      <p class="lead">현대 한글 11,172자와 다섯 굵기를 담은 본문용 글꼴입니다.</p>
      <div class="actions">
        <a class="primary-link" href={original}>공식 TTF 다운로드</a>
        <a class="secondary-link" href={repository}>GitHub 저장소</a>
      </div>
    </div>

    <figure class="specimen">
      <a href={aritaSpecimen} aria-label="아리따 돋움 다섯 굵기 견본 크게 보기">
        <img
          src={aritaSpecimen}
          alt="같은 문장을 Thin 250부터 Bold 700까지 다섯 굵기로 표시한 아리따 돋움 견본"
          width="1000"
          height="700"
        />
      </a>
      <figcaption>다섯 굵기 견본</figcaption>
    </figure>
  </section>

  <section id="preview" class="page-section" aria-labelledby="preview-title">
    <h2 id="preview-title">직접 입력해 보기</h2>
    <div class="preview-panel">
      <div class="preview-controls">
        <div class="field">
          <label for="font-files">아리따 돋움 TTF 선택</label>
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
          <textarea id="preview-text" bind:value={previewText} maxlength="400" rows="3"></textarea>
        </div>

        <div class="field">
          <label for="preview-size">글자 크기 <output for="preview-size">{previewSize}px</output></label>
          <input id="preview-size" type="range" min="16" max="96" bind:value={previewSize} />
        </div>

        <fieldset class="weight-picker">
          <legend>굵기</legend>
          <div class="weights">
            {#each weights as weight (weight.value)}
              <label class="weight">
                <input type="radio" name="preview-weight" value={weight.value} bind:group={previewWeight} />
                <span>{weight.label} {weight.value}</span>
              </label>
            {/each}
          </div>
        </fieldset>
      </div>

      <div class="preview-surface">
        <p class="preview-status">
          {activeFont ? "아리따 돋움 KR" : "시스템 글꼴"} · {previewWeight}
        </p>
        <p
          class="preview-sample"
          style:font-family={activeFont ? "'" + previewFamily + "', system-ui, sans-serif" : null}
          style:font-size={previewSize + "px"}
          style:font-weight={previewWeight}
        >{previewText || "여기에 문구를 입력해 보세요."}</p>
      </div>
    </div>
  </section>

  <section id="coverage" class="page-section" aria-labelledby="coverage-title">
    <h2 id="coverage-title">지원 범위</h2>
    <p class="section-intro">원본 TTF의 다섯 굵기에서 각 12,277개 코드포인트를 확인했습니다.</p>
    <dl class="coverage">
      <div>
        <dt>현대 한글 음절</dt>
        <dd><code>U+AC00–U+D7A3</code> 11,172자</dd>
      </div>
      <div>
        <dt>한글 호환 자모</dt>
        <dd><code>U+3131–U+318E</code> 94자</dd>
      </div>
      <div>
        <dt>기본 영문·숫자·기호</dt>
        <dd>공백을 포함한 ASCII 인쇄 가능 문자 95자</dd>
      </div>
      <div>
        <dt>대체 글꼴이 필요한 예</dt>
        <dd><span lang="zh">漢</span>, é, 이모지 <code>U+1F600</code></dd>
      </div>
    </dl>
    <a class="inline-link" href={repository + "#지원-문자"}>전체 문자 범위와 서브셋별 차이</a>
  </section>

  <section id="use" class="page-section" aria-labelledby="use-title">
    <h2 id="use-title">적용 방법</h2>
    <p class="section-intro">앱과 정적 사이트에 적용하는 방법은 저장소 가이드에서 확인할 수 있습니다.</p>
    <div class="actions">
      <a class="primary-link" href={repository + "#프레임워크별-적용"}>프레임워크별 설치 가이드</a>
      <a class="secondary-link" href={repository + "/releases/tag/v4.0.0"}>4.0.0 릴리스 노트</a>
    </div>
  </section>
</main>

<footer>
  <div class="shell footer-content">
    <a class="wordmark" href="https://github.com/bunny-holes" lang="en">Bunny Holes</a>
    <div class="credit">
      <a href={source}>아모레퍼시픽 공식 자료</a>
      <a href={usageTerms}>글꼴 이용조건</a>
    </div>
  </div>
</footer>
