# fonts HANDOFF — 2026-12-03 09:35 KST

## 목표

`fonts.xiyo.dev` (Bunny Holes Fonts)를 한국어·다국어 웹폰트(WOFF2 동적 서브셋) 및 원본 데스크톱 폰트(TTF/OTF) 카탈로그·카트 ZIP 번들·No-JS SSR·MCP 서비스로 지속 개선하고 운영한다.

## 끝난 것 (커밋·태그·실측 근거)

- `11bbbfd`: 독자 CSS 1,073줄을 Tailwind CSS v4 + Skeleton Labs v5(Cerberus 다크 테마) + `@lucide/svelte`로 전면 전환하고 카드 카트 버튼을 상단 노출로 재정렬.
- `5382327`, `a6a8139`: 아리따 4종(`arita-dotum-kr`, `arita-buri-kr`, `arita-sans-ltn`, `arita-sans-sc` 흑체 포함) 원본 TTF + `LICENSE.txt` ZIP을 R2(`bunny-holes-font-assets`)에 업로드하고 웹폰트+원본 TTF 혼합 카트 ZIP 생성 지원.
- `662c1fb`: 5종 정렬(`?sort=...`), `IntersectionObserver` 점진적 스크롤 로드(`catalogPageSize = 12`), Worker SSR(`src/ssr.ts` + `dist/_font-images.json` + `run_worker_first`) 기반 No-JS 대응 완료.
- `c00ef28`: SIL OFL 1.1 한국어 글꼴 15종(Pretendard, Wanted Sans, Freesentation, 나눔스퀘어 네오, Spoqa Han Sans Neo, Paperlogy, 마루 부리, Galmuri11/9/14/Mono11, Neo둥근모/Pro/Code, D2Coding)을 순수 TypeScript `subset-font` 동적 서브셋 WOFF2 및 820x270 견본 PNG로 생성해 975개 파일을 R2 업로드(총 58종).
- `0b3b93f`: 확장자 기반 포맷 배지(`WOFF2 · 동적 서브셋`, `OTF`, `TTF`, `TTF 원본`)와 정확한 굵기 수치 메타데이터(`가변 45–920`, `고정 250·300·500·600·700`, `고정 100–900 (9종)`)를 카드·카트·상세·SSR에 반영.
- `866065a`: 상세 화면(`src/FontDetail.svelte`, `src/ssr.ts`)에 포맷·굵기 요약 서술(`fontDetailSummary`)과 굵기별 영문·한글 명칭(`Thin (씬)`, `Regular (레귤러)`, `HairLine (헤어라인)` 등) 및 용도 안내 추가, 웹폰트 굵기 선택 버튼(`src/FontWebfont.svelte`)에 수치+명칭 표시.
- `06ae083`: `src/FontWebfont.svelte`의 적용 방식(`앱에 설치` / `CDN`)을 `focusgroup="tablist nomemory"` + `hidden="until-found"` + `beforematch` + CSS Anchor Positioning 슬라이딩 언더라인 탭 인터페이스로 개편하고 헤드리스 Playwright 시각·키보드 검증 후 `fonts.xiyo.dev` 배포 완료 (Worker Version `c582c674-8496-42f2-91a1-92ef63becbbd`, `vp fmt && vp check && vp build` 0 errors).

## 진행 중

- 현재 진행 중인 미완료 코드 작업 없음. 이전 vault 세션에서 Orca `fonts` 프로젝트(`/Users/gimtaehui/IdeaProjects/bunny-holes/fonts`)로 작업 컨텍스트를 완전히 이관하는 단계.

## 하지 말 것 (실패한 시도, 되돌린 것)

- `CartAddButton.svelte`에서 담기 전/후 버튼을 단일 `<button>`으로 합쳐 `commandfor`/`command`를 동적 토글하지 말 것(클릭 즉시 카트 모달이 열리는 버그 발생).
- `vite.config.ts`에서 `item.originalFileNames[0]`만 읽지 말 것(Rollup이 동일 PNG를 중복 제거하므로 전체 `originalFileNames`를 순회해야 58종 매핑이 누락되지 않음).
- Python 기반 폰트 처리·서브셋 스크립트를 도입하지 말 것(오너 선호: TypeScript/JS 전용).
- Playwright를 `--headed`로 실행하지 말 것(헤드리스 전용).
- `git add .` / `git add -A`를 쓰지 말 것.

## 막힌 것 · 오너 결정 대기

- 현재 블로커 없음. 다음 기능 요청은 오너가 Orca의 `fonts` 세션에서 직접 지시할 예정.

## 다음 행동

1. 새 작업을 시작하기 전 `git status -sb`와 `git log -n 5 --oneline`으로 최신 상태와 `AGENTS.md` 규칙을 확인한다.
2. UI·메타데이터를 변경할 때 클라이언트 Svelte 컴포넌트와 `src/ssr.ts`(No-JS)를 함께 갱신하고, `vp fmt && vp check && vp build` 및 헤드리스 Playwright 확인 후 `CLOUDFLARE_ACCOUNT_ID=f25f68aea79850d7d1f9723d76497d19 vp run deploy`로 배포한다.

## 저장소·세션 상태 (브랜치, 미커밋, 미푸시, pane)

- **경로**: `/Users/gimtaehui/IdeaProjects/bunny-holes/fonts`
- **브랜치**: `main` (직전 배포 커밋 `06ae083`, `AGENTS.md`·`HANDOFF.md` 커밋 후 푸시 예정)
- **배포 상태**: `https://fonts.xiyo.dev/` 최신 반영 완료, R2 `bunny-holes-font-assets` (`https://font-assets.xiyo.dev/`) 58종 동기화 완료
- **백그라운드 프로세스**: 로컬 `vp preview` 및 Playwright 데몬 모두 종료됨
- **Orca 등록 상태**: `fonts` 프로젝트(`github.com/bunny-holes/fonts`) 등록 완료, 메인 워크트리에 `Codex` 세션 대기 중
