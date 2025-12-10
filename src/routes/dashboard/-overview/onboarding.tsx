import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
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
  Stack,
  Text,
  ThemeIcon,
  Tooltip,
} from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import {
  IconBrandTelegram,
  IconCheck,
  IconCopy,
  IconExternalLink,
  IconRocket,
} from '@tabler/icons-react';
import { onboardingQueryOptions } from '../-api/onboarding';
import classes from './onboarding.module.css';

function TelegramConnectModalContent({ connectCode }: { connectCode: string }) {
  const handleConnectTelegram = () => {
    window.open('https://t.me/x_release_bot?start=' + connectCode, '_blank');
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
            href="https://t.me/x_release_bot"
            target="_blank"
            c="blue"
            inherit
          >
            @x_release_bot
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

  // Fetch onboarding status with polling when modal is open or onboarding is incomplete
  const [shouldPoll, setShouldPoll] = useState(true);
  const { data: onboardingStatus } = useQuery({
    ...onboardingQueryOptions(shouldPoll),
    // Auto-close modal when telegram is connected
    select: (data) => {
      if (data.steps.telegram.completed && telegramModalOpened) {
        closeTelegramModal();
      }
      // Stop polling when onboarding is complete
      if (data.isComplete && shouldPoll) {
        setShouldPoll(false);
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
