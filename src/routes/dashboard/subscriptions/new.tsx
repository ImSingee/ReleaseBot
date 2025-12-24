import { Link, createFileRoute, useNavigate } from '@tanstack/react-router';
import {
  Alert,
  Badge,
  Box,
  Button,
  Card,
  Group,
  Paper,
  Select,
  Stack,
  Text,
  TextInput,
  Textarea,
  ThemeIcon,
  Title,
  UnstyledButton,
} from '@mantine/core';
import { useForm } from '@mantine/form';
import { useDisclosure } from '@mantine/hooks';
import {
  IconAlertTriangle,
  IconArrowLeft,
  IconBrandDocker,
  IconBrandGithub,
  IconBrandNpm,
  IconCheck,
  IconCode,
  IconEye,
  IconPackage,
  IconRss,
  IconSparkles,
} from '@tabler/icons-react';
import { useState } from 'react';
import {
  useCreateSubscription,
  usePreviewSubscriptionByConfig,
} from './-hooks';
import { PreviewVersionsDrawer } from './-components/PreviewVersionsDrawer';
import classes from './new.module.css';

export const Route = createFileRoute('/dashboard/subscriptions/new')({
  component: NewSubscriptionPage,
});

type SourceField =
  | 'owner'
  | 'repo'
  | 'image'
  | 'package'
  | 'org'
  | 'crate'
  | 'jsonConfig'
  | 'ignorePreRelease'
  | 'arch';

type QuickFillConfig = {
  description: string;
  placeholder: string;
  parseUrl: (url: string) => Record<string, string> | null;
};

