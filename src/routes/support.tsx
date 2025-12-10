import { Link, createFileRoute } from '@tanstack/react-router';
import {
  Anchor,
  Box,
  Button,
  Card,
  Group,
  Stack,
  Text,
  ThemeIcon,
  Title,
} from '@mantine/core';
import { IconArrowLeft, IconMail, IconRocket } from '@tabler/icons-react';
import classes from './support.module.css';

export const Route = createFileRoute('/support')({
  component: SupportPage,
});

function SupportPage() {
  return (
    <Box className={classes.root}>
      <Button
        component={Link}
        to="/"
        variant="subtle"
        color="gray"
        leftSection={<IconArrowLeft size={16} />}
        className={classes.backLink}
      >
        Back to Home
      </Button>

      <Card
        className={classes.card}
        shadow="md"
        padding="xl"
        radius="md"
        withBorder
      >
        <Stack gap="lg" align="center">
          <Group gap="xs">
            <ThemeIcon
              size={44}
              radius="md"
              variant="gradient"
              gradient={{ from: 'violet', to: 'indigo' }}
            >
              <IconRocket size={24} />
            </ThemeIcon>
          </Group>

          <Stack gap={4} align="center">
            <Title order={2} className={classes.title} ta="center">
              <Text
                component="span"
                inherit
                variant="gradient"
                gradient={{ from: 'violet', to: 'cyan' }}
              >
                ReleaseBot
              </Text>{' '}
              Support
            </Title>
            <Text c="dimmed" size="sm" ta="center">
              Need help? Have questions or feedback?
            </Text>
          </Stack>

          <Stack gap="xs" align="center" w="100%">
            <Group gap="xs">
              <IconMail size={18} color="var(--mantine-color-dimmed)" />
              <Text size="sm" c="dimmed">
                Contact us via email
              </Text>
            </Group>
            <Anchor
              href="mailto:releasebot@singee.me"
              size="lg"
              fw={600}
              className={classes.emailLink}
            >
              releasebot@singee.me
            </Anchor>
          </Stack>

          <Text c="dimmed" size="xs" ta="center">
            We typically respond within 24-48 hours.
          </Text>
        </Stack>
      </Card>
    </Box>
  );
}
