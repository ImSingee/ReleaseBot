import { useEffect } from 'react';
import { Link, createFileRoute, useNavigate } from '@tanstack/react-router';
import {
  Box,
  Button,
  Card,
  Group,
  Stack,
  Text,
  ThemeIcon,
  Title,
} from '@mantine/core';
import {
  IconArrowLeft,
  IconBrandGoogle,
  IconRocket,
} from '@tabler/icons-react';
import classes from './signin.module.css';
import { authClient } from '~auth/client';

export const Route = createFileRoute('/signin')({
  component: SignInPage,
});

function SignInPage() {
  const navigate = useNavigate();

  // Trigger Google One Tap on mount
  useEffect(() => {
    authClient.oneTap({
      fetchOptions: {
        onSuccess: () => {
          navigate({ to: '/dashboard' });
        },
      },
    });
  }, [navigate]);

  const handleGoogleSignIn = async () => {
    await authClient.signIn.social({
      provider: 'google',
      callbackURL: '/dashboard',
    });
  };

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
              Sign in to{' '}
              <Text
                component="span"
                inherit
                variant="gradient"
                gradient={{ from: 'violet', to: 'cyan' }}
              >
                ReleaseBot
              </Text>
            </Title>
            <Text c="dimmed" size="sm" ta="center">
              Track releases from your favorite projects
            </Text>
          </Stack>

          <Button
            fullWidth
            size="lg"
            className={classes.googleButton}
            variant="gradient"
            gradient={{ from: 'violet', to: 'indigo' }}
            leftSection={<IconBrandGoogle size={20} />}
            onClick={handleGoogleSignIn}
          >
            Continue with Google
          </Button>

          <Text c="dimmed" size="xs" ta="center" className={classes.notice}>
            To prevent abuse, only Google sign-in is supported.
            <br />
            Some disposable email addresses are not allowed.
          </Text>
        </Stack>
      </Card>
    </Box>
  );
}
