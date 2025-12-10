import { Link, createFileRoute, useNavigate } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import {
  ActionIcon,
  Badge,
  Box,
  Button,
  Card,
  Group,
  Loader,
  Menu,
  Paper,
  SegmentedControl,
  Stack,
  Switch,
  Text,
  TextInput,
  ThemeIcon,
  Title,
  Tooltip,
} from '@mantine/core';
import {
  IconBrandDocker,
  IconBrandGithub,
  IconBrandNpm,
  IconDots,
  IconEdit,
  IconExternalLink,
  IconList,
  IconPackage,
  IconPlus,
  IconSearch,
  IconTrash,
} from '@tabler/icons-react';
import { useState } from 'react';
import {
  subscriptionsQueryOptions,
  useDeleteSubscription,
  useToggleSubscription,
} from '../-api/subscriptions';
import classes from './index.module.css';
import type { Subscription } from '../-api/subscriptions';

export const Route = createFileRoute('/dashboard/subscriptions/')({
  component: SubscriptionsPage,
});

const SOURCE_ICONS: Record<string, typeof IconBrandGithub> = {
  'github-release': IconBrandGithub,
  'github-tag': IconBrandGithub,
  'github-commit': IconBrandGithub,
  'dockerhub-image-tag': IconBrandDocker,
  'ghcr-image-tag': IconBrandGithub,
  'npm-version': IconBrandNpm,
  'cargo-version': IconPackage,
};

const SOURCE_COLORS: Record<string, string> = {
  'github-release': 'gray',
  'github-tag': 'gray',
  'github-commit': 'gray',
  'dockerhub-image-tag': 'blue',
  'ghcr-image-tag': 'gray',
  'npm-version': 'red',
  'cargo-version': 'orange',
};

function getSourceDisplayName(subscription: Subscription): string {
  const config = subscription.sourceConfig;
  switch (subscription.source) {
    case 'github-release':
    case 'github-tag':
    case 'github-commit': {
      const c = config as { owner: string; repo: string };
      return `${c.owner}/${c.repo}`;
    }
    case 'dockerhub-image-tag':
    case 'ghcr-image-tag': {
      const c = config as { owner: string; image: string };
      return `${c.owner}/${c.image}`;
    }
    case 'npm-version': {
      const c = config as { org?: string; package: string };
      return c.org ? `${c.org}/${c.package}` : c.package;
    }
    case 'cargo-version':
      return (config as { crate: string }).crate;
    default:
      return subscription.source;
  }
}

function getSourceUrl(subscription: Subscription): string | null {
  const config = subscription.sourceConfig;
  switch (subscription.source) {
    case 'github-release':
    case 'github-tag':
    case 'github-commit': {
      const c = config as { owner: string; repo: string };
      return `https://github.com/${c.owner}/${c.repo}`;
    }
    case 'dockerhub-image-tag': {
      const c = config as { owner: string; image: string };
      // For official images, use library path
      if (c.owner === '_' || c.owner === 'library') {
        return `https://hub.docker.com/_/${c.image}`;
      }
      return `https://hub.docker.com/r/${c.owner}/${c.image}`;
    }
    case 'ghcr-image-tag': {
      const c = config as { owner: string; image: string };
      return `https://github.com/${c.owner}/${c.image}/pkgs/container/${c.image}`;
    }
    case 'npm-version': {
      const c = config as { org?: string; package: string };
      const packageName = c.org ? `${c.org}/${c.package}` : c.package;
      return `https://www.npmjs.com/package/${packageName}`;
    }
    case 'cargo-version': {
      const crate = (config as { crate: string }).crate;
      return `https://crates.io/crates/${crate}`;
    }
    default:
      return null;
  }
}

