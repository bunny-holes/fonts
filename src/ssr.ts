import {
  catalog,
  catalogHref,
  catalogPageSize,
  describeWeight,
  fontDetailSummary,
  fontSpec,
  kinds,
  licenses,
  readCatalogFilters,
  readCatalogPage,
  scripts,
  searchFonts,
  sortLabels,
  sorts,
  styles,
  weights,
  type CatalogFilters,
} from "./catalog";
import { downloadSize } from "./fonts/downloads";
import type { FontFamily } from "./fonts/types";

export type FontImageMap = Record<string, { thumbnail?: string; specimen?: string } | undefined>;

const kindLabels = { static: "고정 굵기", variable: "가변" } as const;
const licenseLabels: Record<string, string> = {
  "OFL-1.1": "OFL 1.1",
  publisher: "제작사 조건",
  unverified: "미확인",
};
const fallbacks: Record<string, string> = { 명조: "serif", 고정폭: "monospace" };

function esc(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function optionList(
  items: readonly (string | number)[],
  selected: string | number,
  labelOf: (item: string | number) => string = String,
) {
  return items
    .map((item) => {
      const value = String(item);
      const isSelected = value === String(selected) ? " selected" : "";
      return `<option value="${esc(value)}"${isSelected}>${esc(labelOf(item))}</option>`;
    })
    .join("");
}

function renderCatalog(filters: CatalogFilters, page: number, images: FontImageMap) {
  const results = searchFonts(filters);
  const visible = results.slice(0, page * catalogPageSize);
  const remaining = Math.max(0, results.length - visible.length);
  const hasFilters = Boolean(
    filters.query ||
    filters.script ||
    filters.style ||
    filters.kind ||
    filters.weight ||
    filters.license ||
    filters.sort !== "recommended",
  );
  const countText =
    remaining > 0 ? `${visible.length} / ${results.length}개 표시` : `${results.length}개 글꼴`;

  const cards = visible
    .map((font, index) => {
      const thumb = images[font.id]?.thumbnail;
      const spec = fontSpec(font);
      const weightBadge = `<span class="badge shrink-0 tabular-nums ${spec.variable ? "preset-tonal-primary" : "preset-tonal-surface"}">${esc(spec.weightSummary)}</span>`;
      const formatBadges = [
        ...(spec.dynamicSubset
          ? [`<span class="badge preset-tonal-primary">WOFF2 · 동적 서브셋</span>`]
          : []),
        ...spec.desktopFormats.map(
          (fmt) =>
            `<span class="badge border border-surface-700 preset-tonal-surface">${esc(spec.dynamicSubset ? fmt : `${fmt} 원본`)}</span>`,
        ),
      ].join("");

      const actions: string[] = [];
      if (font.downloads?.webfonts) {
        actions.push(
          `<a class="btn flex-1 text-sm font-semibold preset-filled-primary-500" href="${esc(font.downloads.webfonts.url)}" aria-label="${esc("웹폰트 ZIP · " + font.name)}">웹폰트 ZIP</a>`,
        );
      } else if (font.downloads?.original) {
        actions.push(
          `<a class="btn flex-1 text-sm font-semibold preset-filled-primary-500" href="${esc(font.downloads.original.url)}" aria-label="${esc("원본 ZIP · " + font.name)}">원본 ZIP</a>`,
        );
      }
      if (font.download) {
        const isPage = font.download.kind === "page";
        const flex = actions.length ? "" : " flex-1";
        actions.push(
          `<a class="btn border border-surface-700 text-sm preset-tonal-surface${flex}" href="${esc(font.download.url)}" aria-label="${esc((isPage ? "배포처 · " : "원본 · ") + font.name)}">${isPage ? "배포처" : "원본"}</a>`,
        );
      }

      const priorityAttr =
        index === 0 ? ' fetchpriority="high"' : index >= 3 ? ' loading="lazy"' : "";
      const deferredAttr = index >= 6 ? ' data-deferred-card=""' : "";

      return `<li class="flex" data-font-card=""${deferredAttr}>
  <article class="card relative isolate flex w-full flex-col overflow-hidden border border-surface-800 bg-surface-900/75 hover:border-surface-600">
    ${thumb ? `<img class="block aspect-[820/270] w-full border-b border-surface-800 bg-[#1d1d1c] object-cover" src="${esc(thumb)}" alt="" width="820" height="270"${priorityAttr} decoding="async" />` : ""}
    <div class="flex flex-1 flex-col gap-2.5 px-4 pt-3.5 pb-3">
      <div class="flex items-start justify-between gap-2">
        <h2 class="text-lg font-bold tracking-tight text-surface-50">
          <a class="font-card-link no-underline after:absolute after:inset-0 hover:underline" href="${esc(catalogHref(filters, font.id))}">${esc(font.name)}</a>
        </h2>
        ${weightBadge}
      </div>
      <p class="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-surface-400">
        <span>${esc(font.publisher)}</span>
        <span aria-hidden="true">·</span>
        <span>${esc(font.script)} · ${esc(font.style)}</span>
      </p>
      <div class="mt-auto flex flex-wrap items-center gap-1.5 pt-0.5">${formatBadges}</div>
    </div>
    <footer class="relative z-10 mt-auto flex flex-wrap items-center gap-2 border-t border-surface-800/80 bg-surface-950/45 px-4 py-3">
      ${actions.join("")}
    </footer>
  </article>
</li>`;
    })
    .join("");

  const pagination =
    remaining > 0
      ? `<div class="mt-8 flex flex-col items-center justify-center gap-3 py-4">
  <a class="btn border border-surface-700 text-sm preset-tonal-surface" href="${esc(catalogHref(filters, undefined, page + 1))}">더 보기 (${remaining}개 남음)</a>
  <p class="text-xs text-surface-400 tabular-nums">${visible.length} / ${results.length}개 글꼴 표시 중</p>
</div>`
      : "";

  const body = visible.length
    ? `<ul class="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3" role="list">${cards}</ul>${pagination}`
    : `<div class="card flex flex-col items-center justify-center gap-3 border border-surface-800 bg-surface-900/50 px-6 py-16 text-center">
  <p class="text-sm text-surface-300">조건에 맞는 글꼴이 없습니다. 검색어나 필터를 바꿔 보세요.</p>
  <a class="btn text-sm preset-tonal-primary" href="./">검색 초기화</a>
</div>`;

  return `<section class="py-6 sm:py-8" aria-labelledby="directory-title">
  <div class="mb-5 flex flex-wrap items-end justify-between gap-3">
    <div>
      <h1 id="directory-title" class="text-3xl font-bold tracking-tight text-surface-50 sm:text-4xl">글꼴 찾기</h1>
      <p class="mt-1 text-sm text-surface-400">필요한 글꼴을 검색·정렬해 웹폰트와 원본 폰트를 바로 내려받으세요.</p>
    </div>
    <div class="flex items-center gap-2">
      <span class="badge px-3 py-1.5 text-xs tabular-nums preset-tonal-surface" role="status">${esc(countText)}</span>
      ${hasFilters ? `<a class="btn text-xs preset-tonal-surface" href="./">검색 초기화</a>` : ""}
    </div>
  </div>
  <search aria-label="글꼴 검색 및 필터" class="card mb-6 border border-surface-800 bg-surface-900/70 p-3.5 sm:p-4">
    <form method="get" action="./">
      <div class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-[minmax(0,2fr)_repeat(6,minmax(0,1fr))]">
        <label class="label col-span-2 sm:col-span-3 lg:col-span-1">
          <span class="label-text text-xs font-medium text-surface-400">검색</span>
          <input id="font-query" name="q" type="search" class="input bg-surface-950 text-sm" placeholder="이름, 제작사 또는 스타일" autocomplete="off" value="${esc(filters.query)}" />
        </label>
        <label class="label">
          <span class="label-text text-xs font-medium text-surface-400">주 문자</span>
          <select id="font-script" name="script" class="select bg-surface-950 text-sm">
            <option value="">전체 문자</option>
            ${optionList(scripts, filters.script)}
          </select>
        </label>
        <label class="label">
          <span class="label-text text-xs font-medium text-surface-400">스타일</span>
          <select id="font-style" name="style" class="select bg-surface-950 text-sm">
            <option value="">전체 스타일</option>
            ${optionList(styles, filters.style)}
          </select>
        </label>
        <label class="label">
          <span class="label-text text-xs font-medium text-surface-400">글꼴 유형</span>
          <select id="font-kind" name="kind" class="select bg-surface-950 text-sm">
            <option value="">전체 유형</option>
            ${optionList(kinds, filters.kind, (item) => kindLabels[item as keyof typeof kindLabels])}
          </select>
        </label>
        <label class="label">
          <span class="label-text text-xs font-medium text-surface-400">굵기</span>
          <select id="font-weight" name="weight" class="select bg-surface-950 text-sm">
            <option value="">전체 굵기</option>
            ${optionList(weights, filters.weight)}
          </select>
        </label>
        <label class="label">
          <span class="label-text text-xs font-medium text-surface-400">이용 조건</span>
          <select id="font-license" name="license" class="select bg-surface-950 text-sm">
            <option value="">전체 조건</option>
            ${optionList(licenses, filters.license, (item) => licenseLabels[String(item)] ?? String(item))}
          </select>
        </label>
        <label class="label col-span-2 sm:col-span-3 lg:col-span-1">
          <span class="label-text text-xs font-medium text-surface-400">정렬</span>
          <select id="font-sort" name="sort" class="select bg-surface-950 text-sm">
            ${optionList(sorts, filters.sort, (item) => sortLabels[item as keyof typeof sortLabels])}
          </select>
        </label>
      </div>
      <div class="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-surface-800 pt-3">
        <p class="text-xs text-surface-400">JavaScript 없이도 검색·정렬과 개별 파일 다운로드를 사용할 수 있습니다. 카트 일괄 ZIP은 JavaScript가 필요합니다.</p>
        <button type="submit" class="btn text-sm font-semibold preset-filled-primary-500">검색·정렬 적용</button>
      </div>
    </form>
  </search>
  ${body}
</section>`;
}

function renderDetail(font: FontFamily, images: FontImageMap) {
  const specimen = images[font.id]?.specimen;
  const actions: string[] = [];
  if (font.download) {
    actions.push(
      `<a class="btn text-sm font-semibold preset-filled-primary-500" href="${esc(font.download.url)}">${
        font.download.kind === "file"
          ? `원본 다운로드 <span class="text-xs opacity-75">${esc(font.download.formats.join(" · ").toUpperCase())}</span>`
          : "공식 다운로드"
      }</a>`,
    );
  }
  if (font.downloads?.webfonts) {
    actions.push(
      `<a class="btn border border-surface-700 text-sm preset-tonal-surface" href="${esc(font.downloads.webfonts.url)}">웹폰트 ZIP <span class="text-xs tabular-nums opacity-75">${esc(downloadSize(font.downloads.webfonts.bytes))}</span></a>`,
    );
  }
  if (font.downloads?.original) {
    actions.push(
      `<a class="btn border border-surface-700 text-sm preset-tonal-surface" href="${esc(font.downloads.original.url)}">원본 ZIP (라이선스 포함) <span class="text-xs tabular-nums opacity-75">${esc(downloadSize(font.downloads.original.bytes))}</span></a>`,
    );
  }

  const weightGuides = font.weights.map(({ value, label }) => describeWeight(value, label));
  const weightHeader = font.webfont?.weightRange
    ? `<span class="badge preset-tonal-primary tabular-nums">가변 ${font.webfont.weightRange.min}–${font.webfont.weightRange.max} · 연속 조절</span>`
    : `<span class="tabular-nums">고정 ${weightGuides.length}종</span>`;
  const weightsHtml = `<div class="flex flex-wrap items-center justify-between gap-2 text-xs text-surface-400">
    <span class="font-semibold text-surface-200">지원 굵기 안내</span>
    ${weightHeader}
  </div>
  <dl class="divide-y divide-surface-800/80 rounded-base border border-surface-800 bg-surface-950/60 px-3 text-xs">
    ${weightGuides
      .map(
        (guide) =>
          `<div class="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 py-2"><dt class="flex items-baseline gap-2 tabular-nums"><strong class="font-bold text-surface-50">${guide.value}</strong><span class="font-medium text-primary-300" lang="en">${esc(guide.label)}</span><span class="text-surface-400">(${esc(guide.ko)})</span></dt><dd class="text-surface-400">${esc(guide.description)}</dd></div>`,
      )
      .join("")}
  </dl>`;

  const webfontSection = font.webfont
    ? (() => {
        const first = font.webfont.stylesheets[0];
        const cssCode = `body {\n  font-family: "${font.webfont.family}", ${fallbacks[font.style] ?? "sans-serif"};\n  font-weight: ${font.webfont.weightRange ? 400 : (first?.weight ?? "400")};\n}`;
        return `<section id="webfont" class="card mb-6 flex flex-col gap-4 border border-surface-800 bg-surface-900/60 p-5" aria-labelledby="webfont-title">
  <div class="flex flex-wrap items-center justify-between gap-2">
    <h2 id="webfont-title" class="text-lg font-bold text-surface-50">웹폰트 적용</h2>
    <span class="badge preset-tonal-surface">WOFF2 · unicode-range</span>
  </div>
  <div class="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
    ${
      font.webfont.package
        ? `<div class="card flex min-w-0 flex-col overflow-hidden border border-surface-800 bg-surface-950">
      <div class="border-b border-surface-800 px-3 py-2 text-xs font-semibold text-surface-300">설치 명령</div>
      <pre class="overflow-x-auto p-3 font-mono text-xs leading-relaxed whitespace-pre-wrap wrap-anywhere text-surface-100"><code>${esc("npm install " + font.webfont.package)}</code></pre>
    </div>`
        : ""
    }
    ${
      first
        ? `<div class="card flex min-w-0 flex-col overflow-hidden border border-surface-800 bg-surface-950">
      <div class="border-b border-surface-800 px-3 py-2 text-xs font-semibold text-surface-300">HTML &lt;head&gt; (CDN)</div>
      <pre class="overflow-x-auto p-3 font-mono text-xs leading-relaxed whitespace-pre-wrap wrap-anywhere text-surface-100"><code>${esc('<link rel="stylesheet" href="' + first.url + '" />')}</code></pre>
    </div>`
        : ""
    }
    <div class="card flex min-w-0 flex-col overflow-hidden border border-surface-800 bg-surface-950">
      <div class="border-b border-surface-800 px-3 py-2 text-xs font-semibold text-surface-300">전역 CSS</div>
      <pre class="overflow-x-auto p-3 font-mono text-xs leading-relaxed whitespace-pre-wrap wrap-anywhere text-surface-100"><code>${esc(cssCode)}</code></pre>
    </div>
  </div>
</section>`;
      })()
    : "";

  const usageSummary = font.usageTerms
    ? `<ul class="card mt-1 flex flex-wrap gap-x-4 gap-y-2 border border-surface-800 bg-surface-900/60 p-4 text-xs text-surface-300" role="list" aria-label="이용 조건 요약">
  ${font.usageTerms.summary
    .map(
      ({ topic, text }) =>
        `<li class="${topic === "commercial" ? "basis-full text-sm font-semibold text-surface-50" : ""}">${esc(text)}</li>`,
    )
    .join("")}
</ul>`
    : "";

  const usageRules = font.usageTerms
    ? `<section class="card flex flex-col gap-4 border border-surface-800 bg-surface-900/60 p-5" aria-labelledby="usage-title">
  <h2 id="usage-title" class="text-lg font-bold text-surface-50">이용 제한</h2>
  <ul class="flex flex-col gap-2.5 text-sm text-surface-300" role="list">
    ${font.usageTerms.rules.map(({ text }) => `<li>· ${esc(text)}</li>`).join("")}
  </ul>
  <div class="mt-auto pt-1">
    <a class="inline-flex min-h-11 items-center text-xs font-medium text-primary-300 no-underline hover:underline" href="${esc(font.usageTerms.reference.href)}">${esc(font.usageTerms.reference.name)}</a>
  </div>
</section>`
    : "";

  const coverage = `<section id="coverage" class="card flex flex-col gap-4 border border-surface-800 bg-surface-900/60 p-5${font.usageTerms ? "" : " lg:col-span-2"}" aria-labelledby="coverage-title">
  <div class="flex flex-wrap items-center justify-between gap-2">
    <h2 id="coverage-title" class="text-lg font-bold text-surface-50">지원 범위</h2>
    <span class="badge tabular-nums preset-tonal-surface">${font.webfont ? "공통" : "굵기당"} 코드포인트 ${font.codepoints.toLocaleString("ko-KR")}개</span>
  </div>
  <dl class="divide-y divide-surface-800 text-sm">
    ${font.coverage
      .map(
        ({ label, detail }) =>
          `<div class="grid grid-cols-1 gap-1 py-2.5 sm:grid-cols-[minmax(0,11rem)_1fr] sm:gap-3"><dt class="font-semibold text-surface-100">${esc(label)}</dt><dd class="text-surface-400">${esc(detail)}</dd></div>`,
      )
      .join("")}
  </dl>
</section>`;

  const spec = fontSpec(font);
  const specRow = [
    `<span class="badge tabular-nums ${spec.variable ? "preset-tonal-primary" : "preset-tonal-surface"}">${esc(spec.weightSummary)}</span>`,
    ...(spec.dynamicSubset
      ? [`<span class="badge preset-tonal-primary">WOFF2 · 동적 서브셋</span>`]
      : []),
    ...spec.desktopFormats.map(
      (fmt) =>
        `<span class="badge border border-surface-700 preset-tonal-surface">${esc(spec.dynamicSubset ? fmt : `${fmt} 원본`)}</span>`,
    ),
  ].join("");

  return `<section class="grid items-center gap-8 py-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:py-10" aria-labelledby="font-name">
  <div class="flex flex-col gap-4">
    <div class="flex flex-wrap items-center gap-2 text-xs font-medium text-surface-400">
      <span class="badge preset-tonal-surface">${esc(font.publisher)}</span>
      <span>${font.webfont ? "웹폰트 " : ""}${esc(font.version)}${font.build ? " · 빌드 " + esc(font.build) : ""}</span>
    </div>
    <div>
      <h1 id="font-name" class="text-3xl font-extrabold tracking-tight text-surface-50 sm:text-5xl">${esc(font.name)}</h1>
      <p class="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm text-surface-400">
        ${font.family !== font.name ? `<strong class="font-semibold text-surface-200" lang="en">${esc(font.family)}</strong>` : ""}
        <span>${esc(font.script)} · ${esc(font.style)}</span>
      </p>
      <div class="mt-3 flex flex-wrap items-center gap-1.5">${specRow}</div>
      <p class="mt-3 text-sm leading-relaxed text-surface-300">${esc(fontDetailSummary(font))}</p>
    </div>
    <div class="flex flex-wrap items-center gap-2.5 pt-1">${actions.join("")}</div>
    ${usageSummary}
  </div>
  <figure class="card overflow-hidden border border-surface-800 bg-surface-900/60 p-3" id="preview">
    ${specimen ? `<img class="block w-full rounded-base border border-surface-800 bg-[#1d1d1c]" src="${esc(specimen)}" alt="${esc(font.name + " 글꼴 견본")}" fetchpriority="high" width="${font.webfont ? 820 : 1000}" height="${font.webfont ? 270 : 640}" />` : ""}
    <figcaption class="mt-3 flex flex-col gap-2.5">${weightsHtml}</figcaption>
  </figure>
</section>
${webfontSection}
<div class="grid gap-6 pb-10 lg:grid-cols-2">${usageRules}${coverage}</div>`;
}

export function renderPageHtml(template: string, url: URL, images: FontImageMap) {
  const params = url.searchParams;
  const font = catalog.find(({ id }) => id === params.get("font"));
  const filters = readCatalogFilters(params);
  const page = readCatalogPage(params);

  const title = font ? `${font.name} | Bunny Holes Fonts` : "글꼴 찾기 | Bunny Holes Fonts";
  const description = font?.usageTerms
    ? [font.name, ...font.usageTerms.summary.map(({ text }) => text)].join(" · ")
    : undefined;

  const headerNav = font
    ? `<nav aria-label="글꼴 상세 메뉴" class="flex flex-wrap items-center gap-1 text-sm">
  <a class="btn text-sm preset-tonal-surface" href="${esc(catalogHref(filters))}">글꼴 목록</a>
  <a class="hidden min-h-11 items-center rounded-base px-3 text-surface-300 no-underline hover:bg-surface-900 hover:text-surface-50 sm:inline-flex" href="#preview">굵기 견본</a>
  <a class="hidden min-h-11 items-center rounded-base px-3 text-surface-300 no-underline hover:bg-surface-900 hover:text-surface-50 sm:inline-flex" href="#coverage">지원 범위</a>
</nav>`
    : "";

  const footerLink = font?.source
    ? `<a class="inline-flex min-h-11 items-center gap-1.5 text-surface-300 no-underline hover:text-surface-50 hover:underline" href="${esc(font.source)}">${esc(font.download?.provider ?? "공식")} 배포처</a>`
    : `<a class="inline-flex min-h-11 items-center gap-1.5 text-surface-300 no-underline hover:text-surface-50 hover:underline" href="https://github.com/bunny-holes/fonts">GitHub</a>`;

  const shell = `<header class="sticky top-0 z-20 border-b border-surface-800 bg-surface-950/90 backdrop-blur-md">
  <div class="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2.5 sm:px-6">
    <a class="inline-flex min-h-11 items-center gap-2.5 text-base font-semibold tracking-tight text-surface-50 no-underline hover:text-primary-300" href="./" lang="en">
      <span>Bunny Holes <strong class="font-medium text-surface-400">Fonts</strong></span>
    </a>
    <div class="flex flex-wrap items-center gap-2 sm:gap-3">${headerNav}</div>
  </div>
</header>
<main class="mx-auto w-full max-w-6xl px-4 sm:px-6" id="top">
  ${font ? renderDetail(font, images) : renderCatalog(filters, page, images)}
</main>
<footer class="border-t border-surface-800 bg-surface-950">
  <div class="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4 text-sm text-surface-400 sm:px-6">
    <a class="inline-flex min-h-11 items-center gap-2 font-semibold text-surface-200 no-underline hover:text-surface-50" href="https://github.com/bunny-holes" lang="en">Bunny Holes</a>
    <div class="flex items-center gap-4">${footerLink}</div>
  </div>
</footer>`;

  let html = template.replace("<title>Bunny Holes Fonts</title>", `<title>${esc(title)}</title>`);
  if (description) {
    html = html.replace(
      /<meta\s+name="description"\s+content="[^"]*"\s*\/>/s,
      `<meta name="description" content="${esc(description)}" />`,
    );
  }
  return html.replace("<!--ssr-outlet-->", shell);
}
