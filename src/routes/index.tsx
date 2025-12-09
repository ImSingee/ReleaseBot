import { Link, createFileRoute } from '@tanstack/react-router';
import {
  Anchor,
  Badge,
  Box,
  Button,
  Card,
  Container,
  Grid,
  Group,
  List,
  Paper,
  SimpleGrid,
  Stack,
  Text,
  ThemeIcon,
  Title,
  rem,
} from '@mantine/core';
import {
  IconBell,
  IconBrandDocker,
  IconBrandGithub,
  IconBrandNpm,
  IconClock,
  IconFilter,
  IconGitCommit,
  IconPackage,
  IconRefresh,
  IconRocket,
  IconRss,
  IconStack2,
} from '@tabler/icons-react';
import classes from './index.module.css';

export const Route = createFileRoute('/')({
  component: LandingPage,
});

const SOURCES = [
  {
    icon: IconBrandGithub,
    name: 'GitHub Releases',
    desc: 'Track releases with pre-release filtering',
  },
  {
    icon: IconBrandGithub,
    name: 'GitHub Tags',
    desc: 'Monitor all tag changes in repositories',
  },
  {
    icon: IconGitCommit,
    name: 'GitHub Commits',
    desc: 'Watch commits on specific branches',
  },
  {
    icon: IconBrandDocker,
    name: 'Docker Hub',
    desc: 'Filter image updates by architecture',
  },
  {
    icon: IconBrandGithub,
    name: 'GitHub Container',
    desc: 'Track ghcr.io image updates',
  },
  {
    icon: IconBrandNpm,
    name: 'npm',
    desc: 'Get notified of package updates',
  },
  {
    icon: IconPackage,
    name: 'Cargo',
    desc: 'Track Rust crate versions',
  },
  {
    icon: IconRss,
    name: 'Custom RSS',
    desc: 'Convert any RSS feed to release notifications',
  },
];

const FEATURES = [
  {
    icon: IconStack2,
    title: 'Smart Aggregation',
    description:
      'Monorepo releases bundled into one notification to reduce noise',
  },
  {
    icon: IconFilter,
    title: 'Flexible Filtering',
    description: 'Custom pipeline rules to receive only what you care about',
  },
  {
    icon: IconClock,
    title: 'Delayed Push',
    description: 'Wait for release notes before notifying for complete info',
  },
  {
    icon: IconRefresh,
    title: 'Merge & Split',
    description: 'Split monorepos or merge multiple sources your way',
  },
];

