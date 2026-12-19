import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ActionIcon,
  Badge,
  Box,
  Button,
  Card,
  CopyButton,
  Group,
  Modal,
  Paper,
  Progress,
  Select,
  Stack,
  Text,
  ThemeIcon,
  Tooltip,
} from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import {
  IconBell,
  IconBrandTelegram,
  IconCheck,
  IconCopy,
  IconExternalLink,
  IconRocket,
} from '@tabler/icons-react';
import { toast } from 'sonner';
import { onboardingQueryOptions } from '../-api/onboarding';
import { saveUserNotificationSettings } from '../-api/user-settings';
import classes from './onboarding.module.css';
import type { SaveUserSettingsInput } from '../-api/user-settings';
import {
  telegramBotUrl,
  telegramBotUsername,
  telegramConnectUrl,
} from '~/config/public';

/**
 * Convert local hour to UTC hour based on user's timezone
 */
function localHourToUtcHour(localHour: number): number {
  const now = new Date();
  const localDate = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    localHour,
  );
  return localDate.getUTCHours();
}

function NotificationSettingsModalContent({
  onSuccess,
}: {
  onSuccess: () => void;
}) {
  const queryClient = useQueryClient();
  const [scheduledTime, setScheduledTime] = useState('09:00');

  const saveSettingsMutation = useMutation({
    mutationFn: (params: SaveUserSettingsInput) =>
      saveUserNotificationSettings({ data: params }),
    onSuccess: () => {
      toast.success('Notification settings saved');
      queryClient.invalidateQueries({ queryKey: ['onboarding'] });
      onSuccess();
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to save settings');
    },
  });

  const handleSave = () => {
    const localHour = parseInt(scheduledTime.split(':')[0], 10);
    const utcHour = localHourToUtcHour(localHour);

    saveSettingsMutation.mutate({
      notificationMode: 'daily',
      scheduledDailyPushTime: utcHour,
    });
  };

  return (
    <Stack gap="md">
      <Text size="sm" c="dimmed">
        Choose when you want to receive your daily release notifications.
      </Text>

      <Select
        label={`Push Time (${Intl.DateTimeFormat().resolvedOptions().timeZone})`}
        description="We'll send you a daily digest at this time"
        placeholder="Select time"
        value={scheduledTime}
        onChange={(value) => setScheduledTime(value || '09:00')}
        data={Array.from({ length: 24 }, (_, i) => ({
          value: `${i.toString().padStart(2, '0')}:00`,
          label: `${i.toString().padStart(2, '0')}:00`,
        }))}
      />

      <Button
        fullWidth
        color="violet"
        onClick={handleSave}
        loading={saveSettingsMutation.isPending}
        leftSection={<IconBell size={16} />}
      >
        Enable Notifications
      </Button>
    </Stack>
  );
}

function TelegramConnectModalContent({ connectCode }: { connectCode: string }) {
  if (!telegramBotUrl) {
    return (
      <Text c="dimmed" size="sm">
        Telegram notifications are not configured for this deployment. Contact
        the administrator.
      </Text>
    );
  }

  const handleConnectTelegram = () => {
    const url = telegramConnectUrl(connectCode);
    if (url) window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <Stack gap="xs">
      {/* Method 1 - Primary */}
      <Paper p="md" radius="md" className={classes.optionPrimary}>
        <Group gap="xs" mb="xs">
          <Text size="sm" fw={600}>
            Quick Connect
          </Text>
          <Badge size="xs" variant="light" color="blue">
            Recommended
          </Badge>
        </Group>
        <Text size="xs" c="dimmed" mb="sm">
          Click to open bot, then tap Start
        </Text>
        <Button
          fullWidth
          variant="filled"
          color="blue"
          leftSection={<IconBrandTelegram size={16} />}
          rightSection={<IconExternalLink size={14} />}
          onClick={handleConnectTelegram}
          disabled={!telegramConnectUrl(connectCode)}
        >
          Connect Telegram
        </Button>
      </Paper>

      <Text size="xs" c="dimmed" ta="center">
        — or —
      </Text>

      {/* Method 2 - Secondary */}
      <Paper p="md" radius="md" className={classes.optionSecondary}>
        <Text size="sm" fw={600} mb="sm">
          Manual Connect
        </Text>
        <Text size="xs" c="dimmed" mb="xs">
          Send this command to{' '}
          <Text
            component="a"
            href={telegramBotUrl}
            target="_blank"
            c="blue"
            inherit
          >
            @{telegramBotUsername}
          </Text>
        </Text>
        <Paper p="xs" radius="sm" className={classes.codeBox}>
          <Group gap="xs" justify="space-between" wrap="nowrap">
            <Text ff="monospace" size="sm">
              /connect {connectCode}
            </Text>
            <CopyButton value={`/connect ${connectCode}`} timeout={2000}>
              {({ copied, copy }) => (
                <Tooltip label={copied ? 'Copied!' : 'Copy'} withArrow>
                  <ActionIcon
                    color={copied ? 'teal' : 'gray'}
                    variant={copied ? 'filled' : 'subtle'}
                    size="sm"
                    onClick={copy}
                  >
                    {copied ? <IconCheck size={14} /> : <IconCopy size={14} />}
                  </ActionIcon>
                </Tooltip>
              )}
            </CopyButton>
          </Group>
        </Paper>
      </Paper>
    </Stack>
  );
}

