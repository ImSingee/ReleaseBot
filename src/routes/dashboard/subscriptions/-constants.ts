import {
  IconBrandDocker,
  IconBrandGithub,
  IconBrandNpm,
  IconCode,
  IconPackage,
  IconRss,
} from '@tabler/icons-react';

export type SourceField =
  | 'owner'
  | 'repo'
  | 'image'
  | 'package'
  | 'org'
  | 'crate'
  | 'jsonConfig'
  | 'ignorePreRelease'
  | 'arch';

export type QuickFillConfig = {
  description: string;
  placeholder: string;
  parseUrl: (url: string) => Record<string, string> | null;
};

export type SourceType = {
  value: string;
  label: string;
  icon: typeof IconBrandGithub;
  color: string;
  description: string;
  fields: Array<SourceField>;
  comingSoon?: boolean;
  quickFill?: QuickFillConfig;
};

// Shared Quick Fill config for GitHub sources (release, tag, commit)
const githubQuickFill: QuickFillConfig = {
  description: 'Paste a GitHub URL to auto-fill owner and repo',
  placeholder: 'https://github.com/owner/repo',
  parseUrl: (url) => {
    const match = url.match(/^https?:\/\/github\.com\/([^/]+)\/([^/]+)/);
    if (match) {
      return { owner: match[1], repo: match[2] };
    }
    return null;
  },
};

/**
 * Source types aligned with anyfeed API module IDs
 * @see GET /_/modules on the configured Anyfeed server
 */
export const SOURCE_TYPES: Array<SourceType> = [
  {
    value: 'github-release',
    label: 'GitHub Release',
    icon: IconBrandGithub,
    color: 'gray',
    description: 'Track releases from a GitHub repository',
    fields: ['owner', 'repo', 'ignorePreRelease'],
    quickFill: githubQuickFill,
  },
  {
    value: 'github-tag',
    label: 'GitHub Tags',
    icon: IconBrandGithub,
    color: 'gray',
    description: 'Track tags from a GitHub repository',
    fields: ['owner', 'repo'],
    quickFill: githubQuickFill,
  },
  {
    value: 'github-commit',
    label: 'GitHub Commits',
    icon: IconBrandGithub,
    color: 'gray',
    description: 'Track commits from a GitHub repository',
    fields: ['owner', 'repo'],
    quickFill: githubQuickFill,
  },
  {
    value: 'dockerhub-image-tag',
    label: 'Docker Hub',
    icon: IconBrandDocker,
    color: 'blue',
    description: 'Track image tags from Docker Hub',
    fields: ['owner', 'image', 'arch'],
    quickFill: {
      description: 'Paste a Docker Hub URL to auto-fill owner and image',
      placeholder: 'https://hub.docker.com/r/owner/image',
      parseUrl: (url) => {
        const match = url.match(
          /^https?:\/\/hub\.docker\.com\/(?:r\/([^/]+)|(_))\/([^/]+)/,
        );
        if (match) {
          return { owner: match[2] ? '_' : match[1], image: match[3] };
        }
        return null;
      },
    },
  },
  {
    value: 'ghcr-image-tag',
    label: 'GitHub Container',
    icon: IconBrandGithub,
    color: 'gray',
    description: 'Track image tags from GitHub Container Registry',
    fields: ['owner', 'image', 'arch'],
    quickFill: {
      description:
        'Paste a GHCR docker pull command or GitHub Packages URL to auto-fill owner and image',
      placeholder: 'docker pull ghcr.io/owner/image:tag',
      parseUrl: (url) => {
        const trimmed = url.trim();
        if (!trimmed) {
          return null;
        }

        const pullMatch = trimmed.match(/^docker\s+pull\s+(.+)$/i);
        const input = pullMatch ? pullMatch[1].trim() : trimmed;

        let match = input.match(
          /^https?:\/\/github\.com\/([^/]+)\/[^/]+\/pkgs\/container\/([^/]+)/,
        );
        if (!match) {
          match = input.match(
            /^(?:https?:\/\/)?ghcr\.io\/([^/]+)\/([^/@:]+)(?:[@:][^/]+)?$/i,
          );
        }
        if (match) {
          return { owner: match[1], image: match[2] };
        }
        return null;
      },
    },
  },
  {
    value: 'npm-version',
    label: 'npm Package',
    icon: IconBrandNpm,
    color: 'red',
    description: 'Track versions of an npm package',
    fields: ['org', 'package'],
    quickFill: {
      description: 'Paste an npm URL to auto-fill package info',
      placeholder: 'https://www.npmjs.com/package/@org/package',
      parseUrl: (url) => {
        const match = url.match(
          /^https?:\/\/(?:www\.)?npmjs\.com\/package\/(?:(@[^/]+)\/)?([^/]+)/,
        );
        if (match) {
          return { org: match[1] || '', package: match[2] };
        }
        return null;
      },
    },
  },
  {
    value: 'cargo-version',
    label: 'Cargo Crate',
    icon: IconPackage,
    color: 'orange',
    description: 'Track versions of a Rust crate',
    fields: ['crate'],
    quickFill: {
      description: 'Paste a crates.io URL to auto-fill crate name',
      placeholder: 'https://crates.io/crates/serde',
      parseUrl: (url) => {
        const match = url.match(/^https?:\/\/crates\.io\/crates\/([^/]+)/);
        if (match) {
          return { crate: match[1] };
        }
        return null;
      },
    },
  },
  {
    value: 'advanced',
    label: 'Advanced',
    icon: IconCode,
    color: 'grape',
    description: 'Configure a custom anyfeed source with JSON',
    fields: ['jsonConfig'],
  },
  {
    value: 'rss',
    label: 'Custom RSS',
    icon: IconRss,
    color: 'violet',
    description: 'Subscribe to a custom RSS feed',
    fields: [],
    comingSoon: true,
  },
];

export type SubscriptionFormValues = {
  name: string;
  owner: string;
  repo: string;
  image: string;
  package: string;
  org: string;
  crate: string;
  jsonConfig: string;
  ignorePreRelease: boolean;
  arch: string;
  enabled: boolean;
};

export const DEFAULT_FORM_VALUES: SubscriptionFormValues = {
  name: '',
  owner: '',
  repo: '',
  image: '',
  package: '',
  org: '',
  crate: '',
  jsonConfig: '',
  ignorePreRelease: false,
  arch: '',
  enabled: true,
};

/**
 * Build subscription payload from form values
 */
export function buildSubscriptionPayload(
  selectedType: string,
  values: SubscriptionFormValues,
) {
  // Build sourceConfig based on source type
  const sourceConfig: Record<string, unknown> = {};

  switch (selectedType) {
    case 'github-release':
    case 'github-tag':
    case 'github-commit':
      sourceConfig.owner = values.owner.trim();
      sourceConfig.repo = values.repo.trim();
      if (selectedType === 'github-release' && values.ignorePreRelease) {
        sourceConfig.ignorePreRelease = true;
      }
      break;
    case 'dockerhub-image-tag':
    case 'ghcr-image-tag':
      sourceConfig.owner = values.owner.trim();
      sourceConfig.image = values.image.trim();
      if (values.arch) {
        sourceConfig.arch = values.arch;
      }
      break;
    case 'npm-version':
      if (values.org.trim()) {
        sourceConfig.org = values.org.trim();
      }
      sourceConfig.package = values.package.trim();
      break;
    case 'cargo-version':
      sourceConfig.crate = values.crate.trim();
      break;
    case 'advanced':
      sourceConfig.body = JSON.parse(values.jsonConfig);
      break;
  }

  return {
    source: selectedType as any,
    sourceConfig,
  };
}
