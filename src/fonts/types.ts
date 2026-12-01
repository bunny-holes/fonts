interface Coverage {
  label: string;
  detail: string;
}

type UsageStatus = "conditional" | "prohibited" | "required" | "unverified";

export interface UsageTerms {
  summary: readonly { label: string; value: string; status: UsageStatus }[];
  highlightedRestriction?: string;
  rules: readonly string[];
  reference: { name: string; href: string };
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
  description: string;
  archive: string;
  source: string;
  usageTerms?: UsageTerms;
  specimen: string;
  thumbnail: string;
  weights: readonly { label: string; value: number }[];
  codepoints: string;
  coverage: readonly Coverage[];
  coverageGuide?: string;
}
