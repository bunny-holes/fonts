# Bunny Holes Fonts

Svelte 5와 Vite+로 만든 Bunny Holes의 글꼴 카탈로그다. 한글·영문 이름과 제작사로 검색하고 주 문자와 스타일로 좁힐 수 있다. 아모레퍼시픽이 공개한 아리따 돋움 KR, 부리 KR, 산스 LTN, 흑체 SC의 원본 견본과 지원 문자, 다운로드 링크, 적용 예제를 제공한다. 미리보기에서 선택한 TTF는 브라우저 안에서 읽는다.

- [아리따 돋움 KR 저장소](https://github.com/bunny-holes/arita-dotum-kr)
- [아모레퍼시픽 공식 다운로드](https://www.apgroup.com/int/ko/about-us/visual-identity/arita-typeface/arita-typeface.html)

## 실행

```sh
vp install
```

```sh
vp dev
```

## 글꼴 추가

`src/fonts/`의 컬렉션 파일에 글꼴 이름, 제작사, 주 문자, 스타일, 원본 배포 주소, 지원 범위, 견본을 기록한다. 새 컬렉션은 `src/catalog.ts`에 등록하면 검색과 필터에 반영된다. 공개한 글꼴 상세 주소가 유지되도록 기존 글꼴의 `id`는 그대로 둔다.

## 검사와 빌드

Vite+의 Oxlint와 Oxfmt를 사용한다. `vite.config.ts`의 `fmt.svelte` 설정은 Svelte 파일의 포매팅을 활성화한다.

```sh
vp check
```

```sh
vp build
```

빌드 결과는 `dist/`에 들어간다. 같은 도메인의 하위 경로에도 정적으로 배포할 수 있다.

## 운영 배포

`wrangler.jsonc` 설정으로 XIYO 계정의 Cloudflare Workers에 빌드 결과를 배포한다. [운영 사이트](https://fonts.xiyo.dev/)

```sh
vp build
```

```sh
vp dlx wrangler@4.169.1 deploy
```
