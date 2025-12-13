import { Link, createFileRoute } from '@tanstack/react-router';
import {
  ActionIcon,
  Alert,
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
  IconAlertTriangle,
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
import { toast } from 'sonner';
import { AccountExpirationAlert } from './-overview/account-expiration-alert';
import { Onboarding } from './-overview/onboarding';
import { getOverviewStats } from './-api/overview';
import { getUserSettings } from './-api/user-settings';
import classes from './index.module.css';

export const Route = createFileRoute('/dashboard/')({
  component: DashboardOverview,
  loader: async () => {
    const [overviewStats, userSettings] = await Promise.all([
      getOverviewStats(),
      getUserSettings(),
    ]);
    return { ...overviewStats, userSettings };
  },
});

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

function StatCard({
  label,
  value,
  icon: Icon,
  color,
}: {
  label: string;
  value: string;
  icon: typeof IconList;
  color: string;
}) {
  return (
    <Group justify="space-between">
      <div>
        <Text size="xs" c="dimmed" tt="uppercase" fw={600}>
          {label}
        </Text>
        <Text size="xl" fw={700} mt={4}>
          {value}
        </Text>
      </div>
      <ThemeIcon size={48} radius="md" variant="light" color={color}>
        <Icon size={24} />
      </ThemeIcon>
    </Group>
  );
}

function PausedReasonAlert() {
  const { userSettings } = Route.useLoaderData();

  // Only show alert when paused with a reason
  if (
    userSettings.notificationMode !== 'paused' ||
    !userSettings.pausedReason
  ) {
    return null;
  }

  return (
    <Alert
      variant="light"
      color="orange"
      icon={<IconAlertTriangle size={20} />}
      radius="md"
      styles={{
        root: { alignItems: 'center' },
        icon: { alignSelf: 'center' },
      }}
    >
      <Group justify="space-between" wrap="nowrap" gap="md" align="center">
        <Text size="sm" c="orange.7">
          Your notification is paused automatically by system because{' '}
          {userSettings.pausedReason}
        </Text>
        <Button
          component={Link}
          to="/dashboard/settings"
          hash="notifications"
          variant="filled"
          color="orange"
          size="xs"
          style={{ flexShrink: 0 }}
        >
          Resume
        </Button>
      </Group>
    </Alert>
  );
}

function StatsCards() {
  const stats = Route.useLoaderData();

  return (
    <SimpleGrid cols={{ base: 1, xs: 2 }} spacing="md">
      <Paper
        component={Link}
        to="/dashboard/subscriptions"
        p="md"
        radius="md"
        withBorder
        className={classes.statCard}
        style={{ textDecoration: 'none', color: 'inherit' }}
      >
        <StatCard
          label="Subscriptions"
          value={stats.subscriptionsCount.toString()}
          icon={IconList}
          color="violet"
        />
      </Paper>
      <Paper
        p="md"
        radius="md"
        withBorder
        className={classes.statCard}
        style={{ cursor: 'pointer' }}
        onClick={() =>
          toast.info(
            'We do not store historical push data, only statistics are saved.',
          )
        }
      >
        <StatCard
          label="Notifications Today"
          value={stats.notificationsTodayCount.toString()}
          icon={IconBell}
          color="blue"
        />
      </Paper>
    </SimpleGrid>
  );
}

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

      {/* Paused Reason Alert - shows when notifications are paused due to an error */}
      <PausedReasonAlert />

      {/* Stats Cards */}
      <StatsCards />

      {/* Onboarding - self-contained, fetches its own data */}
      <Onboarding />

      {/* Account Expiration Alert */}
      <AccountExpirationAlert />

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
