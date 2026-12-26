export interface LintResult {
  rule: string;
  level: 'error' | 'warning';
  message: string;
  path?: string;
}

export interface MarketplaceJson {
  name?: string;
  owner?: { name?: string };
  description?: string;
  plugins?: Array<{
    name?: string;
    source?: string;
    description?: string;
    version?: string;
  }>;
}

export interface PluginJson {
  name?: string;
  displayName?: string;
  version?: string;
  description?: string;
  author?: { name?: string; email?: string; url?: string } | string;
  license?: string;
  keywords?: string[];
}
