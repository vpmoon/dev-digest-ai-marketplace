export const en = {
  brand: {
    name: 'dev-digest-ai-marketplace',
    github: 'GitHub',
    repository: 'Repository',
    license: 'MIT license',
    specVersion: 'Spec v1',
  },

  common: {
    loading: 'Loading…',
    copy: 'Copy',
    copied: 'Copied!',
    viewOnGitHub: 'View on GitHub',
  },

  mainPage: {
    headline: 'Find a Claude Code plugin. See everything it does before you install.',
    search: {
      label: 'Search plugins, skills, agents and commands',
      placeholder: 'Search plugins, skills, agents, commands',
      clear: 'Clear',
    },
    status: {
      filtered: (hits: number, total: number, lastUpdated?: string) =>
        `${hits} of ${total} plugin${total === 1 ? '' : 's'}${lastUpdated ? ` · last updated ${lastUpdated}` : ''}`,
      all: (total: number, lastUpdated?: string) =>
        `${total} plugin${total === 1 ? '' : 's'}${lastUpdated ? ` · last updated ${lastUpdated}` : ''}`,
    },
    indexError: (message: string) => `Could not load the index (${message}).`,
    noResults: {
      heading: (query: string) => `No plugins match “${query}”.`,
      body: 'Request one by opening an issue. The contributing guide explains what to include.',
      requestPlugin: 'Request a plugin',
      showAll: 'Show all plugins',
    },
    empty: {
      heading: 'The marketplace is empty — be the first to contribute!',
      body: 'Add a plugin folder, register it in',
      bodyAfterFile: ', and it shows up here after the next build.',
      file: 'marketplace.json',
      readGuide: 'Read the contributing guide',
      sample: {
        name: 'your-plugin-name',
        version: 'v1.0.0',
        description: 'Short description from plugin.json',
        skills: 'skills',
        agents: 'agents',
        commands: 'commands',
        hooks: 'hooks',
      },
    },
  },

  pluginPage: {
    allPlugins: 'All plugins',
    onThisPage: 'On this page',
    indexError: (message: string) => `Could not load the index (${message}).`,
    sections: {
      overview: 'Overview',
      install: 'Install',
      readme: 'README',
      skills: 'Skills',
      agents: 'Agents',
      commands: 'Commands',
      hooks: 'Hooks',
      changelog: 'Changelog',
    },
    install: {
      intro: 'Install the plugin:',
      firstTime: 'First time? Add the marketplace before you install:',
    },
    overview: {
      keys: {
        name: 'name',
        displayName: 'displayName',
        version: 'version',
        license: 'license',
        author: 'author',
        keywords: 'keywords',
        source: 'source',
      },
    },
    hooks: {
      summary: (count: number, names: string) =>
        `${count} hook${count === 1 ? '' : 's'}: ${names}`,
    },
    changelog: {
      currentVersion: 'Current version',
    },
    stats: {
      sentence: (parts: Array<{ count: number; label: string }>) =>
        parts
          .filter((p) => p.count > 0)
          .map((p) => `${p.count} ${p.label}${p.count === 1 ? '' : 's'}`)
          .join(' · '),
      labels: {
        skill: 'skill',
        agent: 'agent',
        command: 'command',
        hook: 'hook',
      },
    },
  },

  notFoundPage: {
    pageNotFound: 'Page not found.',
    pluginPrefix: 'Plugin',
    pluginSuffix: 'not found.',
    body: 'It may have been removed.',
    backToSearch: 'Back to search',
  },

  pluginCard: {
    copyInstall: 'Copy install',
    foundInPrefix: 'Found in',
    aria: {
      copyInstall: (name: string) => `Copy install command for ${name}`,
      openGithub: (name: string) => `Open ${name} on GitHub`,
    },
  },

  copyBlock: {
    aria: {
      copyCommand: (command: string) => `Copy command: ${command}`,
    },
  },

  artifactAccordion: {
    toolsAndPermissions: 'Tools and permissions',
    tableKeys: {
      name: 'name',
      description: 'description',
    },
  },
} as const;

export type Translations = typeof en;
