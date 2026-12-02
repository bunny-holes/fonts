import {
  createMcpHandler,
  hostHeaderValidationResponse,
  localhostAllowedHostnames,
  McpServer,
  originValidationResponse,
} from "@modelcontextprotocol/server";
import * as z from "zod";
import { catalog, catalogHref, searchFonts } from "./catalog";
import { bundles, publication, publishedFontCount } from "./fonts/downloads";
import type { FontFamily } from "./fonts/types";

const site = new URL("https://fonts.xiyo.dev/");
const allowedHosts = [site.hostname, ...localhostAllowedHostnames()];
const readOnly = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
};
const searchHitSchema = z.object({ id: z.string(), title: z.string(), url: z.url() });
const downloadAssetSchema = z.object({
  url: z.url(),
  name: z.string(),
  bytes: z.number().int().positive(),
  sha256: z.string().regex(/^[0-9a-f]{64}$/),
});

function searchHit(font: FontFamily) {
  const href = catalogHref({ query: "", script: "", style: "" }, font.id);
  return { id: font.id, title: font.name, url: new URL(href, site).href };
}

function jsonResult<T extends Record<string, unknown>>(data: T) {
  return {
    structuredContent: data,
    content: [{ type: "text" as const, text: JSON.stringify(data) }],
  };
}

function describeFont(font: FontFamily) {
  const terms = font.usageTerms;
  return [
    `# ${font.name}`,
    `${font.family} · ${font.publisher} · ${font.script} · ${font.style}`,
    `${font.webfont ? "웹폰트 패키지" : "원본"} ${font.version}${font.build ? " · 빌드 " + font.build : ""}`,
    `굵기 ${font.weights.map(({ label, value }) => `${label} ${value}`).join(" · ")}`,
    `${font.webfont ? "공통" : "굵기당"} 코드포인트 ${font.codepoints.toLocaleString("ko-KR")}개`,
    "",
    "## 지원 범위",
    ...font.coverage.map(({ label, detail }) => `- ${label} · ${detail}`),
    "",
    "## 이용 조건",
    ...(terms
      ? [
          ...terms.summary.map(({ text }) => `- ${text}`),
          ...terms.rules.map(({ text }) => `- ${text}`),
          `[${terms.reference.name}](${terms.reference.href})`,
        ]
      : ["공개 이용 조건 미확인"]),
    "",
    ...(font.download
      ? [
          font.download.kind === "file"
            ? `[원본 다운로드 (${font.download.formats.join(", ").toUpperCase()})](${font.download.url})`
            : `[공식 다운로드](${font.download.url})`,
        ]
      : []),
    ...(font.downloads ? [`[웹폰트 ZIP](${font.downloads.webfonts.url})`] : []),
    ...(font.source ? [`[${font.download?.provider ?? "공식"} 배포처](${font.source})`] : []),
    ...(font.webfont
      ? [
          "",
          "## 웹폰트 CSS",
          `CSS 글꼴 이름 ${font.webfont.family}`,
          `설치 패키지 ${font.webfont.package}`,
          ...font.webfont.stylesheets.map(
            ({ weight, url }) => `- [${weight.replace(" ", "–")} CSS](${url})`,
          ),
        ]
      : []),
  ].join("\n");
}

function createFontServer() {
  const server = new McpServer(
    {
      name: "bunny-holes-fonts",
      title: "Bunny Holes Fonts",
      version: "1.0.0",
      websiteUrl: site.href,
    },
    {
      capabilities: { tools: { listChanged: false } },
      instructions:
        "Search by font name, publisher, script, or style. Fetch a font by ID for license conditions and versioned webfont CSS. Use download_bundles for the versioned archives of all hosted families.",
    },
  );

  server.registerTool(
    "search",
    {
      title: "글꼴 검색",
      description:
        "Search the font catalog using Korean or English keywords for a font name, publisher, script, or style. Use an empty query to browse the first 50 families.",
      inputSchema: z.object({ query: z.string().trim().max(120) }),
      outputSchema: z.object({ results: z.array(searchHitSchema) }),
      annotations: readOnly,
    },
    ({ query }) => {
      const matches = searchFonts({ query, script: "", style: "" });
      return jsonResult({ results: matches.slice(0, 50).map(searchHit) });
    },
  );

  server.registerTool(
    "fetch",
    {
      title: "글꼴 상세",
      description:
        "Fetch a font by its catalog ID from search. Returns the release, weights, Unicode coverage, license conditions and references, download URL, and available versioned webfont CSS.",
      inputSchema: z.object({ id: z.string().trim().min(1).max(100) }),
      outputSchema: searchHitSchema.extend({
        text: z.string(),
        metadata: z.record(z.string(), z.unknown()).optional(),
      }),
      annotations: readOnly,
    },
    ({ id }) => {
      const font = catalog.find((item) => item.id === id);
      if (!font) {
        return {
          isError: true,
          content: [{ type: "text", text: "등록된 글꼴 ID를 search 도구에서 확인해 주세요." }],
        };
      }

      return jsonResult({
        ...searchHit(font),
        text: describeFont(font),
        metadata: {
          family: font.family,
          publisher: font.publisher,
          script: font.script,
          style: font.style,
          version: font.version,
          versionKind: font.webfont ? "webfontPackage" : "original",
          ...(font.build ? { build: font.build } : {}),
          weights: font.weights,
          ...(font.webfont
            ? { commonCodepoints: font.codepoints, webfont: font.webfont }
            : { codepointsPerWeight: font.codepoints }),
          coverage: font.coverage,
          usageTerms: font.usageTerms ?? null,
          sourceUrl: font.source,
          download: font.download,
          ...(font.downloads ? { downloads: font.downloads } : {}),
        },
      });
    },
  );

  server.registerTool(
    "download_bundles",
    {
      title: "전체 글꼴 묶음 다운로드",
      description:
        "Get versioned ZIP URLs, byte sizes, and SHA-256 hashes for hosted CSS and WOFF2 assets or Fontsource npm packages. Use fetch for individual official downloads.",
      inputSchema: z.object({}),
      outputSchema: z.object({
        release: z.string(),
        fontCount: z.number().int(),
        webfonts: z.array(downloadAssetSchema),
        npmPackages: z.array(downloadAssetSchema),
      }),
      annotations: readOnly,
    },
    () =>
      jsonResult({
        release: publication.release,
        fontCount: publishedFontCount,
        webfonts: bundles.webfonts,
        npmPackages: bundles.npm,
      }),
  );

  return server;
}

const mcp = createMcpHandler(createFontServer, {
  responseMode: "sse",
  maxRequestBodySize: 64 * 1024,
});

interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
}

export default {
  fetch(request: Request, env: Env): Promise<Response> | Response {
    const url = new URL(request.url);
    if (url.pathname !== "/mcp") return env.ASSETS.fetch(request);

    const rejection =
      hostHeaderValidationResponse(request, allowedHosts) ??
      originValidationResponse(request, [url.hostname]);
    return rejection ?? mcp.fetch(request);
  },
};
