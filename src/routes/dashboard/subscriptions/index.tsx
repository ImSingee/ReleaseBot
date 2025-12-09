import { Link, createFileRoute } from '@tanstack/react-router';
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
  Text,
  TextInput,
  ThemeIcon,
  Title,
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
import classes from './index.module.css';

export const Route = createFileRoute('/dashboard/subscriptions/')({
  component: SubscriptionsPage,
});

// Mock data - replace with real data later
const SUBSCRIPTIONS: Array<{
  id: string;
  name: string;
  type: 'github' | 'docker' | 'npm' | 'cargo';
  source: string;
  lastUpdate: string | null;
  status: 'active' | 'paused';
}> = [];

const SOURCE_ICONS = {
  github: IconBrandGithub,
  docker: IconBrandDocker,
  npm: IconBrandNpm,
  cargo: IconPackage,
};

const SOURCE_COLORS = {
  github: 'gray',
  docker: 'blue',
  npm: 'red',
  cargo: 'orange',
};

function SubscriptionsPage() {
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');

  const filteredSubscriptions = SUBSCRIPTIONS.filter((sub) => {
    if (filter !== 'all' && sub.type !== filter) return false;
    if (search && !sub.name.toLowerCase().includes(search.toLowerCase()))
      return false;
    return true;
  });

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
          {filteredSubscriptions.map((sub) => {
            const Icon = SOURCE_ICONS[sub.type];
            const color = SOURCE_COLORS[sub.type];
            return (
              <Paper
                key={sub.id}
                p="md"
                radius="md"
                withBorder
                className={classes.subscriptionItem}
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
                          {sub.name}
                        </Text>
                        <Badge
                          size="xs"
                          variant="light"
                          color={sub.status === 'active' ? 'green' : 'gray'}
                        >
                          {sub.status}
                        </Badge>
                      </Group>
                      <Text size="sm" c="dimmed" lineClamp={1}>
                        {sub.source}
                      </Text>
                    </Box>
                  </Group>
                  <Group gap="xs" wrap="nowrap">
                    {sub.lastUpdate && (
                      <Badge size="sm" variant="light" color="violet">
                        {sub.lastUpdate}
                      </Badge>
                    )}
                    <Menu position="bottom-end" withArrow>
                      <Menu.Target>
                        <ActionIcon variant="subtle">
                          <IconDots size={18} />
                        </ActionIcon>
                      </Menu.Target>
                      <Menu.Dropdown>
                        <Menu.Item leftSection={<IconExternalLink size={14} />}>
                          View Source
                        </Menu.Item>
                        <Menu.Item leftSection={<IconEdit size={14} />}>
                          Edit
                        </Menu.Item>
                        <Menu.Divider />
                        <Menu.Item
                          leftSection={<IconTrash size={14} />}
                          color="red"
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