function SubscriptionsPage() {
  const navigate = useNavigate();
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');

  const { data: subscriptions = [], isLoading } = useQuery(
    subscriptionsQueryOptions,
  );
  const deleteMutation = useDeleteSubscription();
  const toggleMutation = useToggleSubscription();

  const filteredSubscriptions = subscriptions.filter((sub: Subscription) => {
    if (filter !== 'all') {
      if (filter === 'github' && !sub.source.startsWith('github')) return false;
      if (filter === 'docker' && !sub.source.includes('image-tag'))
        return false;
      if (filter === 'npm' && sub.source !== 'npm-version') return false;
      if (filter === 'cargo' && sub.source !== 'cargo-version') return false;
    }
    if (search) {
      const searchLower = search.toLowerCase();
      const nameMatch = sub.name?.toLowerCase().includes(searchLower);
      const sourceMatch = getSourceDisplayName(sub)
        .toLowerCase()
        .includes(searchLower);
      if (!nameMatch && !sourceMatch) return false;
    }
    return true;
  });

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to delete this subscription?')) {
      await deleteMutation.mutateAsync({ id });
    }
  };

  if (isLoading) {
    return (
      <Stack gap="lg" align="center" py="xl">
        <Loader size="lg" />
        <Text c="dimmed">Loading subscriptions...</Text>
      </Stack>
    );
  }

  return (
    <Stack gap="lg">
      {/* Page Header */}
      <Group justify="space-between" wrap="wrap">
        <Box>
          <Title order={2}>Subscriptions</Title>
          <Text c="dimmed" size="sm">
            Manage your release subscriptions
          </Text>
        </Box>
        <Button
          component={Link}
          to="/dashboard/subscriptions/new"
          leftSection={<IconPlus size={16} />}
          variant="gradient"
          gradient={{ from: 'violet', to: 'indigo' }}
        >
          Add Subscription
        </Button>
      </Group>

      {/* Filters */}
      <Card withBorder radius="md" p="md">
        <Group justify="space-between" wrap="wrap" gap="md">
          <TextInput
            placeholder="Search subscriptions..."
            leftSection={<IconSearch size={16} />}
            value={search}
            onChange={(e) => setSearch(e.currentTarget.value)}
            style={{ flex: 1, minWidth: 200 }}
          />
          <SegmentedControl
            value={filter}
            onChange={setFilter}
            data={[
              { label: 'All', value: 'all' },
              { label: 'GitHub', value: 'github' },
              { label: 'Docker', value: 'docker' },
              { label: 'npm', value: 'npm' },
              { label: 'Cargo', value: 'cargo' },
            ]}
          />
        </Group>
      </Card>

      {/* Subscriptions List */}
      {filteredSubscriptions.length === 0 ? (
        <Card withBorder radius="md" p="xl">
          <Box className={classes.emptyState}>
            <ThemeIcon size={64} radius="xl" variant="light" color="gray">
              <IconList size={32} />
            </ThemeIcon>
            <Text size="lg" fw={500} mt="md">
              No subscriptions yet
            </Text>
            <Text c="dimmed" size="sm" ta="center" maw={300}>
              Start tracking releases by adding your first subscription
            </Text>
            <Button
              component={Link}
              to="/dashboard/subscriptions/new"
              variant="gradient"
              gradient={{ from: 'violet', to: 'indigo' }}
              mt="lg"
              leftSection={<IconPlus size={16} />}
            >
              Add Your First Subscription
            </Button>
          </Box>
        </Card>
      ) : (
        <Stack gap="sm">
          {filteredSubscriptions.map((sub: Subscription) => {
            // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
            const Icon = SOURCE_ICONS[sub.source] || IconPackage;

            const color = SOURCE_COLORS[sub.source] || 'gray';
            const sourceUrl = getSourceUrl(sub);
            const displayName = sub.name || getSourceDisplayName(sub);
            const sourceDisplay = getSourceDisplayName(sub);

            return (
              <Paper
                key={sub.id}
                p="md"
                radius="md"
                withBorder
                className={classes.subscriptionItem}
                onClick={() =>
                  navigate({
                    to: '/dashboard/subscriptions/$id',
                    params: { id: sub.id },
                  })
                }
                style={{ cursor: 'pointer' }}
              >
                <Group justify="space-between" wrap="nowrap">
                  <Group
                    gap="md"
                    wrap="nowrap"
                    style={{ flex: 1, minWidth: 0 }}
                  >
                    <ThemeIcon
                      size={44}
                      radius="md"
                      variant="light"
                      color={color}
                    >
                      <Icon size={22} />
                    </ThemeIcon>
                    <Box style={{ flex: 1, minWidth: 0 }}>
                      <Group gap="xs">
                        <Text fw={500} lineClamp={1}>
                          {displayName}
                        </Text>
                        <Badge
                          size="xs"
                          variant="light"
                          color={sub.enabled ? 'green' : 'gray'}
                        >
                          {sub.enabled ? 'active' : 'paused'}
                        </Badge>
                      </Group>
                      <Text size="sm" c="dimmed" lineClamp={1}>
                        {sourceDisplay}
                      </Text>
                    </Box>
                  </Group>
                  <Group gap="xs" wrap="nowrap">
                    {sub.lastVersion && (
                      <Badge size="sm" variant="light" color="violet">
                        {sub.lastVersion}
                      </Badge>
                    )}
                    <Box onClick={(e) => e.stopPropagation()}>
                      <Switch
                        checked={sub.enabled}
                        onChange={() => {
                          toggleMutation.mutate({ id: sub.id });
                        }}
                        disabled={toggleMutation.isPending}
                        size="sm"
                      />
                    </Box>
                    <Menu position="bottom-end" withArrow>
                      <Menu.Target>
                        <ActionIcon
                          variant="subtle"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <IconDots size={18} />
                        </ActionIcon>
                      </Menu.Target>
                      <Menu.Dropdown>
                        {sourceUrl && (
                          <Menu.Item
                            leftSection={<IconExternalLink size={14} />}
                            component="a"
                            href={sourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                          >
                            View Source
                          </Menu.Item>
                        )}
                        <Tooltip
                          label="Editing is not supported. You can delete and recreate instead."
                          position="left"
                        >
                          <Menu.Item
                            leftSection={<IconEdit size={14} />}
                            onClick={(e) => e.stopPropagation()}
                            disabled
                          >
                            Edit
                          </Menu.Item>
                        </Tooltip>
                        <Menu.Divider />
                        <Menu.Item
                          leftSection={<IconTrash size={14} />}
                          color="red"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDelete(sub.id);
                          }}
                          disabled={deleteMutation.isPending}
                        >
                          Delete
                        </Menu.Item>
                      </Menu.Dropdown>
                    </Menu>
                  </Group>
                </Group>
              </Paper>
            );
          })}
        </Stack>
      )}
    </Stack>
  );
}
