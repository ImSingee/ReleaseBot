import { Link } from '@tanstack/react-router';
import {
  Box,
  Button,
  Card,
  Group,
  Progress,
  Stack,
  Text,
  ThemeIcon,
} from '@mantine/core';
import { IconCheck, IconRocket } from '@tabler/icons-react';
import classes from './onboarding.module.css';

interface OnboardingProps {
  telegramConnected?: boolean;
  hasSubscriptions?: boolean;
}

export function Onboarding({
  telegramConnected = false,
  hasSubscriptions = false,
}: OnboardingProps) {
  const steps = [
    {
      id: 'account',
      label: 'Create your account',
      description: 'Sign up with Google',
      completed: true, // Always completed since user is logged in
    },
    {
      id: 'telegram',
      label: 'Connect Telegram',
      description: 'Receive instant release notifications',
      completed: telegramConnected,
      action: () => window.open('https://t.me/ReleaseBot', '_blank'),
      actionLabel: 'Start',
    },
    {
      id: 'subscription',
      label: 'Add your first subscription',
      description: 'Track a GitHub repo, npm package, or Docker image',
      completed: hasSubscriptions,
      href: '/dashboard/subscriptions/new',
      actionLabel: 'Start',
    },
  ];

  const completedCount = steps.filter((s) => s.completed).length;
  const progress = (completedCount / steps.length) * 100;
  const isComplete = completedCount === steps.length;

  if (isComplete) {
    return null;
  }

  // Find the current active step (first uncompleted)
  const currentStepIndex = steps.findIndex((s) => !s.completed);

  return (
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
  );
}