type SourceType = {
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
 * @see https://anyfeed.zeabur.app/_/modules
 */
const SOURCE_TYPES: Array<SourceType> = [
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
      description: 'Paste a GHCR URL to auto-fill owner and image',
      placeholder: 'https://github.com/owner/repo/pkgs/container/image',
      parseUrl: (url) => {
        let match = url.match(
          /^https?:\/\/github\.com\/([^/]+)\/[^/]+\/pkgs\/container\/([^/]+)/,
        );
        if (!match) {
          match = url.match(/^https?:\/\/ghcr\.io\/([^/]+)\/([^/]+)/);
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

function NewSubscriptionPage() {
  const navigate = useNavigate();
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const createMutation = useCreateSubscription();
  const previewMutation = usePreviewSubscriptionByConfig();
  const [previewOpened, { open: openPreview, close: closePreview }] =
    useDisclosure(false);

  const form = useForm({
    initialValues: {
      name: '',
      // Common fields for different source types
      owner: '',
      repo: '',
      image: '',
      package: '',
      org: '',
      crate: '',
      // Advanced JSON configuration
      jsonConfig: '',
      // Options
      ignorePreRelease: false,
      arch: '',
    },
    validate: {
      name: (value) => {
        // Display name is required for advanced type
        if (selectedType === 'advanced' && !value.trim()) {
          return 'Display name is required for advanced subscriptions';
        }
        return null;
      },
      owner: (value) => {
        const source = SOURCE_TYPES.find((t) => t.value === selectedType);
        if (source?.fields.includes('owner') && !value.trim()) {
          return 'Owner is required';
        }
        return null;
      },
      repo: (value) => {
        const source = SOURCE_TYPES.find((t) => t.value === selectedType);
        if (source?.fields.includes('repo') && !value.trim()) {
          return 'Repository is required';
        }
        return null;
      },
      image: (value) => {
        const source = SOURCE_TYPES.find((t) => t.value === selectedType);
        if (source?.fields.includes('image') && !value.trim()) {
          return 'Image name is required';
        }
        return null;
      },
      package: (value) => {
        const source = SOURCE_TYPES.find((t) => t.value === selectedType);
        if (source?.fields.includes('package') && !value.trim()) {
          return 'Package name is required';
        }
        return null;
      },
      crate: (value) => {
        const source = SOURCE_TYPES.find((t) => t.value === selectedType);
        if (source?.fields.includes('crate') && !value.trim()) {
          return 'Crate name is required';
        }
        return null;
      },
      jsonConfig: (value) => {
        if (selectedType === 'advanced') {
          if (!value.trim()) {
            return 'JSON configuration is required';
          }
          try {
            JSON.parse(value);
            return null;
          } catch {
            return 'Invalid JSON format';
          }
        }
        return null;
      },
    },
  });

  const selectedSource = SOURCE_TYPES.find((t) => t.value === selectedType);

  const buildSubscriptionPayload = (values: typeof form.values) => {
    if (!selectedType) return null;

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
  };

  const handlePreview = () => {
    if (!selectedType) return;

    const validation = form.validate();
    if (validation.hasErrors) return;

    const payload = buildSubscriptionPayload(form.values);
    if (!payload) return;

    previewMutation.reset();
    openPreview();
    previewMutation.mutate(payload);
  };

  const handleSubmit = async (values: typeof form.values) => {
    if (!selectedType) return;

    try {
      const payload = buildSubscriptionPayload(values);
      if (!payload) return;

      await createMutation.mutateAsync({
        name: values.name.trim() || null,
        ...payload,
      });

      navigate({ to: '/dashboard/subscriptions' });
    } catch (error) {
      // Error is handled by the mutation hook
      console.error('Failed to create subscription:', error);
    }
  };

  return (
    <Stack gap="lg">
      {/* Page Header */}
      <Group gap="md">
        <Button
          component={Link}
          to="/dashboard/subscriptions"
          variant="subtle"
          color="gray"
          leftSection={<IconArrowLeft size={16} />}
          size="sm"
        >
          Back
        </Button>
      </Group>

      <Box>
        <Title order={2}>Add Subscription</Title>
        <Text c="dimmed" size="sm">
          Choose a source type and configure your subscription
        </Text>
      </Box>

      {/* Step 1: Select Source Type */}
      <Card withBorder radius="md" p="lg">
        <Stack gap="md">
          <Text fw={600}>1. Select Source Type</Text>
          <Box className={classes.sourceGrid}>
            {SOURCE_TYPES.map((source) => {
              const isSelected = selectedType === source.value;
              const isDisabled = source.comingSoon === true;
              return (
                <UnstyledButton
                  key={source.value}
                  onClick={() => !isDisabled && setSelectedType(source.value)}
                  className={classes.sourceOption}
                  data-selected={isSelected || undefined}
                  data-disabled={isDisabled || undefined}
                >
                  <Group gap="sm">
                    <ThemeIcon
                      size={40}
                      radius="md"
                      variant={isSelected ? 'filled' : 'light'}
                      color={source.color}
                      style={{ opacity: isDisabled ? 0.5 : 1 }}
                    >
                      <source.icon size={20} />
                    </ThemeIcon>
                    <Text
                      fw={500}
                      size="sm"
                      style={{ opacity: isDisabled ? 0.5 : 1 }}
                    >
                      {source.label}
                    </Text>
                  </Group>
                  {source.comingSoon && (
                    <Badge
                      size="xs"
                      variant="light"
                      color="gray"
                      className={classes.comingSoon}
                    >
                      Coming Soon
                    </Badge>
                  )}
                  {isSelected && (
                    <ThemeIcon
                      size={20}
                      radius="xl"
                      color="green"
                      variant="filled"
                      className={classes.checkIcon}
                    >
                      <IconCheck size={12} />
                    </ThemeIcon>
                  )}
                </UnstyledButton>
              );
            })}
          </Box>
        </Stack>
      </Card>

      {/* Step 2: Configure Subscription */}
      {selectedType && selectedSource && (
        <Card withBorder radius="md" p="lg">
          <form onSubmit={form.onSubmit(handleSubmit)}>
            <Stack gap="md">
              <Box>
                <Text fw={600}>2. Configure Subscription</Text>
                <Text size="sm" c="dimmed">
                  {selectedSource.description}
                </Text>
              </Box>

              {/* Warning for Advanced source type */}
              {selectedType === 'advanced' && (
                <Alert
                  variant="light"
                  color="yellow"
                  title="The documentation for this feature has not been written yet.
                  Please do not use this feature unless you know what you are
                  doing (e.g., support asked you to use it)."
                  icon={<IconAlertTriangle size={18} />}
                  className={classes.advancedWarning}
                />
              )}

              {/* Quick Fill - for source types with quickFill config */}
              {selectedSource.quickFill && (
                <Paper p="md" radius="md" className={classes.quickFillCard}>
                  <div className={classes.quickFillHeader}>
                    <IconSparkles size={16} className={classes.quickFillIcon} />
                    <span className={classes.quickFillTitle}>Quick Fill</span>
                  </div>
                  <TextInput
                    description={selectedSource.quickFill.description}
                    placeholder={selectedSource.quickFill.placeholder}
                    onChange={(event) => {
                      const url = event.currentTarget.value;
                      const parsed = selectedSource.quickFill?.parseUrl(url);
                      if (parsed) {
                        Object.entries(parsed).forEach(([field, value]) => {
                          form.setFieldValue(field, value);
                        });
                      }
                    }}
                  />
                </Paper>
              )}

              {/* Owner field - for GitHub and container registries */}
              {selectedSource.fields.includes('owner') && (
                <TextInput
                  label="Owner"
                  placeholder={
                    selectedType.startsWith('github')
                      ? 'GitHub username or organization (e.g., facebook)'
                      : selectedType === 'dockerhub-image-tag'
                        ? 'Image owner (use _ or library for official images)'
                        : 'Owner name'
                  }
                  required
                  {...form.getInputProps('owner')}
                />
              )}

              {/* Repo field - for GitHub sources */}
              {selectedSource.fields.includes('repo') && (
                <TextInput
                  label="Repository"
                  placeholder="Repository name (e.g., react)"
                  required
                  {...form.getInputProps('repo')}
                />
              )}

              {/* Image field - for container registries */}
              {selectedSource.fields.includes('image') && (
                <TextInput
                  label="Image Name"
                  placeholder="Container image name (e.g., nginx)"
                  required
                  {...form.getInputProps('image')}
                />
              )}

              {/* Org field - for npm (optional) */}
              {selectedSource.fields.includes('org') && (
                <TextInput
                  label="Organization / Scope (optional)"
                  placeholder="NPM scope with @ (e.g., @babel)"
                  {...form.getInputProps('org')}
                />
              )}

              {/* Package field - for npm */}
              {selectedSource.fields.includes('package') && (
                <TextInput
                  label="Package Name"
                  placeholder="NPM package name (e.g., core for @babel/core)"
                  required
                  {...form.getInputProps('package')}
                />
              )}

              {/* Crate field - for Cargo */}
              {selectedSource.fields.includes('crate') && (
                <TextInput
                  label="Crate Name"
                  placeholder="Rust crate name (e.g., serde)"
                  required
                  {...form.getInputProps('crate')}
                />
              )}

              {/* JSON Config field - for Advanced */}
              {selectedSource.fields.includes('jsonConfig') && (
                <Textarea
                  label="JSON Configuration"
                  description="Raw anyfeed Dynamic API request body"
                  placeholder={`{
  "source": {
    "type": "module",
    "id": "github-release",
    "params": { "owner": "facebook", "repo": "react" }
  }
}`}
                  rows={10}
                  resize="vertical"
                  required
                  {...form.getInputProps('jsonConfig')}
                />
              )}

              {/* Display Name - required for advanced, optional for others */}
              <TextInput
                label={
                  selectedType === 'advanced'
                    ? 'Display Name'
                    : 'Display Name (optional)'
                }
                placeholder="Custom name for this subscription"
                required={selectedType === 'advanced'}
                {...form.getInputProps('name')}
              />

              {/* ignorePreRelease option - for GitHub releases */}
              {selectedSource.fields.includes('ignorePreRelease') && (
                <Select
                  label="Pre-release Filter"
                  data={[
                    { value: 'false', label: 'Include pre-releases' },
                    {
                      value: 'true',
                      label: 'Ignore pre-releases (stable only)',
                    },
                  ]}
                  value={String(form.values.ignorePreRelease)}
                  onChange={(value) => {
                    form.setFieldValue('ignorePreRelease', value === 'true');
                  }}
                />
              )}

              {/* Architecture option - for container registries */}
              {selectedSource.fields.includes('arch') && (
                <Select
                  label="Architecture Filter (optional)"
                  placeholder="All architectures"
                  clearable
                  data={[
                    { value: 'amd64', label: 'AMD64 only' },
                    { value: 'arm64', label: 'ARM64 only' },
                  ]}
                  value={form.values.arch || null}
                  onChange={(value) => {
                    form.setFieldValue('arch', value || '');
                  }}
                />
              )}

              <Group justify="space-between" mt="md">
                <Button
                  type="button"
                  variant="light"
                  color="blue"
                  leftSection={<IconEye size={16} />}
                  onClick={handlePreview}
                  loading={previewMutation.isPending}
                >
                  Preview Versions
                </Button>
                <Group>
                  <Button
                    variant="default"
                    component={Link}
                    to="/dashboard/subscriptions"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    variant="gradient"
                    gradient={{ from: 'violet', to: 'indigo' }}
                    loading={createMutation.isPending}
                  >
                    Create Subscription
                  </Button>
                </Group>
              </Group>
            </Stack>
          </form>
        </Card>
      )}

      <PreviewVersionsDrawer
        opened={previewOpened}
        onClose={closePreview}
        isLoading={previewMutation.isPending}
        data={previewMutation.data}
        error={previewMutation.error}
      />
    </Stack>
  );
}
