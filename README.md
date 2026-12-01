# Bunny Holes Fonts

Svelte 5와 Vite+로 만든 Bunny Holes의 폰트 홈페이지다. 아모레퍼시픽이 공개한 아리따 돋움 KR, 부리 KR, 산스 LTN, 흑체 SC의 굵기별 견본, 지원 문자, 공식 원본, 적용 예제를 제공한다. 미리보기에서 선택한 TTF는 브라우저 안에서 읽는다.

- [아리따 돋움 KR 저장소](https://github.com/bunny-holes/arita-dotum-kr)
- [아모레퍼시픽 공식 다운로드](https://www.apgroup.com/int/ko/about-us/visual-identity/arita-typeface/arita-typeface.html)

## 실행

```sh
vp install
```

```sh
vp dev
```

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
