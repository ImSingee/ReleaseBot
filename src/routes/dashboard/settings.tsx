import { useState } from 'react';
import {
  Link,
  createFileRoute,
  getRouteApi,
  useRouter,
} from '@tanstack/react-router';
import {
  Avatar,
  Badge,
  Box,
  Button,
  Card,
  Group,
  Radio,
  Select,
  Stack,
  Text,
  ThemeIcon,
  Title,
} from '@mantine/core';
import {
  IconAlertTriangle,
  IconBell,
  IconBellOff,
  IconClock,
  IconCreditCard,
  IconRefresh,
  IconTrash,
  IconUser,
} from '@tabler/icons-react';
import { modals } from '@mantine/modals';
import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import classes from './settings.module.css';
import { getUserLimits } from './-api/user-limits';
import { getSubscriptionsCount } from './-api/subscriptions-count';
import {
  getUserSettings,
  saveUserNotificationSettings,
} from './-api/user-settings';
import type { SaveUserSettingsInput } from './-api/user-settings';
import type { NotificationMode } from '~/db/schema';

// React hook for saving user notification settings
function useSaveUserNotificationSettings() {
  const router = useRouter();
  return useMutation({
    mutationFn: (params: SaveUserSettingsInput) =>
      saveUserNotificationSettings({ data: params }),
    onSuccess: () => {
      toast.success('Settings saved successfully');
      router.invalidate();
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to save settings');
    },
  });
}

/**
 * Convert UTC hour to local hour based on user's timezone
 */
function utcHourToLocalHour(utcHour: number): number {
  const now = new Date();
  // Create a date at UTC midnight, then set the UTC hour
  const utcDate = new Date(
    Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate(),
      utcHour,
    ),
  );
  return utcDate.getHours();
}

/**
 * Convert local hour to UTC hour based on user's timezone
 */
function localHourToUtcHour(localHour: number): number {
  const now = new Date();
  // Create a date at local midnight, then set the local hour
  const localDate = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    localHour,
  );
  return localDate.getUTCHours();
}

export const Route = createFileRoute('/dashboard/settings')({
  component: SettingsPage,
  loader: async () => {
    const [userLimits, subscriptionsCount, userSettings] = await Promise.all([
      getUserLimits(),
      getSubscriptionsCount(),
      getUserSettings(),
    ]);
    return { userLimits, subscriptionsCount, userSettings };
  },
});

const routeApi = getRouteApi('/dashboard');

