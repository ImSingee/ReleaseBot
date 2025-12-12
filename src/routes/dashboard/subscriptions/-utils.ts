import {
  IconBrandDocker,
  IconBrandGithub,
  IconBrandNpm,
  IconCode,
  IconPackage,
} from '@tabler/icons-react';
import type { Subscription, SubscriptionSourceConfig } from '~/db/schema';

export const SOURCE_ICONS: Record<string, typeof IconBrandGithub> = {
  'github-release': IconBrandGithub,
  'github-tag': IconBrandGithub,
  'github-commit': IconBrandGithub,
  'dockerhub-image-tag': IconBrandDocker,
  'ghcr-image-tag': IconBrandGithub,
  'npm-version': IconBrandNpm,
  'cargo-version': IconPackage,
  advanced: IconCode,
};

export const SOURCE_COLORS: Record<string, string> = {
  'github-release': 'gray',
  'github-tag': 'gray',
  'github-commit': 'gray',
  'dockerhub-image-tag': 'blue',
  'ghcr-image-tag': 'gray',
  'npm-version': 'red',
  'cargo-version': 'orange',
  advanced: 'grape',
};

/**
 * Get source display name based on source config
 */
export function getSourceDisplayName(
  config: SubscriptionSourceConfig,
): string | undefined {
  switch (config.type) {
    case 'github-release':
    case 'github-tag':
    case 'github-commit':
      return `${config.params.owner}/${config.params.repo}`;
    case 'dockerhub-image-tag':
    case 'ghcr-image-tag':
      return `${config.params.owner}/${config.params.image}`;
    case 'npm-version':
      return config.params.org
        ? `${config.params.org}/${config.params.package}`
        : config.params.package;
    case 'cargo-version':
      return config.params.crate;
    case 'advanced':
      // Advanced type doesn't have a standard display name
      return undefined;
  }
}

/**
 * Get source URL for external link
 */
export function getSourceUrl(config: SubscriptionSourceConfig): string | null {
  switch (config.type) {
    case 'github-release':
      return `https://github.com/${config.params.owner}/${config.params.repo}/releases`;
    case 'github-tag':
      return `https://github.com/${config.params.owner}/${config.params.repo}/tags`;
    case 'github-commit':
      return `https://github.com/${config.params.owner}/${config.params.repo}/commits`;
    case 'dockerhub-image-tag':
      if (config.params.owner === '_' || config.params.owner === 'library') {
        return `https://hub.docker.com/_/${config.params.image}`;
      }
      return `https://hub.docker.com/r/${config.params.owner}/${config.params.image}`;
    case 'ghcr-image-tag':
      return `https://github.com/${config.params.owner}/${config.params.image}/pkgs/container/${config.params.image}`;
    case 'npm-version': {
      const packageName = config.params.org
        ? `${config.params.org}/${config.params.package}`
        : config.params.package;
      return `https://www.npmjs.com/package/${packageName}`;
    }
    case 'cargo-version':
      return `https://crates.io/crates/${config.params.crate}`;
    case 'advanced':
      // Advanced type doesn't have a standard source URL
      return null;
  }
}

/**
 * Get display name for a subscription (custom name or source display name)
 */
export function getSubscriptionDisplayName(subscription: Subscription): string {
  return (
    subscription.name ||
    getSourceDisplayName(subscription.sourceConfig) ||
    'Advanced Subscription'
  );
}

/**
 * Get icon component for a source type
 */
export function getSourceIcon(
  sourceType: string,
): (typeof SOURCE_ICONS)[string] {
  if (sourceType in SOURCE_ICONS) {
    return SOURCE_ICONS[sourceType];
  }
  return IconPackage;
}

/**
 * Get color for a source type
 */
export function getSourceColor(sourceType: string): string {
  if (sourceType in SOURCE_COLORS) {
    return SOURCE_COLORS[sourceType];
  }
  return 'gray';
}
