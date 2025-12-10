import { Link, createFileRoute } from '@tanstack/react-router';
import {
  Anchor,
  Box,
  Button,
  Container,
  Group,
  List,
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
    description: 'No limits on feeds',
  },
  {
    icon: IconRefresh,
    title: 'Hourly Refresh',
    description: 'Instead of every day',
  },
  {
    icon: IconShieldCheck,
    title: 'Never Paused',
    description: 'No monthly login required',
  },
  {
    icon: IconCheck,
    title: 'Refund Guarantee',
    description: 'If service stops in 1 year',
  },
];

function SponsorPage() {
  return (
    <Box className={classes.root}>
      {/* Decorative elements */}
      <div className={classes.gradientOrb1} />
      <div className={classes.gradientOrb2} />
      <div className={classes.gridPattern} />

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
              Support <span className={classes.titleGradient}>ReleaseBot</span>
            </Title>
            <Text className={classes.subtitle}>
              Unlock premium features with a one-time sponsorship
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
                <Text className={classes.priceLabel}>One-time payment</Text>
              </div>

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
                      <Text className={classes.benefitTitle}>
                        {benefit.title}
                      </Text>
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
                href="mailto:releasebot@singee.me"
                className={classes.emailLink}
              >
                releasebot@singee.me
              </Anchor>{' '}
              with your GitHub username.
              <br />
              <Text component="span" className={classes.noticeHighlight}>
                Typically processed within 24 hours.
              </Text>
            </Text>
          </div>

          {/* Details */}
          <div className={classes.details}>
            <Text className={classes.detailsTitle}>What You Get</Text>
            <List spacing="sm" className={classes.detailsList}>
              <List.Item>
                <Text component="span" fw={600}>
                  Unlimited Subscriptions
                </Text>{' '}
                — No restrictions on the number of feeds you can subscribe to
              </List.Item>
              <List.Item>
                <Text component="span" fw={600}>
                  Hourly Refresh
                </Text>{' '}
                — Feeds refresh every hour instead of once per day for free
                users
              </List.Item>
              <List.Item>
                <Text component="span" fw={600}>
                  Never Paused
                </Text>{' '}
                — Free users need to login monthly to keep their account active;
                sponsors don't
              </List.Item>
              <List.Item>
                <Text component="span" fw={600}>
                  Refund Guarantee
                </Text>{' '}
                — If the service shuts down within one year, you can request a
                full refund of your sponsorship
              </List.Item>
            </List>
          </div>
        </Stack>
      </Container>
    </Box>
  );
}