export function Onboarding() {
  const [
    telegramModalOpened,
    { open: openTelegramModal, close: closeTelegramModal },
  ] = useDisclosure(false);
  const [
    notificationModalOpened,
    { open: openNotificationModal, close: closeNotificationModal },
  ] = useDisclosure(false);

  // Fetch onboarding status with polling (auto-stops when onboarding is complete)
  const { data: onboardingStatus } = useQuery({
    ...onboardingQueryOptions(),
    // Auto-close modal when telegram is connected
    select: (data) => {
      if (data.steps.telegram.completed && telegramModalOpened) {
        closeTelegramModal();
      }
      return data;
    },
  });

  // Don't render anything if loading or onboarding is complete
  if (!onboardingStatus || onboardingStatus.isComplete) {
    return null;
  }

  const steps = [
    {
      id: 'account',
      label: 'Create your account',
      description: 'Sign up with Google',
      completed: onboardingStatus.steps.account.completed,
    },
    {
      id: 'telegram',
      label: 'Connect Telegram',
      description: 'Receive instant release notifications',
      completed: onboardingStatus.steps.telegram.completed,
      action: openTelegramModal,
      actionLabel: 'Start',
    },
    {
      id: 'subscription',
      label: 'Add your first subscription',
      description: 'Track a GitHub repo, npm package, or Docker image',
      completed: onboardingStatus.steps.subscription.completed,
      href: '/dashboard/subscriptions/new',
      actionLabel: 'Start',
    },
    {
      id: 'notification',
      label: 'Set up notifications',
      description: 'Choose when to receive your daily release digest',
      completed: onboardingStatus.steps.notification.completed,
      action: openNotificationModal,
      actionLabel: 'Configure',
    },
  ];

  const completedCount = steps.filter((s) => s.completed).length;
  const progress = (completedCount / steps.length) * 100;

  // Find the current active step (first uncompleted)
  const currentStepIndex = steps.findIndex((s) => !s.completed);

  return (
    <>
      {/* Telegram Connect Modal - Declarative */}
      <Modal
        opened={telegramModalOpened}
        onClose={closeTelegramModal}
        title="Connect Telegram"
        size="lg"
      >
        {onboardingStatus.telegramBindToken && (
          <TelegramConnectModalContent
            connectCode={onboardingStatus.telegramBindToken}
          />
        )}
      </Modal>

      {/* Notification Settings Modal */}
      <Modal
        opened={notificationModalOpened}
        onClose={closeNotificationModal}
        title="Set Up Notifications"
        size="md"
      >
        <NotificationSettingsModalContent onSuccess={closeNotificationModal} />
      </Modal>

      <Card withBorder radius="md" p="lg" className={classes.card}>
        <Stack gap="md">
          {/* Header */}
          <Group justify="space-between" align="center">
            <Group gap="xs">
              <ThemeIcon size={24} variant="transparent" color="violet">
                <IconRocket size={18} />
              </ThemeIcon>
              <Text fw={600}>Getting Started</Text>
            </Group>
            <Text size="sm">
              <Text component="span" fw={600}>
                {Math.round(progress)}%
              </Text>{' '}
              <Text component="span" c="dimmed">
                completed
              </Text>
            </Text>
          </Group>

          {/* Progress Bar */}
          <Progress value={progress} size="sm" color="violet" />

          {/* Steps */}
          <Stack gap={0} className={classes.stepsList}>
            {steps.map((step, index) => {
              const isActive = index === currentStepIndex;
              const isPending = index > currentStepIndex;

              return (
                <Box key={step.id} className={classes.stepWrapper}>
                  {/* Connector Line */}
                  {index < steps.length - 1 && (
                    <Box
                      className={classes.connector}
                      data-completed={step.completed || undefined}
                    />
                  )}

                  <Group wrap="nowrap" gap="md" className={classes.stepRow}>
                    {/* Step Icon */}
                    <Box className={classes.iconWrapper}>
                      {step.completed ? (
                        <ThemeIcon
                          size={28}
                          radius="xl"
                          color="green"
                          variant="filled"
                        >
                          <IconCheck size={16} stroke={3} />
                        </ThemeIcon>
                      ) : isActive ? (
                        <Box className={classes.activeRing}>
                          <Box className={classes.activeRingInner} />
                        </Box>
                      ) : (
                        <Box className={classes.pendingCircle} />
                      )}
                    </Box>

                    {/* Step Content */}
                    <Box style={{ flex: 1, minWidth: 0 }}>
                      <Text
                        size="xs"
                        c="violet"
                        fw={600}
                        className={isPending ? classes.pendingLabel : undefined}
                      >
                        Step {index + 1}
                      </Text>
                      <Text
                        fw={500}
                        className={
                          step.completed ? classes.completedText : undefined
                        }
                      >
                        {step.label}
                      </Text>
                      <Text size="sm" c="dimmed">
                        {step.description}
                      </Text>
                    </Box>

                    {/* Action Button */}
                    {!step.completed && (
                      <Button
                        size="sm"
                        variant={isActive ? 'filled' : 'light'}
                        color="violet"
                        disabled={isPending}
                        onClick={step.action}
                        component={step.href ? Link : undefined}
                        to={step.href}
                      >
                        {step.actionLabel}
                      </Button>
                    )}
                  </Group>
                </Box>
              );
            })}
          </Stack>
        </Stack>
      </Card>
    </>
  );
}
