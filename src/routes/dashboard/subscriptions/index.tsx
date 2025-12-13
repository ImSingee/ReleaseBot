import { Link, createFileRoute, useNavigate } from '@tanstack/react-router';
import {
  ActionIcon,
  Badge,
  Box,
  Button,
  Card,
  Group,
  Menu,
  Paper,
  SegmentedControl,
  Stack,
  Switch,
  Text,
  TextInput,
  ThemeIcon,
  Title,
} from '@mantine/core';
import {
  IconDots,
  IconEye,
  IconList,
  IconPencil,
  IconPlus,
  IconSearch,
  IconTrash,
} from '@tabler/icons-react';
import { useState } from 'react';
import { modals } from '@mantine/modals';
import { getSubscriptions } from '../-api/subscriptions';
import {
  useDeleteSubscription,
  useToggleSubscription,
  useUpdateSubscription,
} from './-hooks';
import {
  getSourceColor,
  getSourceDisplayName,
  getSourceIcon,
  getSubscriptionDisplayName,
} from './-utils';
import classes from './index.module.css';
import type { Subscription } from '../-api/subscriptions';

export const Route = createFileRoute('/dashboard/subscriptions/')({
  component: SubscriptionsPage,
  loader: async () => {
    const subscriptions = await getSubscriptions();
    return { subscriptions };
  },
});

function SubscriptionsPage() {
  const navigate = useNavigate();
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');

  const { subscriptions } = Route.useLoaderData();
  const deleteMutation = useDeleteSubscription();
  const toggleMutation = useToggleSubscription();
  const updateMutation = useUpdateSubscription();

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
      const sourceDisplayName = getSourceDisplayName(sub.sourceConfig);
      const sourceMatch = sourceDisplayName
        ?.toLowerCase()
        .includes(searchLower);
      if (!nameMatch && !sourceMatch) return false;
    }
    return true;
  });

  const handleDelete = (id: string) => {
    modals.openConfirmModal({
      title: 'Delete Subscription',
      children: (
        <Text size="sm">
          Are you sure you want to delete this subscription? This action cannot
          be undone.
        </Text>
      ),
      labels: { confirm: 'Delete', cancel: 'Cancel' },
      confirmProps: { color: 'red' },
      onConfirm: () => {
        deleteMutation.mutate({ id });
      },
    });
  };

  const handleRename = (sub: Subscription) => {
    const currentName = getSubscriptionDisplayName(sub);
    let newName = currentName;
    modals.openConfirmModal({
      title: 'Rename Subscription',
      children: (
        <TextInput
          label="Display Name"
          defaultValue={currentName}
          onChange={(e) => {
            newName = e.currentTarget.value;
          }}
          data-autofocus
        />
      ),
      labels: { confirm: 'Save', cancel: 'Cancel' },
      onConfirm: () => {
        updateMutation.mutate({
          id: sub.id,
          name: newName.trim() || null,
        });
      },
    });
  };

  const handleToggle = (id: string) => {
    toggleMutation.mutate({ id });
  };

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
            const Icon = getSourceIcon(sub.source);
            const color = getSourceColor(sub.source);
            const displayName = getSubscriptionDisplayName(sub);
            const sourceDisplay = getSourceDisplayName(sub.sourceConfig);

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
                      {sourceDisplay && sourceDisplay !== displayName && (
                        <Text size="sm" c="dimmed" lineClamp={1}>
                          {sourceDisplay}
                        </Text>
                      )}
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
                          handleToggle(sub.id);
                        }}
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
                        <Menu.Item
                          leftSection={<IconEye size={14} />}
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate({
                              to: '/dashboard/subscriptions/$id',
                              params: { id: sub.id },
                            });
                          }}
                        >
                          View Details
                        </Menu.Item>
                        <Menu.Item
                          leftSection={<IconPencil size={14} />}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRename(sub);
                          }}
                        >
                          Rename
                        </Menu.Item>
                        <Menu.Divider />
                        <Menu.Item
                          leftSection={<IconTrash size={14} />}
                          color="red"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDelete(sub.id);
                          }}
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
