# Bunny Holes Fonts

Svelte 5와 Vite+로 만든 Bunny Holes의 글꼴 카탈로그다. 한글·영문 이름과 제작자로 검색하고 주 문자와 스타일로 좁힐 수 있다. 각 글꼴의 제작자, 공식 다운로드, 견본, 지원 문자, 굵기와 이용 조건을 볼 수 있다. 상세 페이지에 제공되는 웹폰트 ZIP과 CDN CSS도 연결한다.

- [아모레퍼시픽 공식 다운로드](https://www.apgroup.com/int/ko/about-us/visual-identity/arita-typeface/arita-typeface.html)

## 실행

```sh
vp install
```

```sh
vp dev
```

## 웹폰트 적용

Fontsource 글꼴을 앱에서 직접 호스팅하려면 버전이 고정된 패키지를 설치하고 필요한 굵기의 CSS를 가져온다. 예시는 고운돋움 400이다. [Fontsource 자체 호스팅 안내](https://fontsource.org/docs/getting-started/install)

```sh
vp add @fontsource/gowun-dodum@5.3.0
```

```js
import "@fontsource/gowun-dodum/400.css";
```

HTML에서 CDN으로 연결할 때는 글꼴 상세의 **CDN CSS**에서 굵기별 주소를 확인한다. 브라우저는 해당 CSS의 `unicode-range`에 따라 페이지에 쓰인 문자에 해당하는 WOFF2 파일을 받는다. [Fontsource 서브셋 안내](https://fontsource.org/docs/getting-started/subsets)

정적 폰트는 필요한 숫자 굵기의 CSS를 각각 연결한다. 가변 폰트의 CSS 한 개는 상세에 표시된 굵기 범위를 제공한다.

```html
<link rel="stylesheet" href="https://font-assets.xiyo.dev/gowun-dodum/5.3.0/400.css" />
```

```css
body {
  font-family: "Gowun Dodum", sans-serif;
}
```

## 다운로드

**원본 다운로드**는 제작자가 공개한 파일이나 공식 배포처로 연결한다. 제작자가 공개한 다운로드 링크를 확인하기 어려우면 Google Fonts 저장소의 글꼴 파일이나 폴더로 연결한다.

**전체 웹폰트 ZIP**에는 CDN에서 쓰는 CSS와 WOFF2, 글꼴별 라이선스가 들어 있다. **전체 npm 패키지 ZIP**에는 Fontsource의 버전 고정 npm 패키지와 라이선스가 들어 있다. 전체 ZIP은 버전별로 미리 생성해 R2에 저장한다.

목록에서 글꼴을 골라 선택 ZIP을 만들고 **ZIP 저장**을 누른다. 지원되는 브라우저는 받는 파일을 브라우저 전용 저장소에 스트리밍으로 기록한다. 저장 공간이 부족하거나 큰 ZIP을 만들 수 없는 환경에서는 선택한 파일의 개별 링크를 표시한다. [글꼴 목록](https://fonts.xiyo.dev/)

## MCP 연결

클라이언트의 전송 방식에서 **Streamable HTTP**를 선택하고 아래 주소를 등록한다. 인증 없이 글꼴 정보, 다운로드 주소, 제공되는 웹폰트 CSS를 조회할 수 있다.

```text
https://fonts.xiyo.dev/mcp
```

### Codex CLI

```sh
codex mcp add fonts-xiyo --url https://fonts.xiyo.dev/mcp
```

### Claude Code

```sh
claude mcp add --transport http fonts-xiyo https://fonts.xiyo.dev/mcp
```

### 제공 도구

| 도구               | 인자 예시               | 결과                                                                                         |
| ------------------ | ----------------------- | -------------------------------------------------------------------------------------------- |
| `search`           | `{"query":"한글 고딕"}` | 검색 결과의 글꼴 ID, 이름, 인용용 상세 URL. 빈 문자열로 최대 50개 조회                       |
| `fetch`            | `{"id":"gowun-dodum"}`  | 제작자, 공식 다운로드, 웹폰트 버전, 굵기, 문자 범위, 이용 조건, 제공되는 CDN CSS와 설치 경로 |
| `download_bundles` | `{}`                    | 웹폰트와 npm 패키지 전체 ZIP의 버전, URL, 크기, SHA-256, 포함된 글꼴 수                      |

연결한 뒤 “한글 고딕 서체 중에서 아리따 돋움 KR을 찾아 굵기와 WOFF2 변환 조건을 알려줘”처럼 요청한다. 도구는 읽기 전용이며 결과를 `structuredContent`와 JSON 텍스트로 함께 반환한다. [ChatGPT 검색·가져오기 도구 호환 형식](https://developers.openai.com/api/docs/mcp)

### HTTP로 연결 확인

최신 MCP `2026-07-28`에서는 클라이언트가 `server/discover`로 서버 기능을 확인하고 요청마다 `_meta`와 HTTP 헤더를 보낸다. 서버는 도구 결과를 SSE로 보낸 뒤 그 요청의 스트림을 닫는다. `2025-11-25` Streamable HTTP 클라이언트의 `initialize` 연결 방식도 지원한다. [Streamable HTTP 사양](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http) · [공식 TypeScript SDK의 Workers 예시](https://ts.sdk.modelcontextprotocol.io/v2/serving/web-standard)

```sh
curl --no-buffer https://fonts.xiyo.dev/mcp \
  -H 'Accept: application/json, text/event-stream' \
  -H 'Content-Type: application/json' \
  -H 'MCP-Protocol-Version: 2026-07-28' \
  -H 'Mcp-Method: tools/call' \
  -H 'Mcp-Name: search' \
  --data '{
    "jsonrpc": "2.0",
    "id": 1,
    "method": "tools/call",
    "params": {
      "name": "search",
      "arguments": { "query": "아리따 돋움" },
      "_meta": {
        "io.modelcontextprotocol/protocolVersion": "2026-07-28",
        "io.modelcontextprotocol/clientInfo": { "name": "curl", "version": "1.0.0" },
        "io.modelcontextprotocol/clientCapabilities": {}
      }
    }
  }'
```

### 로컬에서 MCP 실행

```sh
vp run dev:mcp
```

위 명령은 Vite+로 사이트를 빌드하고 로컬 Worker를 실행한다. 로컬 MCP 주소는 `http://127.0.0.1:8787/mcp`다.

## 글꼴 추가

`src/fonts/`의 컬렉션 파일에 이름, 제작사, 주 문자, 스타일, 공식 배포 주소와 파일 형식, 지원 범위, 이용 조건을 기록한다. `src/catalog.ts`에 등록하면 웹과 MCP의 검색 결과에 함께 반영된다. 견본과 목록 이미지는 `src/font-images.ts`에서 글꼴 ID에 연결한다. 공개한 상세 주소와 MCP 결과 ID가 유지되도록 기존 글꼴의 `id`는 그대로 둔다.

Fontsource 한국어 웹폰트 목록의 스냅샷과 견본은 아래 명령으로 갱신한다. TypeScript 도구가 패키지 무결성, OFL 1.1 전문, CSS에 연결된 WOFF2 문자 매핑을 확인한다. 검증한 제작자와 공식 다운로드 주소는 `src/fonts/official-sources.ts`에 기록한다. [Fontsource 글꼴 API](https://fontsource.org/docs/api/fonts)

```sh
vp run fonts:sync
```

## 검사와 빌드

Vite+의 Oxlint와 Oxfmt를 사용한다. `vite.config.ts`의 `fmt.svelte` 설정은 Svelte 파일의 포매팅을 활성화한다.

```sh
vp check
```

```sh
vp build
```

웹 빌드 결과는 `dist/`에 들어간다. 웹 파일은 같은 도메인의 하위 경로에도 정적으로 배포할 수 있다. MCP 서버의 진입점은 `src/worker.ts`다.

## 운영 배포

`wrangler.jsonc` 설정으로 XIYO 계정의 Cloudflare Workers에 웹과 MCP를 함께 배포한다. [운영 사이트](https://fonts.xiyo.dev/)

글꼴 릴리스를 갱신할 때 빈 디렉터리에 파일을 준비한다. `objects/`는 `bunny-holes-font-assets` R2 버킷의 공개 객체 경로이고, `manifest.json`은 웹과 MCP에서 사용할 목록이다.

```sh
vp run fonts:stage /tmp/font-assets-release
```

해당 버킷의 읽기·쓰기 권한을 가진 R2 S3 자격 증명을 `AWS_ACCESS_KEY_ID`와 `AWS_SECRET_ACCESS_KEY`에 설정하고, 계정 ID를 `CLOUDFLARE_ACCOUNT_ID`에 설정한다. 배포 명령은 기존 객체의 해시를 확인하며 같은 버전의 파일을 바꾸지 않는다. [R2 인증](https://developers.cloudflare.com/r2/api/tokens/)

```sh
vp run fonts:publish /tmp/font-assets-release
```

공개 주소를 검증한 뒤 생성된 목록을 `src/fonts/hosted-assets.json`에 반영한다. 파일 다운로드와 CDN CSS는 `font-assets.xiyo.dev`에서 제공한다. [R2 커스텀 도메인](https://developers.cloudflare.com/r2/buckets/public-buckets/)

```sh
vp run deploy
```

운영 Cloudflare 구성 규칙은 `fonts.xiyo.dev`의 경로가 정확히 `/mcp`일 때 Browser Integrity Check를 끈다. 이 규칙으로 HTTP 클라이언트가 브라우저 자동 판별을 거치지 않고 MCP에 연결할 수 있다. [Cloudflare 구성 규칙](https://developers.cloudflare.com/rules/configuration-rules/settings/#browser-integrity-check)

첫 npm 패키지 묶음의 기존 URL에서는 Cloudflare 응답 헤더 규칙으로 저장 이름을 `bunny-holes-npm-packages.zip`으로 제공한다. [Cloudflare 응답 헤더 규칙](https://developers.cloudflare.com/rules/transform/response-header-modification/)
