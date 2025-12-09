import { Link, createFileRoute, useNavigate } from '@tanstack/react-router';
import {
  Badge,
  Box,
  Button,
  Card,
  Group,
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
import {
  IconArrowLeft,
  IconBrandDocker,
  IconBrandGithub,
  IconBrandNpm,
  IconCheck,
  IconCode,
  IconPackage,
  IconRss,
} from '@tabler/icons-react';
import { useState } from 'react';
import { useCreateSubscription } from '../-api/subscriptions';
import classes from './new.module.css';

export const Route = createFileRoute('/dashboard/subscriptions/new')({
  component: NewSubscriptionPage,
});

const SOURCE_TYPES = [
  {
    value: 'github-release',
    label: 'GitHub Release',
    icon: IconBrandGithub,
    color: 'gray',
    placeholder: 'owner/repo (e.g., facebook/react)',
  },
  {
    value: 'github-tag',
    label: 'GitHub Tags',
    icon: IconBrandGithub,
    color: 'gray',
    placeholder: 'owner/repo (e.g., vercel/next.js)',
  },
  {
    value: 'docker',
    label: 'Docker Hub',
    icon: IconBrandDocker,
    color: 'blue',
    placeholder: 'image name (e.g., library/nginx)',
  },
  {
    value: 'ghcr',
    label: 'GitHub Container',
    icon: IconBrandGithub,
    color: 'gray',
    placeholder: 'owner/image (e.g., linuxserver/nginx)',
  },
  {
    value: 'npm',
    label: 'npm Package',
    icon: IconBrandNpm,
    color: 'red',
    placeholder: 'package name (e.g., react)',
  },
  {
    value: 'cargo',
    label: 'Cargo Crate',
    icon: IconPackage,
    color: 'orange',
    placeholder: 'crate name (e.g., serde)',
  },
  {
    value: 'advanced',
    label: 'Advanced',
    icon: IconCode,
    color: 'grape',
    placeholder: 'JSON configuration',
  },
  {
    value: 'rss',
    label: 'Custom RSS',
    icon: IconRss,
    color: 'violet',
    placeholder: 'RSS feed URL',
    comingSoon: true,
  },
];

function NewSubscriptionPage() {
  const navigate = useNavigate();
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const [includePrereleases, setIncludePrereleases] = useState<'yes' | 'no'>(
    'no',
  );
  const [architecture, setArchitecture] = useState<'all' | 'amd64' | 'arm64'>(
    'all',
  );
  const createMutation = useCreateSubscription();

  const form = useForm({
    initialValues: {
      source: '',
      name: '',
    },
    validate: {
      source: (value) => {
        if (!value.trim()) {
          return 'Source is required';
        }
        if (selectedType === 'advanced') {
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

  const handleSubmit = async (values: typeof form.values) => {
    if (!selectedType) return;

    try {
      // Build sourceConfig based on source type
      let sourceConfig: Record<string, unknown> = {};

      if (selectedType === 'advanced') {
        const parsed = JSON.parse(values.source);
        sourceConfig = { config: parsed };
      } else {
        switch (selectedType) {
          case 'github-release':
          case 'github-tag':
            sourceConfig = { repo: values.source.trim() };
            break;
          case 'docker':
          case 'ghcr':
            sourceConfig = { image: values.source.trim() };
            break;
          case 'npm':
            sourceConfig = { package: values.source.trim() };
            break;
          case 'cargo':
            sourceConfig = { crate: values.source.trim() };
            break;
          case 'rss':
            sourceConfig = { url: values.source.trim() };
            break;
        }
      }

      await createMutation.mutateAsync({
        name: values.name.trim() || null,
        source: selectedType as any,
        sourceConfig,
        includePrereleases:
          selectedType === 'github-release' ? includePrereleases : undefined,
        architecture: selectedType === 'docker' ? architecture : undefined,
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
              const isDisabled = source.comingSoon;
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
              <Text fw={600}>2. Configure Subscription</Text>

              {selectedType === 'advanced' ? (
                <Textarea
                  label="JSON Configuration"
                  placeholder='{"type": "custom", "config": {...}}'
                  rows={10}
                  resize="vertical"
                  required
                  {...form.getInputProps('source')}
                />
              ) : (
                <TextInput
                  label="Source"
                  placeholder={selectedSource.placeholder}
                  required
                  {...form.getInputProps('source')}
                />
              )}

              <TextInput
                label="Display Name (optional)"
                placeholder="Custom name for this subscription"
                {...form.getInputProps('name')}
              />

              {selectedType === 'github-release' && (
                <Select
                  label="Include Pre-releases"
                  data={[
                    { value: 'no', label: 'No - Only stable releases' },
                    { value: 'yes', label: 'Yes - Include pre-releases' },
                  ]}
                  value={includePrereleases}
                  onChange={(value) => {
                    if (value) setIncludePrereleases(value as 'yes' | 'no');
                  }}
                />
              )}

              {selectedType === 'docker' && (
                <Select
                  label="Architecture Filter"
                  data={[
                    { value: 'all', label: 'All architectures' },
                    { value: 'amd64', label: 'AMD64 only' },
                    { value: 'arm64', label: 'ARM64 only' },
                  ]}
                  value={architecture}
                  onChange={(value) => {
                    if (value)
                      setArchitecture(value as 'all' | 'amd64' | 'arm64');
                  }}
                />
              )}

              <Group justify="flex-end" mt="md">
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
            </Stack>
          </form>
        </Card>
      )}
    </Stack>
  );
}
