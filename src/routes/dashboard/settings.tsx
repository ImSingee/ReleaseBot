import { createFileRoute, getRouteApi } from '@tanstack/react-router';
import {
  Avatar,
  Badge,
  Box,
  Button,
  Card,
  Divider,
  Group,
  Stack,
  Switch,
  Text,
  ThemeIcon,
  Title,
} from '@mantine/core';
import {
  IconAlertTriangle,
  IconBell,
  IconCreditCard,
  IconTrash,
  IconUser,
} from '@tabler/icons-react';
import { modals } from '@mantine/modals';
import classes from './settings.module.css';
import { getUserLimits } from './-api/user-limits';
import { getSubscriptionsCount } from './-api/subscriptions-count';

export const Route = createFileRoute('/dashboard/settings')({
  component: SettingsPage,
  loader: async () => {
    const [userLimits, subscriptionsCount] = await Promise.all([
      getUserLimits(),
      getSubscriptionsCount(),
    ]);
    return { userLimits, subscriptionsCount };
  },
});

const routeApi = getRouteApi('/dashboard');

function SettingsPage() {
  const { session } = routeApi.useLoaderData();
  const { userLimits, subscriptionsCount } = Route.useLoaderData();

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
                component="a"
                href="/support"
              >
                Upgrade to Sponsor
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
      <Card withBorder radius="md" p="lg">
        <Stack gap="md">
          <Group gap="xs">
            <ThemeIcon size={24} variant="light" color="violet">
              <IconBell size={14} />
            </ThemeIcon>
            <Text fw={600}>Notifications</Text>
          </Group>

          <Group justify="space-between">
            <Box>
              <Text size="sm" fw={500}>
                Email Digest
              </Text>
              <Text size="xs" c="dimmed">
                Receive a daily summary of releases
              </Text>
            </Box>
            <Switch defaultChecked={false} />
          </Group>

          <Divider />

          <Group justify="space-between">
            <Box>
              <Text size="sm" fw={500}>
                Marketing Emails
              </Text>
              <Text size="xs" c="dimmed">
                Updates about new features and improvements
              </Text>
            </Box>
            <Switch defaultChecked={false} />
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
