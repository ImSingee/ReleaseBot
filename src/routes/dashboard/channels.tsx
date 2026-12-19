import { Link, createFileRoute } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import {
  ActionIcon,
  Badge,
  Box,
  Button,
  Card,
  CopyButton,
  Group,
  Loader,
  Paper,
  SimpleGrid,
  Stack,
  Text,
  ThemeIcon,
  Title,
  Tooltip,
} from '@mantine/core';
import {
  IconBrandTelegram,
  IconCheck,
  IconCopy,
  IconExternalLink,
} from '@tabler/icons-react';
import { telegramConnectStatusQueryOptions } from './-api/telegram.connect_status';
import classes from './channels.module.css';
import {
  telegramBotUrl,
  telegramBotUsername,
  telegramConnectUrl,
} from '~/config/public';

export const Route = createFileRoute('/dashboard/channels')({
  component: ChannelsPage,
});

function ChannelsPage() {
  const { data: status, isLoading } = useQuery(
    telegramConnectStatusQueryOptions,
  );

  const isConnected = !!status?.telegramChatId;
  const connectCode = status?.telegramBindId;

  const handleConnectTelegram = () => {
    const url = telegramConnectUrl(connectCode);
    if (url) window.open(url, '_blank', 'noopener,noreferrer');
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
        <Group gap="md" mb="lg" justify="space-between">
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
          {isConnected && (
            <Badge color="green" variant="light" size="lg">
              Connected
            </Badge>
          )}
        </Group>

        {!telegramBotUrl ? (
          <Text c="dimmed" size="sm">
            Telegram notifications are not configured for this deployment.
            Contact the administrator.
          </Text>
        ) : isLoading ? (
          <Group justify="center" py="xl">
            <Loader size="sm" />
          </Group>
        ) : isConnected ? (
          <Stack gap="sm">
            <Paper p="md" radius="md" className={classes.connectedBox}>
              <Group gap="sm">
                <IconCheck size={20} color="var(--mantine-color-green-6)" />
                <Text size="sm">
                  Your Telegram account is connected. You will receive
                  notifications via{' '}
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
              </Group>
            </Paper>
            <Text size="xs" c="dimmed">
              Currently, modifying or unlinking connected Telegram accounts is
              not supported. If you need assistance, please{' '}
              <Text component={Link} to="/support" c="blue" inherit>
                contact support
              </Text>
              .
            </Text>
          </Stack>
        ) : (
          <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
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
                          {copied ? (
                            <IconCheck size={14} />
                          ) : (
                            <IconCopy size={14} />
                          )}
                        </ActionIcon>
                      </Tooltip>
                    )}
                  </CopyButton>
                </Group>
              </Paper>
            </Paper>
          </SimpleGrid>
        )}
      </Card>

      {/* Coming Soon */}
      <Card withBorder radius="md" p="lg" className={classes.comingSoonCard}>
        <Stack gap="md">
          <Text fw={600} c="dimmed">
            More Channels Coming Soon
          </Text>
          <Text size="sm" c="dimmed">
            We&apos;re working on adding more notification channels ...
          </Text>
        </Stack>
      </Card>
    </Stack>
  );
}
