import {
  createMcpHandler,
  hostHeaderValidationResponse,
  localhostAllowedHostnames,
  McpServer,
  originValidationResponse,
} from "@modelcontextprotocol/server";
import * as z from "zod";
import {
  catalog,
  catalogHref,
  emptyCatalogFilters,
  fontKind,
  kinds,
  licenses,
  scripts,
  searchFonts,
  styles,
} from "./catalog";
import type { FontFamily } from "./fonts/types";
import { renderPageHtml, type FontImageMap } from "./ssr";

const site = new URL("https://fonts.xiyo.dev/");
const allowedHosts = [site.hostname, ...localhostAllowedHostnames()];
const readOnly = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
};
const searchHitSchema = z.object({ id: z.string(), title: z.string(), url: z.url() });

function searchHit(font: FontFamily) {
  const href = catalogHref(emptyCatalogFilters, font.id);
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
  const range = font.webfont?.weightRange;
  return [
    `# ${font.name}`,
    `${font.family} · ${font.publisher} · ${font.script} · ${font.style}`,
    `${font.webfont ? "웹폰트 패키지" : "원본"} ${font.version}${font.build ? " · 빌드 " + font.build : ""}`,
    range
      ? `가변 굵기 ${range.min}–${range.max}`
      : `굵기 ${font.weights.map(({ label, value }) => `${label} ${value}`).join(" · ")}`,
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
    ...(font.downloads?.webfonts ? [`[웹폰트 ZIP](${font.downloads.webfonts.url})`] : []),
    ...(font.downloads?.original ? [`[원본 ZIP](${font.downloads.original.url})`] : []),
    ...(font.source ? [`[${font.download?.provider ?? "공식"} 배포처](${font.source})`] : []),
    ...(font.webfont
      ? [
          "",
          "## 웹폰트 CSS",
          `CSS 글꼴 이름 ${font.webfont.family}`,
          ...(font.webfont.package ? [`설치 패키지 ${font.webfont.package}`] : []),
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
        "Search by font name or publisher and filter by script, style, font kind, weight, or license. Fetch a font by ID for license conditions, its official download, and versioned webfont CSS.",
    },
  );

  server.registerTool(
    "search",
    {
      title: "글꼴 검색",
      description:
        "Search in Korean or English. Use an empty query to browse up to 100 families. Optional filters combine, and a weight within a variable font's supported range matches that font.",
      inputSchema: z.object({
        query: z.string().trim().max(120),
        script: z.enum(scripts).optional().describe("Primary writing system"),
        style: z.enum(styles).optional().describe("Font style category"),
        kind: z.enum(kinds).optional().describe("Static or variable font"),
        weight: z.number().min(1).max(1000).optional().describe("Supported CSS font weight"),
        license: z.enum(licenses).optional().describe("SPDX identifier or publisher terms"),
      }),
      outputSchema: z.object({ results: z.array(searchHitSchema) }),
      annotations: readOnly,
    },
    (filters) => {
      const matches = searchFonts(filters);
      return jsonResult({ results: matches.slice(0, 100).map(searchHit) });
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
          kind: fontKind(font),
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

  return server;
}

const mcp = createMcpHandler(createFontServer, {
  responseMode: "sse",
  maxRequestBodySize: 64 * 1024,
});

interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
}

let cachedShell: Promise<{ template: string; images: FontImageMap }> | undefined;

function loadShell(env: Env, origin: string) {
  return (cachedShell ??= Promise.all([
    env.ASSETS.fetch(new Request(origin + "/index.html")).then((res) => res.text()),
    env.ASSETS.fetch(new Request(origin + "/_font-images.json"))
      .then((res) => (res.ok ? (res.json() as Promise<FontImageMap>) : {}))
      .catch(() => ({})),
  ])
    .then(([template, images]) => ({ template, images }))
    .catch((error) => {
      cachedShell = undefined;
      throw error;
    }));
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/mcp") {
      const rejection =
        hostHeaderValidationResponse(request, allowedHosts) ??
        originValidationResponse(request, [url.hostname]);
      return rejection ?? mcp.fetch(request);
    }

    if (
      (request.method === "GET" || request.method === "HEAD") &&
      (url.pathname === "/" || url.pathname === "/index.html")
    ) {
      const { template, images } = await loadShell(env, url.origin);
      const html = renderPageHtml(template, url, images);
      return new Response(request.method === "HEAD" ? null : html, {
        status: 200,
        headers: {
          "content-type": "text/html; charset=utf-8",
          "cache-control": "public, max-age=0, must-revalidate",
        },
      });
    }

    return env.ASSETS.fetch(request);
  },
};
