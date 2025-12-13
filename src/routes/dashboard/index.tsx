import { Link, createFileRoute } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import {
  Alert,
  Box,
  Button,
  Group,
  Paper,
  SimpleGrid,
  Stack,
  Text,
  ThemeIcon,
  Title,
} from '@mantine/core';
import { AreaChart, DonutChart } from '@mantine/charts';
import { IconAlertTriangle, IconBell, IconList } from '@tabler/icons-react';
import { toast } from 'sonner';
import dayjs from 'dayjs';
import { AccountExpirationAlert } from './-overview/account-expiration-alert';
import { Onboarding } from './-overview/onboarding';
import { getOverviewStats } from './-api/overview';
import { getOnboardingStatus, onboardingQueryOptions } from './-api/onboarding';
import { getUserSettings } from './-api/user-settings';
import classes from './index.module.css';

export const Route = createFileRoute('/dashboard/')({
  component: DashboardOverview,
  loader: async () => {
    const [overviewStats, userSettings, onboardingStatus] = await Promise.all([
      getOverviewStats(),
      getUserSettings(),
      getOnboardingStatus(),
    ]);
    return { ...overviewStats, userSettings, onboardingStatus };
  },
});

// Source type display names and colors (using vibrant colors)
const SOURCE_DISPLAY_CONFIG: Record<string, { name: string; color: string }> = {
  'github-release': { name: 'GitHub Release', color: 'grape.6' },
  'github-tag': { name: 'GitHub Tag', color: 'violet.6' },
  'github-commit': { name: 'GitHub Commit', color: 'indigo.6' },
  'dockerhub-image-tag': { name: 'Docker Hub', color: 'blue.5' },
  'ghcr-image-tag': { name: 'GHCR', color: 'cyan.5' },
  'npm-version': { name: 'NPM', color: 'red.5' },
  'cargo-version': { name: 'Cargo', color: 'orange.5' },
  advanced: { name: 'Advanced', color: 'teal.5' },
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

  // Get today's notification count (last item in the array)
  const notificationsToday =
    stats.notificationsLast7Days[stats.notificationsLast7Days.length - 1]
      ?.count ?? 0;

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
          value={notificationsToday.toString()}
          icon={IconBell}
          color="blue"
        />
      </Paper>
    </SimpleGrid>
  );
}

function SubscriptionSourcesChart() {
  const stats = Route.useLoaderData();

  // Transform API data to chart format
  const chartData = stats.subscriptionSources.map((item) => {
    const config = SOURCE_DISPLAY_CONFIG[item.source] ?? {
      name: item.source,
      color: 'gray.6',
    };
    return {
      name: config.name,
      value: item.count,
      color: config.color,
    };
  });

  const totalSubscriptions = chartData.reduce(
    (sum, item) => sum + item.value,
    0,
  );

  return (
    <Paper p="md" radius="md" withBorder>
      <Group justify="space-between" mb="md">
        <Text size="xs" c="dimmed" tt="uppercase" fw={600}>
          Subscription Sources
        </Text>
        <Text size="sm" fw={600} c="violet">
          {totalSubscriptions} total
        </Text>
      </Group>
      <Group justify="center">
        <DonutChart
          data={chartData}
          size={140}
          thickness={24}
          tooltipDataSource="segment"
          chartLabel={totalSubscriptions.toString()}
        />
      </Group>
      <SimpleGrid cols={2} mt="md" spacing="xs">
        {chartData.map((item) => (
          <Group key={item.name} gap="xs">
            <Box
              w={12}
              h={12}
              style={{
                borderRadius: 2,
                backgroundColor: `var(--mantine-color-${item.color.replace('.', '-')})`,
              }}
            />
            <Text size="xs" c="dimmed">
              {item.name}: {item.value}
            </Text>
          </Group>
        ))}
      </SimpleGrid>
    </Paper>
  );
}

function WeeklyTrendChart() {
  const stats = Route.useLoaderData();

  // Format data for chart
  const chartData = stats.notificationsLast7Days.map((item) => ({
    date: dayjs(item.date).format('M/D'),
    notifications: item.count,
  }));

  const totalNotifications = chartData.reduce(
    (sum, item) => sum + item.notifications,
    0,
  );

  return (
    <Paper p="md" radius="md" withBorder h="100%">
      <Stack h="100%" gap="xs">
        <Group justify="space-between">
          <Text size="xs" c="dimmed" tt="uppercase" fw={600}>
            Weekly Notification Trend
          </Text>
          <Text size="sm" fw={600} c="teal">
            {totalNotifications} this week
          </Text>
        </Group>
        <Box style={{ flex: 1, minHeight: 160 }}>
          <AreaChart
            h="100%"
            data={chartData}
            dataKey="date"
            series={[{ name: 'notifications', color: 'teal.6' }]}
            tickLine="none"
            gridAxis="x"
            withYAxis={false}
            withLegend={false}
            curveType="monotone"
            fillOpacity={0.3}
          />
        </Box>
      </Stack>
    </Paper>
  );
}

function DashboardOverview() {
  const loaderData = Route.useLoaderData();
  // Use useQuery to get real-time onboarding status updates
  const { data: onboardingStatus } = useQuery({
    ...onboardingQueryOptions(),
    initialData: loaderData.onboardingStatus,
  });
  const isOnboardingComplete = onboardingStatus.isComplete;

  return (
    <Stack gap="lg">
      {/* Page Header */}
      <Box>
        <Title order={2}>Overview</Title>
        <Text c="dimmed" size="sm">
          Welcome back!
        </Text>
      </Box>

      {/* Paused Reason Alert - shows when notifications are paused due to an error */}
      <PausedReasonAlert />

      {/* Stats Cards */}
      <StatsCards />

      {/* Onboarding - only show when onboarding is not complete */}
      {!isOnboardingComplete && <Onboarding />}

      {/* Account Expiration Alert & Statistics Charts - only show when onboarding is complete */}
      {isOnboardingComplete && (
        <>
          <AccountExpirationAlert />

          {/* Statistics Charts */}
          <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
            {/* Subscription Sources Distribution */}
            <SubscriptionSourcesChart />

            {/* Weekly Notification Trend */}
            <WeeklyTrendChart />
          </SimpleGrid>
        </>
      )}
    </Stack>
  );
}