function LandingPage() {
  return (
    <Box className={classes.root}>
      {/* Hero Section */}
      <Box className={classes.hero}>
        <Container size="lg" py={rem(80)}>
          <Stack align="center" gap="xl">
            <Badge
              size="lg"
              variant="light"
              color="violet"
              leftSection={<IconRocket size={14} />}
            >
              Free Forever · Open for Registration
            </Badge>

            <Title className={classes.heroTitle} ta="center">
              Never Miss a
              <Text
                component="span"
                inherit
                variant="gradient"
                gradient={{ from: 'violet', to: 'cyan' }}
              >
                {' '}
                Release
              </Text>
            </Title>

            <Text
              className={classes.heroDescription}
              ta="center"
              c="dimmed"
              maw={600}
            >
              Subscribe to releases from your favorite open source projects,
              Docker images, and npm packages.
              <br />
              Get instant notifications via Telegram. Simple, fast, and free.
            </Text>

            <Group mt="md">
              <Button
                component={Link}
                to="/dashboard"
                size="lg"
                leftSection={<IconRocket size={20} />}
                variant="gradient"
                gradient={{ from: 'violet', to: 'indigo' }}
              >
                Get Started
              </Button>
              <Button
                component="a"
                href="https://t.me/ReleaseBotChannel"
                target="_blank"
                size="lg"
                variant="default"
              >
                Join Channel
              </Button>
            </Group>
          </Stack>
        </Container>
      </Box>

      {/* Sources Section - Full Width */}
      <Box className={classes.sourcesSection}>
        <Box py={rem(80)}>
          <Stack gap="xl">
            <Container size="lg">
              <Box ta="center">
                <Text
                  c="violet"
                  fw={600}
                  tt="uppercase"
                  size="sm"
                  mb="xs"
                  className={classes.sectionLabel}
                >
                  Supported Sources
                </Text>
                <Title order={2}>Track Everything You Care About</Title>
                <Text c="dimmed" mt="sm" maw={500} mx="auto">
                  From GitHub to Docker Hub, npm to Cargo — we cover the entire
                  developer ecosystem
                </Text>
              </Box>
            </Container>

            <Box className={classes.sourcesGrid}>
              <SimpleGrid cols={{ base: 2, sm: 4 }} spacing="lg">
                {SOURCES.map((source) => (
                  <Card
                    key={source.name}
                    className={classes.sourceCard}
                    padding="lg"
                    radius="md"
                    withBorder
                  >
                    <ThemeIcon
                      size={44}
                      radius="md"
                      variant="light"
                      color="violet"
                      mb="sm"
                    >
                      <source.icon size={24} />
                    </ThemeIcon>
                    <Text fw={500} size="sm">
                      {source.name}
                    </Text>
                    <Text size="xs" c="dimmed" mt={4}>
                      {source.desc}
                    </Text>
                  </Card>
                ))}
              </SimpleGrid>
            </Box>
          </Stack>
        </Box>
      </Box>

      {/* Features Section */}
      <Box className={classes.featuresSection}>
        <Container size="lg" py={rem(80)}>
          <Stack gap="xl">
            <Box ta="center">
              <Text
                c="violet"
                fw={600}
                tt="uppercase"
                size="sm"
                mb="xs"
                className={classes.sectionLabel}
              >
                Features
              </Text>
              <Title order={2}>More Than Just RSS Forwarding</Title>
              <Text c="dimmed" mt="sm" maw={500} mx="auto">
                Smart processing to deliver only valuable notifications
              </Text>
            </Box>

            <Grid gutter="xl">
              {FEATURES.map((feature) => (
                <Grid.Col key={feature.title} span={{ base: 12, sm: 6 }}>
                  <Group wrap="nowrap" align="flex-start" gap="md">
                    <ThemeIcon
                      size={48}
                      radius="md"
                      variant="gradient"
                      gradient={{ from: 'violet', to: 'indigo' }}
                    >
                      <feature.icon size={24} />
                    </ThemeIcon>
                    <div>
                      <Text fw={600} size="lg">
                        {feature.title}
                      </Text>
                      <Text c="dimmed" size="sm" mt={4}>
                        {feature.description}
                      </Text>
                    </div>
                  </Group>
                </Grid.Col>
              ))}
            </Grid>
          </Stack>
        </Container>
      </Box>

      {/* Notice Section */}
      <Box className={classes.noticeSection}>
        <Container size="md" py={rem(60)}>
          <Paper p="xl" radius="md" withBorder className={classes.noticePaper}>
            <Stack gap="md">
              <Group gap="sm">
                <IconBell size={24} className={classes.noticeIcon} />
                <Title order={3}>Before You Start</Title>
              </Group>
              <List spacing="sm" size="sm">
                <List.Item>
                  <Text>
                    <strong>No SLA Guarantee</strong> — This is a personal
                    project. If I break something... well, it breaks 😅
                  </Text>
                </List.Item>
                <List.Item>
                  <Text>
                    <strong>Data Latency</strong> — We aim for under 1 hour
                    delay, but no promises
                  </Text>
                </List.Item>
                <List.Item>
                  <Text>
                    <strong>Not Open Source</strong> — This project is built on
                    my another proprietary project
                  </Text>
                </List.Item>
              </List>
            </Stack>
          </Paper>
        </Container>
      </Box>

      {/* CTA Section */}
      <Box className={classes.ctaSection}>
        <Container size="sm" py={rem(80)}>
          <Stack align="center" gap="lg">
            <Title order={2} ta="center">
              Ready to Track Releases?
            </Title>
            <Text c="dimmed" ta="center" maw={400} />
            <Group>
              <Button
                component={Link}
                to="/dashboard"
                size="lg"
                leftSection={<IconRocket size={20} />}
                variant="gradient"
                gradient={{ from: 'violet', to: 'indigo' }}
              >
                Start Now
              </Button>
            </Group>
          </Stack>
        </Container>
      </Box>

      {/* Footer */}
      <Box className={classes.footer}>
        <Container size="lg" py="xl">
          <Group justify="space-between" wrap="wrap" gap="md">
            <Group gap="xs">
              <IconRocket size={20} className={classes.footerLogo} />
              <Text fw={600}>ReleaseBot</Text>
            </Group>
            <Group gap="md">
              <Anchor
                href="https://feedback.example.com"
                target="_blank"
                size="sm"
                c="dimmed"
              >
                Roadmap
              </Anchor>
              <Anchor
                href="https://github.com/sponsors/example"
                target="_blank"
                size="sm"
                c="dimmed"
              >
                Sponsor
              </Anchor>
              <Anchor
                href="https://t.me/ReleaseBotChannel"
                target="_blank"
                size="sm"
                c="dimmed"
              >
                Telegram
              </Anchor>
            </Group>
            <Text size="sm" c="dimmed">
              © {new Date().getFullYear()} ReleaseBot. Made with ❤️
            </Text>
          </Group>
        </Container>
      </Box>
    </Box>
  );
}
