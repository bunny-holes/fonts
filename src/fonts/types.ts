interface Coverage {
  label: string;
  detail: string;
  unsupported?: true;
}

type UsageStatus = "conditional" | "prohibited" | "required" | "unverified";
export type UsageTopic = "commercial" | "modification" | "sale" | "copyright";

export interface UsageTerms {
  summary: readonly { topic: UsageTopic; label: string; value: string; status: UsageStatus }[];
  rules: readonly { text: string; status: "prohibited" | "required" }[];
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
  archive: string;
  source: string;
  usageTerms?: UsageTerms;
  specimen: string;
  thumbnail: string;
  weights: readonly { label: string; value: number }[];
  codepoints: string;
  coverage: readonly Coverage[];
}
