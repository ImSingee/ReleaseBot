import { Link, createFileRoute, useNavigate } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import {
  Badge,
  Box,
  Button,
  Card,
  Code,
  Group,
  Loader,
  Stack,
  Switch,
  Text,
  ThemeIcon,
  Title,
} from '@mantine/core';
import {
  IconArrowLeft,
  IconBrandDocker,
  IconBrandGithub,
  IconBrandNpm,
  IconCode,
  IconExternalLink,
  IconPackage,
  IconRss,
  IconTrash,
} from '@tabler/icons-react';
import { toast } from 'sonner';
import {
  subscriptionsQueryOptions,
  useDeleteSubscription,
  useToggleSubscription,
} from '../-api/subscriptions';

export const Route = createFileRoute('/dashboard/subscriptions/$id')({
  component: SubscriptionDetailPage,
});

const SOURCE_ICONS: Record<string, typeof IconBrandGithub> = {
  'github-release': IconBrandGithub,
  'github-tag': IconBrandGithub,
  docker: IconBrandDocker,
  ghcr: IconBrandGithub,
  npm: IconBrandNpm,
  cargo: IconPackage,
  advanced: IconCode,
  rss: IconRss,
};

const SOURCE_COLORS: Record<string, string> = {
  'github-release': 'gray',
  'github-tag': 'gray',
  docker: 'blue',
  ghcr: 'gray',
  npm: 'red',
  cargo: 'orange',
  advanced: 'grape',
  rss: 'violet',
};

function getSourceDisplayName(subscription: any): string {
  const config = subscription.sourceConfig;
  switch (subscription.source) {
    case 'github-release':
    case 'github-tag':
      return (config as { repo: string }).repo;
    case 'docker':
    case 'ghcr':
      return (config as { image: string }).image;
    case 'npm':
      return (config as { package: string }).package;
    case 'cargo':
      return (config as { crate: string }).crate;
    case 'advanced':
      return 'Advanced Configuration';
    case 'rss':
      return (config as { url: string }).url;
    default:
      return subscription.source;
  }
}

function getSourceUrl(subscription: any): string | null {
  const config = subscription.sourceConfig;
  switch (subscription.source) {
    case 'github-release':
    case 'github-tag': {
      const repo = (config as { repo: string }).repo;
      return `https://github.com/${repo}`;
    }
    case 'docker': {
      const image = (config as { image: string }).image;
      return `https://hub.docker.com/r/${image}`;
    }
    case 'ghcr': {
      const image = (config as { image: string }).image;
      return `https://github.com/${image}`;
    }
    case 'npm': {
      const packageName = (config as { package: string }).package;
      return `https://www.npmjs.com/package/${packageName}`;
    }
    case 'cargo': {
      const crate = (config as { crate: string }).crate;
      return `https://crates.io/crates/${crate}`;
    }
    case 'rss': {
      return (config as { url: string }).url;
    }
    default:
      return null;
  }
}

