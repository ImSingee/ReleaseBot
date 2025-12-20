import { z } from 'zod';
import type {
  SubscriptionSourceConfig,
  SubscriptionSourceType,
} from '~/db/schema';

export const PreviewSubscriptionInputSchema = z.object({
  source: z.enum([
    'github-release',
    'github-tag',
    'github-commit',
    'dockerhub-image-tag',
    'ghcr-image-tag',
    'npm-version',
    'cargo-version',
    'advanced',
  ]),
  sourceConfig: z.record(z.string(), z.unknown()),
});

export type PreviewSubscriptionInput = z.infer<
  typeof PreviewSubscriptionInputSchema
>;

export function buildSubscriptionSourceConfig(
  data: PreviewSubscriptionInput,
): SubscriptionSourceConfig {
  // Build sourceConfig based on source type
  let sourceConfig: SubscriptionSourceConfig;

  const source: SubscriptionSourceType = data.source;
  switch (source) {
    case 'github-release':
      sourceConfig = {
        type: 'github-release',
        params: {
          owner: data.sourceConfig.owner as string,
          repo: data.sourceConfig.repo as string,
          ignorePreRelease: data.sourceConfig.ignorePreRelease as
            | boolean
            | undefined,
        },
      };
      break;
    case 'github-tag':
      sourceConfig = {
        type: 'github-tag',
        params: {
          owner: data.sourceConfig.owner as string,
          repo: data.sourceConfig.repo as string,
        },
      };
      break;
    case 'github-commit':
      sourceConfig = {
        type: 'github-commit',
        params: {
          owner: data.sourceConfig.owner as string,
          repo: data.sourceConfig.repo as string,
        },
      };
      break;
    case 'dockerhub-image-tag':
      sourceConfig = {
        type: 'dockerhub-image-tag',
        params: {
          owner: data.sourceConfig.owner as string,
          image: data.sourceConfig.image as string,
          arch: data.sourceConfig.arch as string | undefined,
        },
      };
      break;
    case 'ghcr-image-tag':
      sourceConfig = {
        type: 'ghcr-image-tag',
        params: {
          owner: data.sourceConfig.owner as string,
          image: data.sourceConfig.image as string,
          arch: data.sourceConfig.arch as string | undefined,
        },
      };
      break;
    case 'npm-version':
      sourceConfig = {
        type: 'npm-version',
        params: {
          org: (data.sourceConfig.org as string) || undefined,
          package: data.sourceConfig.package as string,
        },
      };
      break;
    case 'cargo-version':
      sourceConfig = {
        type: 'cargo-version',
        params: {
          crate: data.sourceConfig.crate as string,
        },
      };
      break;
    case 'advanced':
      sourceConfig = {
        type: 'advanced',
        body: data.sourceConfig.body as Record<string, unknown>,
      };
      break;
    default:
      // Exhaustive check
      throw new Error(`Unsupported source type: ${source}`);
  }

  return sourceConfig;
}
