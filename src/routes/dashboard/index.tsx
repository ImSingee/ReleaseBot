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
  SimpleGrid,
  Stack,
  Text,
  ThemeIcon,
  Title,
} from '@mantine/core';
import {
  IconBell,
  IconBrandDocker,
  IconBrandGithub,
  IconBrandNpm,
  IconDots,
  IconEdit,
  IconExternalLink,
  IconList,
  IconPackage,
  IconPlus,
  IconTrash,
} from '@tabler/icons-react';
import classes from './index.module.css';

export const Route = createFileRoute('/dashboard/')({
  component: DashboardOverview,
});

// Mock data - replace with real data later
const STATS = [
  { label: 'Subscriptions', value: '0', icon: IconList, color: 'violet' },
  { label: 'Notifications Today', value: '0', icon: IconBell, color: 'blue' },
];

const RECENT_SUBSCRIPTIONS: Array<{
  id: string;
  name: string;
  type: 'github' | 'docker' | 'npm' | 'cargo';
  source: string;
  lastUpdate: string | null;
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

function DashboardOverview() {
  return (
    <Stack gap="lg">
      {/* Page Header */}
      <Box>
        <Title order={2}>Overview</Title>
        <Text c="dimmed" size="sm">
          Welcome back! Here&apos;s your subscription summary.
        </Text>
      </Box>

      {/* Stats Cards */}
      <SimpleGrid cols={{ base: 1, xs: 2 }} spacing="md">
        {STATS.map((stat) => (
          <Paper
            key={stat.label}
            p="md"
            radius="md"
            withBorder
            className={classes.statCard}
          >
            <Group justify="space-between">
              <div>
                <Text size="xs" c="dimmed" tt="uppercase" fw={600}>
                  {stat.label}
                </Text>
                <Text size="xl" fw={700} mt={4}>
                  {stat.value}
                </Text>
              </div>
              <ThemeIcon
                size={48}
                radius="md"
                variant="light"
                color={stat.color}
              >
                <stat.icon size={24} />
              </ThemeIcon>
            </Group>
          </Paper>
        ))}
      </SimpleGrid>

      {/* Quick Actions */}
      <Card withBorder radius="md" p="lg">
        <Stack gap="md">
          <Group justify="space-between">
            <div>
              <Text fw={600}>Quick Start</Text>
              <Text size="sm" c="dimmed">
                Add your first subscription to start tracking releases
              </Text>
            </div>
          </Group>

          <SimpleGrid cols={{ base: 1, sm: 2, md: 4 }} spacing="sm">
            <Button
              component={Link}
              to="/dashboard/subscriptions/new"
              variant="light"
              color="gray"
              leftSection={<IconBrandGithub size={18} />}
              className={classes.quickAction}
            >
              GitHub Release
            </Button>
            <Button
              component={Link}
              to="/dashboard/subscriptions/new"
              variant="light"
              color="blue"
              leftSection={<IconBrandDocker size={18} />}
              className={classes.quickAction}
            >
              Docker Image
            </Button>
            <Button
              component={Link}
              to="/dashboard/subscriptions/new"
              variant="light"
              color="red"
              leftSection={<IconBrandNpm size={18} />}
              className={classes.quickAction}
            >
              npm Package
            </Button>
            <Button
              component={Link}
              to="/dashboard/subscriptions/new"
              variant="light"
              color="orange"
              leftSection={<IconPackage size={18} />}
              className={classes.quickAction}
            >
              Cargo Crate
            </Button>
          </SimpleGrid>
        </Stack>
      </Card>

      {/* Recent Subscriptions */}
      <Card withBorder radius="md" p="lg">
        <Stack gap="md">
          <Group justify="space-between">
            <div>
              <Text fw={600}>Recent Subscriptions</Text>
              <Text size="sm" c="dimmed">
                Your latest tracked sources
              </Text>
            </div>
            {RECENT_SUBSCRIPTIONS.length > 0 && (
              <Button
                component={Link}
                to="/dashboard/subscriptions"
                variant="subtle"
                size="xs"
                rightSection={<IconExternalLink size={14} />}
              >
                View All
              </Button>
            )}
          </Group>

          {RECENT_SUBSCRIPTIONS.length === 0 ? (
            <Box className={classes.emptyState}>
              <ThemeIcon size={48} radius="xl" variant="light" color="gray">
                <IconList size={24} />
              </ThemeIcon>
              <Text c="dimmed" size="sm" ta="center" mt="md">
                No subscriptions yet
              </Text>
              <Button
                component={Link}
                to="/dashboard/subscriptions/new"
                variant="light"
                mt="md"
                leftSection={<IconPlus size={16} />}
              >
                Add Your First Subscription
              </Button>
            </Box>
          ) : (
            <Stack gap="xs">
              {RECENT_SUBSCRIPTIONS.map((sub) => {
                const Icon = SOURCE_ICONS[sub.type];
                const color = SOURCE_COLORS[sub.type];
                return (
                  <Paper
                    key={sub.id}
                    p="sm"
                    radius="sm"
                    withBorder
                    className={classes.subscriptionItem}
                  >
                    <Group justify="space-between" wrap="nowrap">
                      <Group gap="sm" wrap="nowrap">
                        <ThemeIcon
                          size={36}
                          radius="md"
                          variant="light"
                          color={color}
                        >
                          <Icon size={18} />
                        </ThemeIcon>
                        <div>
                          <Text fw={500} size="sm" lineClamp={1}>
                            {sub.name}
                          </Text>
                          <Text size="xs" c="dimmed" lineClamp={1}>
                            {sub.source}
                          </Text>
                        </div>
                      </Group>
                      <Group gap="xs" wrap="nowrap">
                        {sub.lastUpdate && (
                          <Badge size="xs" variant="light" color="green">
                            {sub.lastUpdate}
                          </Badge>
                        )}
                        <Menu position="bottom-end" withArrow>
                          <Menu.Target>
                            <ActionIcon variant="subtle" size="sm">
                              <IconDots size={16} />
                            </ActionIcon>
                          </Menu.Target>
                          <Menu.Dropdown>
                            <Menu.Item leftSection={<IconEdit size={14} />}>
                              Edit
                            </Menu.Item>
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
      </Card>
    </Stack>
  );
}
