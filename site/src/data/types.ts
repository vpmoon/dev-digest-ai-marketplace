export type Artifact = {
  name: string;
  description: string;
  frontmatter: Record<string, string | string[]>;
  body: string;
  path?: string;
};

export type Plugin = {
  name: string;
  displayName?: string;
  version: string;
  description: string;
  license: string;
  author: { name: string; url?: string; email?: string };
  keywords: string[];
  readme: string;
  changelog: string;
  skills: Artifact[];
  agents: Artifact[];
  commands: Artifact[];
  hooks: {
    present: boolean;
    summary?: string[];
    raw?: unknown;
  };
  stats: {
    skillsCount: number;
    agentsCount: number;
    commandsCount: number;
    hooksCount: number;
  };
};

export type MarketplaceInfo = {
  name: string;
  owner: string;
  homepage: string;
  installCommandPrefix: string;
  marketplaceInstall: string;
  lastUpdated: string;
};

export type SearchIndex = {
  generatedAt: string;
  marketplace: MarketplaceInfo;
  plugins: Plugin[];
};
