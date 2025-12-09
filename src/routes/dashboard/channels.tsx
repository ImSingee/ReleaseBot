import { createFileRoute } from '@tanstack/react-router';
import {
  Badge,
  Box,
  Button,
  Card,
  Group,
  Paper,
  Stack,
  Text,
  ThemeIcon,
  Title,
} from '@mantine/core';
import { IconBrandTelegram } from '@tabler/icons-react';
import classes from './channels.module.css';

export const Route = createFileRoute('/dashboard/channels')({
  component: ChannelsPage,
});

function ChannelsPage() {
  const handleConnectTelegram = () => {
    // TODO: Implement Telegram bot connection
    window.open('https://t.me/ReleaseBot', '_blank');
  };

  return (
    <Stack gap="lg">
      {/* Page Header */}
      <Box>
        <Title order={2}>Notification Channels</Title>
        <Text c="dimmed" size="sm">
          Configure where you receive release notifications
        </Text>
      </Box>

      {/* Telegram Channel */}
      <Card withBorder radius="md" p="lg">
        <Group justify="space-between" wrap="wrap" gap="md">
          <Group gap="md">
            <ThemeIcon size={48} radius="md" variant="light" color="blue">
              <IconBrandTelegram size={24} />
            </ThemeIcon>
            <Box>
              <Text fw={600}>Telegram</Text>
              <Text size="sm" c="dimmed">
                Receive instant notifications via Telegram bot
              </Text>
            </Box>
          </Group>

          <Button
            variant="gradient"
            gradient={{ from: 'blue', to: 'cyan' }}
            leftSection={<IconBrandTelegram size={16} />}
            onClick={handleConnectTelegram}
          >
            Connect Telegram
          </Button>
        </Group>

        <Paper p="md" mt="md" radius="sm" className={classes.instructionBox}>
          <Stack gap="xs">
            <Text size="sm" fw={500}>
              How to connect:
            </Text>
            <Text size="sm" c="dimmed">
              1. Click &quot;Connect Telegram&quot; to open the bot
            </Text>
            <Text size="sm" c="dimmed">
              2. Start a conversation with @ReleaseBot
            </Text>
            <Text size="sm" c="dimmed">
              3. Send the /connect command to link your account
            </Text>
          </Stack>
        </Paper>
      </Card>

      {/* Coming Soon */}
      <Card withBorder radius="md" p="lg" className={classes.comingSoonCard}>
        <Stack gap="md">
          <Text fw={600} c="dimmed">
            More Channels Coming Soon
          </Text>
          <Text size="sm" c="dimmed">
            We&apos;re working on adding more notification channels:
          </Text>
          <Group gap="sm">
            <Badge variant="outline" color="gray">
              Email
            </Badge>
            <Badge variant="outline" color="gray">
              Discord
            </Badge>
            <Badge variant="outline" color="gray">
              Slack
            </Badge>
            <Badge variant="outline" color="gray">
              Webhook
            </Badge>
          </Group>
        </Stack>
      </Card>
    </Stack>
  );
}
