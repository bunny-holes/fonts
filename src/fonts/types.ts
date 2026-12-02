import type { FontDownloads } from "./downloads";

interface Coverage {
  label: string;
  detail: string;
  unsupported?: boolean;
}

type UsageStatus = "allowed" | "conditional" | "prohibited" | "required" | "unverified";
export type UsageTopic = "commercial" | "modification" | "sale" | "copyright" | "unverified";

export interface UsageTerms {
  spdx?: string;
  summary: readonly { topic: UsageTopic; text: string; status: UsageStatus }[];
  rules: readonly { text: string; status: "prohibited" | "required" }[];
  reference: { name: string; href: string };
}

export interface WebFont {
  family: string;
  package: string;
  stylesheets: readonly { weight: string; url: string; importPath: string }[];
}

export interface FontFamily {
  id: string;
  name: string;
  family: string;
  publisher: string;
  script: string;
  style: string;
  aliases?: readonly string[];
  version: string;
  build?: string;
  archive: string;
  downloads?: FontDownloads;
  formats: readonly string[];
  source: string;
  usageTerms?: UsageTerms;
  webfont?: WebFont;
  weights: readonly { label: string; value: number }[];
  codepoints: number;
  coverage: readonly Coverage[];
}
