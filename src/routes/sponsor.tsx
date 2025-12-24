import { Link, createFileRoute } from '@tanstack/react-router';
import {
  Anchor,
  Badge,
  Box,
  Button,
  Container,
  Group,
  Stack,
  Text,
  Title,
} from '@mantine/core';
import {
  IconArrowLeft,
  IconBrandGithub,
  IconCheck,
  IconInfinity,
  IconMail,
  IconRefresh,
  IconShieldCheck,
  IconSparkles,
} from '@tabler/icons-react';
import classes from './sponsor.module.css';

export const Route = createFileRoute('/sponsor')({
  component: SponsorPage,
});

const BENEFITS = [
  {
    icon: IconInfinity,
    title: 'Unlimited Subscriptions',
    description: 'No restrictions on the number of feeds you can subscribe to',
  },
  {
    icon: IconRefresh,
    title: 'Instant Push',
    description: 'Get notified immediately when a new version is released',
    comingSoon: true,
  },
  {
    icon: IconShieldCheck,
    title: 'Never Paused',
    description:
      "Free users need to login monthly to keep their account active; sponsors don't",
  },
  {
    icon: IconCheck,
    title: 'Lifetime Access',
    description: 'One-time sponsor, enjoy these benefits for life',
  },
];

function SponsorPage() {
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
        Back
      </Button>

      <Container size="md" className={classes.container}>
        <Stack gap={28} align="center">
          {/* Header */}
          <Stack gap={8} align="center" className={classes.header}>
            <Title className={classes.title}>
              Sponsor <span className={classes.titleGradient}>ReleaseBot</span>
            </Title>
            <Text className={classes.subtitle}>
              Help us keep ReleaseBot free and running
            </Text>
          </Stack>

          {/* Pricing Card */}
          <div className={classes.cardWrapper}>
            <div className={classes.cardGlow} />
            <div className={classes.card}>
              <div className={classes.cardHeader}>
                <div className={classes.priceTag}>
                  <IconSparkles size={16} className={classes.sparkle} />
                  <span className={classes.currency}>$</span>
                  <span className={classes.price}>30</span>
                  <span className={classes.period}>+</span>
                </div>
                <Text className={classes.priceLabel}>One-time sponsorship</Text>
              </div>

              <Text size="sm" c="dimmed" ta="center" mb="md">
                As a thank you, sponsors enjoy these perks:
              </Text>

              <div className={classes.benefitsGrid}>
                {BENEFITS.map((benefit, index) => (
                  <div
                    key={benefit.title}
                    className={classes.benefitItem}
                    style={{ animationDelay: `${index * 100}ms` }}
                  >
                    <div className={classes.benefitIcon}>
                      <benefit.icon size={20} />
                    </div>
                    <div className={classes.benefitText}>
                      <Group gap="xs" wrap="nowrap">
                        <Text className={classes.benefitTitle}>
                          {benefit.title}
                        </Text>
                        {'comingSoon' in benefit && benefit.comingSoon && (
                          <Badge size="xs" variant="light" color="gray">
                            Coming Soon
                          </Badge>
                        )}
                      </Group>
                      <Text className={classes.benefitDesc}>
                        {benefit.description}
                      </Text>
                    </div>
                  </div>
                ))}
              </div>

              <Button
                component="a"
                href="https://github.com/sponsors/ImSingee"
                target="_blank"
                size="lg"
                fullWidth
                leftSection={<IconBrandGithub size={22} />}
                className={classes.ctaButton}
              >
                Sponsor on GitHub
              </Button>
            </div>
          </div>

          {/* Notice */}
          <div className={classes.notice}>
            <Group gap="xs" justify="center" mb="xs">
              <IconMail size={18} className={classes.mailIcon} />
              <Text className={classes.noticeTitle}>After Sponsoring</Text>
            </Group>
            <Text className={classes.noticeText}>
              Email{' '}
              <Anchor
                href="mailto:releasebot@auv.tools"
                className={classes.emailLink}
              >
                releasebot@auv.tools
              </Anchor>{' '}
              with your GitHub username.
              <br />
              <Text component="span">Typically processed within 24 hours.</Text>
            </Text>
          </div>
        </Stack>
      </Container>
    </Box>
  );
}
