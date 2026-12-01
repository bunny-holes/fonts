# Bunny Holes Fonts

Svelte 5와 Vite+로 만든 Bunny Holes의 폰트 홈페이지다. 아리따 돋움 KR의 견본, 지원 범위, 공식 원본 다운로드, 적용 가이드를 볼 수 있다. 미리보기에서 선택한 TTF는 브라우저 안에서 읽는다.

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

```sh
vp check
```

```sh
vp run check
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
