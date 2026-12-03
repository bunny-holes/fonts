# AGENTS.md

`bunny-holes/fonts` 저장소에서 작업하는 에이전트를 위한 프로젝트 규칙과 운영 기준.

## 프로젝트 개요

- **서비스**: `https://fonts.xiyo.dev/` (Cloudflare Workers + Static Assets + Worker SSR + MCP `/mcp`)
- **폰트 정적 자산 CDN**: `https://font-assets.xiyo.dev/` (Cloudflare R2 버킷 `bunny-holes-font-assets`)
- **원격 저장소**: `https://github.com/bunny-holes/fonts.git` (`main`)
- **카탈로그 규모**: 총 58종 한국어·다국어 글꼴 (Fontsource 한국어 + OFL 커뮤니티 15종 + 아리따 4종 원본 TTF)

## 기술 스택 및 UI 원칙

- **프레임워크**: Svelte 5 (runes), TypeScript, Vite+ (`vp`), pnpm
- **스타일**: Tailwind CSS v4 + Skeleton Labs v5 (`@skeletonlabs/skeleton`, Cerberus 다크 테마) + `@lucide/svelte`
  - 독자적인 대형 커스텀 CSS 작성 금지. Tailwind 유틸리티와 Skeleton 프리셋을 우선 사용하고, 웹 플랫폼 네이티브 기능(Anchor Positioning, `base-select`, Popover/Dialog 등)에 필요한 최소 규칙만 `src/style.css`에 둔다.
- **웹 표준 패턴**: HTML/CSS 및 클라이언트 UI 변경 시 `modern-web-guidance` 가이드를 우선 적용한다.
  - 선언적 Dialog/Popover (`commandfor`, `command="show-modal"`, `popover="manual"`, `invokers-polyfill`, `@oddbird/popover-polyfill`)
  - 접근성 탭 (`focusgroup="tablist nomemory"`, `hidden="until-found"`, `beforematch`, `@microsoft/focusgroup-polyfill`, Anchor Positioning 언더라인 + `@supports not` 폴백)
  - No-JS 대응: `src/ssr.ts`와 `src/worker.ts`가 `/`, `/index.html` 요청을 SSR 렌더링한다 (`wrangler.jsonc`의 `assets.run_worker_first: ["/", "/index.html", "/mcp"]`). UI/메타데이터 변경 시 `src/ssr.ts`도 반드시 함께 맞춘다.

## 스크립트·도구 규칙

- **TypeScript / JS 전용**: 스크립트·빌드·변환 도구에 Python을 사용하지 않는다.
- **이모지 사용 금지**: 문서·UI·커밋 메시지에 이모지를 넣지 않는다.
- **브라우저 QA**: Playwright 검증 시 반드시 헤드리스(`playwright-cli`, `--headed` 금지)로 실행하고 검증 후 세션과 로컬 프리뷰 서버를 종료한다.
- **스테이징 규칙**: `git add -A` / `git add .` 금지. 변경한 파일 경로를 명시해서 스테이징한다.

## 주요 구조

- `src/catalog.ts`: 58종 카탈로그 통합, 포맷/굵기 메타데이터(`fontSpec`, `describeWeight`, `fontDetailSummary`), 정렬·필터·페이지네이션 헬퍼
- `src/FontCatalog.svelte`: 카탈로그 목록, 5종 정렬(`?sort=...`), `IntersectionObserver` 점진적 스크롤 로드(`catalogPageSize = 12`)
- `src/FontDetail.svelte`: 상세 페이지, 포맷/굵기 배지, 요약 서술, 지원 굵기 안내(`가변`/`고정`)
- `src/FontWebfont.svelte`: 웹폰트 적용 카드 (`앱에 설치` / `CDN` 언더라인 탭, 패키지 관리자 선택, 고정 굵기 선택)
- `src/FontCart.svelte`, `src/CartAddButton.svelte`, `src/selection-zip.ts`: 웹폰트·원본 TTF 혼합 카트 및 클라이언트 ZIP 번들 생성
- `src/ssr.ts`, `src/worker.ts`: Worker SSR(No-JS 대응) 및 `/mcp` 엔드포인트
- `vite.config.ts`: `fontImageManifest()`로 58종 견본 이미지 매핑 `dist/_font-images.json` 생성 (Rollup 중복 제거 대응을 위해 `item.originalFileNames` 전체 순회 필수)
- `scripts/sync-fontsource-korean.ts`, `scripts/sync-community-fonts.ts`, `scripts/subset-woff2.ts`, `scripts/prepare-font-assets.ts`, `scripts/publish-font-assets.ts`, `scripts/publish-r2-wrangler.ts`: 폰트 동기화·순수 TS `subset-font` 동적 서브셋 WOFF2 생성·R2 업로드

## 검증 및 배포 명령

```bash
vp fmt && vp check && vp build
vp dev
vp run dev:mcp
CLOUDFLARE_ACCOUNT_ID=f25f68aea79850d7d1f9723d76497d19 vp run deploy
```

- Cloudflare 계정: `XIYO` (`CLOUDFLARE_ACCOUNT_ID=f25f68aea79850d7d1f9723d76497d19`)
- R2 자산 업로드 시에는 `scripts/publish-r2-wrangler.ts` 또는 `vp run fonts:publish`를 사용한다.

## 주의해야 할 기존 함정

- `CartAddButton.svelte`의 `{#if added}` / `{:else}`는 반드시 서로 다른 `<button>` 요소로 유지한다. 같은 버튼에 `onclick` 도중 `commandfor="font-cart" command="show-modal"`을 동적 부여하면 Invoker Commands API가 담기 클릭 즉시 카트 모달을 열어버린다.
- Skeleton v5 `.dialog`를 우측 드로어로 쓸 때는 `--dialog-top`/`--dialog-left`/`--dialog-translate`/`--dialog-width`/`--dialog-height`/`--dialog-max-width`/`--dialog-radius`를 명시적으로 오버라이드한다.
- Skeleton v5 `.select`는 기본 `display: block`이므로 `@supports (appearance: base-select)` 블록에서 `display: flex; align-items: center; justify-content: space-between;`을 유지해야 `::picker-icon`이 줄바꿈되지 않는다.
- `.webfont-tablist`처럼 `overflow-x: auto`가 걸린 탭 컨테이너 내부 탭 버튼에는 `outline-offset: -2px`를 유지해야 `:focus-visible` 상단 외곽선이 잘리지 않는다.