function SettingsPage() {
  const { session } = routeApi.useLoaderData();
  const { userLimits, subscriptionsCount, userSettings } =
    Route.useLoaderData();

  // Notification settings state - initialize from loaded settings
  // Convert UTC hour to local hour for display
  const initialLocalHour =
    userSettings.scheduledDailyPushTime !== null
      ? utcHourToLocalHour(userSettings.scheduledDailyPushTime)
      : 9;

  const [notificationMode, setNotificationMode] = useState<
    NotificationMode | 'instant'
  >(userSettings.notificationMode);
  const [scheduledTime, setScheduledTime] = useState(
    `${initialLocalHour.toString().padStart(2, '0')}:00`,
  );

  const saveSettingsMutation = useSaveUserNotificationSettings();

  const handleSaveSettings = () => {
    // Convert local hour to UTC hour for storage
    const localHour = parseInt(scheduledTime.split(':')[0], 10);
    const utcHour = localHourToUtcHour(localHour);

    saveSettingsMutation.mutate({
      notificationMode:
        notificationMode === 'instant' ? 'paused' : notificationMode,
      scheduledDailyPushTime: notificationMode === 'daily' ? utcHour : null,
    });
  };

  const handleDeleteAccount = () => {
    modals.open({
      title: (
        <Group gap="xs">
          <IconAlertTriangle size={20} color="var(--mantine-color-orange-6)" />
          <Text fw={600}>Delete Account</Text>
        </Group>
      ),
      children: (
        <Stack gap="md">
          <Text size="sm">
            Account deletion is currently only available by contacting our
            support team.
          </Text>
          <Box
            p="sm"
            style={{
              backgroundColor: 'var(--mantine-color-red-light)',
              borderRadius: 'var(--mantine-radius-sm)',
            }}
          >
            <Text size="sm" c="red.7">
              <Text component="span" fw={600}>
                Important:
              </Text>{' '}
              Once your account is deleted, you will not be able to register
              again with the same email address.
            </Text>
          </Box>
          <Button
            component="a"
            href="/support"
            variant="light"
            fullWidth
            onClick={() => modals.closeAll()}
          >
            Contact Support
          </Button>
        </Stack>
      ),
    });
  };

  return (
    <Stack gap="lg">
      {/* Page Header */}
      <Box>
        <Title order={2}>Settings</Title>
        <Text c="dimmed" size="sm">
          Manage your account and preferences
        </Text>
      </Box>

      {/* Profile Section */}
      <Card withBorder radius="md" p="lg">
        <Stack gap="md">
          <Group gap="xs">
            <ThemeIcon size={24} variant="light" color="violet">
              <IconUser size={14} />
            </ThemeIcon>
            <Text fw={600}>Profile</Text>
          </Group>

          <Group gap="md">
            <Avatar src={session.user.image} size="lg" radius="xl">
              <IconUser size={24} />
            </Avatar>
            <Box>
              <Text fw={500}>{session.user.name}</Text>
              <Text size="sm" c="dimmed">
                {session.user.email}
              </Text>
            </Box>
          </Group>

          <Text size="xs" c="dimmed">
            Profile information is managed by your Google account
          </Text>
        </Stack>
      </Card>

      {/* Plan Section */}
      <Card withBorder radius="md" p="lg">
        <Stack gap="md">
          <Group gap="xs">
            <ThemeIcon size={24} variant="light" color="violet">
              <IconCreditCard size={14} />
            </ThemeIcon>
            <Text fw={600}>Plan</Text>
          </Group>

          <Group justify="space-between" wrap="wrap" gap="md">
            <Box>
              <Group gap="xs">
                <Text fw={500}>{userLimits.planName} Plan</Text>
                <Badge size="sm" variant="light" color="violet">
                  Current
                </Badge>
              </Group>
              <Text size="sm" c="dimmed">
                {subscriptionsCount} / {userLimits.subscriptionLimit}{' '}
                subscriptions used
              </Text>
            </Box>
            {userLimits.planName === 'Free' && (
              <Button
                variant="gradient"
                gradient={{ from: 'pink', to: 'violet' }}
                component={Link}
                to="/sponsor"
              >
                Sponsor
              </Button>
            )}
          </Group>

          <Box className={classes.planFeatures}>
            <Text size="sm" fw={500} mb="xs">
              {userLimits.planName} plan includes:
            </Text>
            <Text size="sm" c="dimmed">
              • Up to {userLimits.subscriptionLimit} subscriptions
            </Text>
            <Text size="sm" c="dimmed">
              • Telegram notifications
            </Text>
            <Text size="sm" c="dimmed">
              • Daily refresh rate
            </Text>
          </Box>
        </Stack>
      </Card>

      {/* Notifications Section */}
      <Card withBorder radius="md" p="lg" id="notifications">
        <Stack gap="md">
          <Group gap="xs">
            <ThemeIcon size={24} variant="light" color="violet">
              <IconBell size={14} />
            </ThemeIcon>
            <Text fw={600}>Notifications</Text>
          </Group>

          <Text size="sm" c="dimmed">
            Choose how you want to receive release notifications
          </Text>

          <Radio.Group
            value={notificationMode}
            onChange={(value) =>
              setNotificationMode(value as NotificationMode | 'instant')
            }
          >
            <Stack gap="md">
              {/* Mode 0: Paused */}
              <Card
                withBorder
                radius="md"
                p="md"
                style={{
                  borderColor:
                    notificationMode === 'paused'
                      ? 'var(--mantine-color-violet-5)'
                      : undefined,
                  backgroundColor:
                    notificationMode === 'paused'
                      ? 'var(--mantine-color-violet-light)'
                      : undefined,
                  cursor: 'pointer',
                }}
                onClick={() => setNotificationMode('paused')}
              >
                <Group align="flex-start" gap="md">
                  <Radio value="paused" mt={2} />
                  <Box style={{ flex: 1 }}>
                    <Group gap="xs" mb={4}>
                      <IconBellOff
                        size={16}
                        color="var(--mantine-color-violet-6)"
                      />
                      <Text size="sm" fw={500}>
                        Paused
                      </Text>
                    </Group>
                    <Text size="xs" c="dimmed">
                      Temporarily stop receiving all release notifications
                    </Text>
                    {userSettings.pausedReason && (
                      <Box
                        mt="xs"
                        p="xs"
                        style={{
                          backgroundColor: 'var(--mantine-color-orange-light)',
                          borderRadius: 'var(--mantine-radius-sm)',
                        }}
                      >
                        <Group gap="xs" wrap="nowrap">
                          <IconAlertTriangle
                            size={14}
                            color="var(--mantine-color-orange-6)"
                            style={{ flexShrink: 0 }}
                          />
                          <Text size="xs" c="orange.7">
                            Your notification is paused automatically by system
                            because {userSettings.pausedReason}
                          </Text>
                        </Group>
                      </Box>
                    )}
                  </Box>
                </Group>
              </Card>

              {/* Mode 1: Daily scheduled push */}
              <Card
                withBorder
                radius="md"
                p="md"
                style={{
                  borderColor:
                    notificationMode === 'daily'
                      ? 'var(--mantine-color-violet-5)'
                      : undefined,
                  backgroundColor:
                    notificationMode === 'daily'
                      ? 'var(--mantine-color-violet-light)'
                      : undefined,
                  cursor: 'pointer',
                }}
                onClick={() => setNotificationMode('daily')}
              >
                <Group align="flex-start" gap="md">
                  <Radio value="daily" mt={2} />
                  <Box style={{ flex: 1 }}>
                    <Group gap="xs" mb={4}>
                      <IconClock
                        size={16}
                        color="var(--mantine-color-violet-6)"
                      />
                      <Text size="sm" fw={500}>
                        Daily Scheduled Push
                      </Text>
                    </Group>
                    <Text
                      size="xs"
                      c="dimmed"
                      mb={notificationMode === 'daily' ? 'sm' : undefined}
                    >
                      Receive a daily digest of all new releases at your
                      preferred time
                    </Text>
                    {notificationMode === 'daily' && (
                      <Select
                        label={`Push Time (${Intl.DateTimeFormat().resolvedOptions().timeZone})`}
                        placeholder="Select time"
                        value={scheduledTime}
                        onChange={(value) => setScheduledTime(value || '09:00')}
                        data={Array.from({ length: 24 }, (_, i) => ({
                          value: `${i.toString().padStart(2, '0')}:00`,
                          label: `${i.toString().padStart(2, '0')}:00`,
                        }))}
                        w={200}
                        size="xs"
                      />
                    )}
                  </Box>
                </Group>
              </Card>

              {/* Mode 2: Instant push on version update */}
              <Card
                withBorder
                radius="md"
                p="md"
                style={{
                  opacity: 0.6,
                  cursor: 'not-allowed',
                }}
              >
                <Group align="flex-start" gap="md">
                  <Radio value="instant" disabled mt={2} />
                  <Box style={{ flex: 1 }}>
                    <Group gap="xs" mb={4}>
                      <IconRefresh
                        size={16}
                        color="var(--mantine-color-gray-5)"
                      />
                      <Text size="sm" fw={500} c="dimmed">
                        Instant Push on New Release
                      </Text>
                      <Badge size="xs" variant="light" color="gray">
                        Coming Soon
                      </Badge>
                    </Group>
                    <Text size="xs" c="dimmed">
                      Get notified immediately when a new version is released
                      (checked hourly)
                    </Text>
                  </Box>
                </Group>
              </Card>
            </Stack>
          </Radio.Group>

          <Group justify="flex-start">
            <Button
              variant="filled"
              color="violet"
              onClick={handleSaveSettings}
              loading={saveSettingsMutation.isPending}
            >
              Save
            </Button>
          </Group>
        </Stack>
      </Card>

      {/* Danger Zone */}
      <Card withBorder radius="md" p="lg" className={classes.dangerCard}>
        <Stack gap="md">
          <Group gap="xs">
            <ThemeIcon size={24} variant="light" color="red">
              <IconTrash size={14} />
            </ThemeIcon>
            <Text fw={600} c="red">
              Danger Zone
            </Text>
          </Group>

          <Group justify="space-between" wrap="wrap" gap="md">
            <Box>
              <Text size="sm" fw={500}>
                Delete Account
              </Text>
              <Text size="xs" c="dimmed">
                Permanently delete your account and all data
              </Text>
            </Box>
            <Button variant="outline" color="red" onClick={handleDeleteAccount}>
              Delete Account
            </Button>
          </Group>
        </Stack>
      </Card>
    </Stack>
  );
}
