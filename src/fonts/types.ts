interface Coverage {
  label: string;
  detail: string;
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
  usageTerms?: string;
  specimen: string;
  thumbnail: string;
  fallback: string;
  weights: readonly { label: string; value: number; file: string }[];
  codepoints: string;
  coverage: readonly Coverage[];
  repository?: string;
  guides?: {
    coverage?: string;
    frameworks?: string;
    release?: { label: string; href: string };
  };
}