function SubscriptionDetailPage() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const { data: subscriptions = [], isLoading } = useQuery(
    subscriptionsQueryOptions,
  );
  const deleteMutation = useDeleteSubscription();
  const toggleMutation = useToggleSubscription();

  const subscription = subscriptions.find((sub) => sub.id === id);

  const handleDelete = async () => {
    if (confirm('Are you sure you want to delete this subscription?')) {
      await deleteMutation.mutateAsync({ id });
      navigate({ to: '/dashboard/subscriptions' });
    }
  };

  if (isLoading) {
    return (
      <Stack gap="lg" align="center" py="xl">
        <Loader size="lg" />
        <Text c="dimmed">Loading subscription...</Text>
      </Stack>
    );
  }

  if (!subscription) {
    return (
      <Stack gap="lg">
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
        <Card withBorder radius="md" p="xl">
          <Text ta="center" c="dimmed">
            Subscription not found
          </Text>
        </Card>
      </Stack>
    );
  }

  // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
  const Icon = SOURCE_ICONS[subscription.source] || IconPackage;

  const color = SOURCE_COLORS[subscription.source] || 'gray';
  const sourceUrl = getSourceUrl(subscription);
  const displayName = subscription.name || getSourceDisplayName(subscription);
  const sourceDisplay = getSourceDisplayName(subscription);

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

      {/* Subscription Info */}
      <Card withBorder radius="md" p="lg">
        <Stack gap="md">
          <Group justify="space-between" wrap="wrap">
            <Group gap="md">
              <ThemeIcon size={64} radius="md" variant="light" color={color}>
                <Icon size={32} />
              </ThemeIcon>
              <Box>
                <Title order={3}>{displayName}</Title>
                <Text size="sm" c="dimmed" mt={4}>
                  {sourceDisplay}
                </Text>
              </Box>
            </Group>
            <Group gap="sm">
              <Badge
                size="lg"
                variant="light"
                color={subscription.enabled ? 'green' : 'gray'}
              >
                {subscription.enabled ? 'Active' : 'Paused'}
              </Badge>
              <Switch
                label="Enabled"
                checked={subscription.enabled}
                onChange={(e) => {
                  toggleMutation.mutate({ id: subscription.id });
                }}
                disabled={toggleMutation.isPending}
                size="md"
              />
            </Group>
          </Group>
        </Stack>
      </Card>

      {/* Details */}
      <Card withBorder radius="md" p="lg">
        <Stack gap="md">
          <Title order={4}>Details</Title>

          <Group gap="xs" align="flex-start">
            <Text fw={500} size="sm" style={{ minWidth: 120 }}>
              Source Type:
            </Text>
            <Badge variant="light" color={color}>
              {subscription.source}
            </Badge>
          </Group>

          <Group gap="xs" align="flex-start">
            <Text fw={500} size="sm" style={{ minWidth: 120 }}>
              Display Name:
            </Text>
            <Text size="sm">{subscription.name || '(Not set)'}</Text>
          </Group>

          {sourceUrl && (
            <Group gap="xs" align="flex-start">
              <Text fw={500} size="sm" style={{ minWidth: 120 }}>
                Source URL:
              </Text>
              <Button
                component="a"
                href={sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                variant="subtle"
                size="xs"
                leftSection={<IconExternalLink size={14} />}
              >
                Open Source
              </Button>
            </Group>
          )}

          <Group gap="xs" align="flex-start">
            <Text fw={500} size="sm" style={{ minWidth: 120 }}>
              Configuration:
            </Text>
            <Code block style={{ flex: 1, maxWidth: '100%' }}>
              {JSON.stringify(subscription.sourceConfig, null, 2)}
            </Code>
          </Group>

          {subscription.lastVersion && (
            <Group gap="xs" align="flex-start">
              <Text fw={500} size="sm" style={{ minWidth: 120 }}>
                Last Version:
              </Text>
              <Badge size="sm" variant="light" color="violet">
                {subscription.lastVersion}
              </Badge>
            </Group>
          )}

          {subscription.lastCheckedAt && (
            <Group gap="xs" align="flex-start">
              <Text fw={500} size="sm" style={{ minWidth: 120 }}>
                Last Checked:
              </Text>
              <Text size="sm">
                {new Date(subscription.lastCheckedAt).toLocaleString()}
              </Text>
            </Group>
          )}

          <Group gap="xs" align="flex-start">
            <Text fw={500} size="sm" style={{ minWidth: 120 }}>
              Created:
            </Text>
            <Text size="sm">
              {new Date(subscription.createdAt).toLocaleString()}
            </Text>
          </Group>

          <Group gap="xs" align="flex-start">
            <Text fw={500} size="sm" style={{ minWidth: 120 }}>
              Updated:
            </Text>
            <Text size="sm">
              {new Date(subscription.updatedAt).toLocaleString()}
            </Text>
          </Group>
        </Stack>
      </Card>

      {/* Actions */}
      <Group justify="flex-end">
        <Button
          variant="light"
          color="red"
          leftSection={<IconTrash size={16} />}
          onClick={handleDelete}
          loading={deleteMutation.isPending}
        >
          Delete Subscription
        </Button>
      </Group>
    </Stack>
  );
}
