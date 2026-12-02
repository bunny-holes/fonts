# Bunny Holes Fonts

Svelte 5와 Vite+로 만든 Bunny Holes의 글꼴 카탈로그다. 한글·영문 이름과 배포처로 검색하고 주 문자와 스타일로 좁힐 수 있다. 아리따 4종과 Fontsource의 한국어 지원 글꼴을 모아 견본, 지원 문자, 굵기와 이용 조건을 제공한다. 상세 페이지에서 다운로드 주소와 제공되는 웹폰트 CSS를 확인할 수 있다.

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

HTML에서 CDN으로 연결할 때는 글꼴 상세의 **CDN CSS**에서 굵기별 주소를 확인한다. 같은 버전의 CSS가 브라우저에 필요한 문자 범위의 웹폰트 파일을 지정한다. [Fontsource CDN 안내](https://fontsource.org/docs/getting-started/cdn)

정적 폰트는 필요한 숫자 굵기의 CSS를 각각 연결한다. 가변 폰트의 CSS 한 개는 상세에 표시된 굵기 범위를 제공한다.

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@fontsource/gowun-dodum@5.3.0/400.css" />
```

```css
body {
  font-family: "Gowun Dodum", sans-serif;
}
```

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

| 도구     | 인자 예시               | 결과                                                                                          |
| -------- | ----------------------- | --------------------------------------------------------------------------------------------- |
| `search` | `{"query":"한글 고딕"}` | 검색 결과의 글꼴 ID, 이름, 인용용 상세 URL. 빈 문자열로 최대 50개 조회                        |
| `fetch`  | `{"id":"gowun-dodum"}`  | 버전, 굵기, 문자 범위, 이용 조건과 근거, 다운로드, 제공되는 CDN CSS와 자체 호스팅용 설치 경로 |

연결한 뒤 “한글 고딕 서체 중에서 아리따 돋움 KR을 찾아 굵기와 WOFF2 변환 조건을 알려줘”처럼 요청한다. 두 도구는 읽기 전용이며 결과를 `structuredContent`와 JSON 텍스트로 함께 반환한다. [ChatGPT 검색·가져오기 도구 호환 형식](https://developers.openai.com/api/docs/mcp)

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

Fontsource 한국어 목록의 스냅샷과 견본은 아래 명령으로 갱신한다. `uv`로 검증 도구를 실행해 패키지 무결성, OFL 1.1 전문, CSS에 연결된 WOFF2의 문자 매핑을 확인한다. [Fontsource 글꼴 API](https://fontsource.org/docs/api/fonts)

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

```sh
vp run deploy
```

운영 Cloudflare 구성 규칙은 `fonts.xiyo.dev`의 경로가 정확히 `/mcp`일 때 Browser Integrity Check를 끈다. 이 규칙으로 HTTP 클라이언트가 브라우저 자동 판별을 거치지 않고 MCP에 연결할 수 있다. [Cloudflare 구성 규칙](https://developers.cloudflare.com/rules/configuration-rules/settings/#browser-integrity-check)
