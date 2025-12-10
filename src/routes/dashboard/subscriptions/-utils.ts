import {
  IconBrandDocker,
  IconBrandGithub,
  IconBrandNpm,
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
};

export const SOURCE_COLORS: Record<string, string> = {
  'github-release': 'gray',
  'github-tag': 'gray',
  'github-commit': 'gray',
  'dockerhub-image-tag': 'blue',
  'ghcr-image-tag': 'gray',
  'npm-version': 'red',
  'cargo-version': 'orange',
};

/**
 * Get source display name based on source config
 */
export function getSourceDisplayName(config: SubscriptionSourceConfig): string {
  switch (config.type) {
    case 'github-release':
    case 'github-tag':
    case 'github-commit':
      return `${config.owner}/${config.repo}`;
    case 'dockerhub-image-tag':
    case 'ghcr-image-tag':
      return `${config.owner}/${config.image}`;
    case 'npm-version':
      return config.org ? `${config.org}/${config.package}` : config.package;
    case 'cargo-version':
      return config.crate;
  }
}

/**
 * Get source URL for external link
 */
export function getSourceUrl(config: SubscriptionSourceConfig): string | null {
  switch (config.type) {
    case 'github-release':
    case 'github-tag':
    case 'github-commit':
      return `https://github.com/${config.owner}/${config.repo}`;
    case 'dockerhub-image-tag':
      if (config.owner === '_' || config.owner === 'library') {
        return `https://hub.docker.com/_/${config.image}`;
      }
      return `https://hub.docker.com/r/${config.owner}/${config.image}`;
    case 'ghcr-image-tag':
      return `https://github.com/${config.owner}/${config.image}/pkgs/container/${config.image}`;
    case 'npm-version': {
      const packageName = config.org
        ? `${config.org}/${config.package}`
        : config.package;
      return `https://www.npmjs.com/package/${packageName}`;
    }
    case 'cargo-version':
      return `https://crates.io/crates/${config.crate}`;
  }
}

/**
 * Get display name for a subscription (custom name or source display name)
 */
export function getSubscriptionDisplayName(subscription: Subscription): string {
  return subscription.name || getSourceDisplayName(subscription.sourceConfig);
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
