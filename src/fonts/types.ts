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
  weights: readonly { label: string; value: number }[];
  codepoints: string;
  coverage: readonly Coverage[];
  coverageGuide?: string;
}
