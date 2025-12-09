import {
  Link,
  Outlet,
  getRouteApi,
  useRouterState,
} from '@tanstack/react-router';
import {
  ActionIcon,
  AppShell,
  Avatar,
  Box,
  Burger,
  Button,
  Group,
  Menu,
  NavLink,
  ScrollArea,
  Text,
  ThemeIcon,
  Tooltip,
  useMantineColorScheme,
} from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import {
  IconBell,
  IconHome,
  IconList,
  IconLogout,
  IconMoon,
  IconPlus,
  IconRocket,
  IconSettings,
  IconSun,
  IconUser,
} from '@tabler/icons-react';
import classes from './-layout.module.css';
import { authClient } from '~auth/client';

const routeApi = getRouteApi('/dashboard');

const NAV_ITEMS = [
  { icon: IconHome, label: 'Overview', to: '/dashboard' },
  { icon: IconList, label: 'Subscriptions', to: '/dashboard/subscriptions' },
  { icon: IconBell, label: 'Channels', to: '/dashboard/channels' },
  { icon: IconSettings, label: 'Settings', to: '/dashboard/settings' },
];

export function DashboardLayout() {
  const [opened, { toggle }] = useDisclosure();
  const { colorScheme, toggleColorScheme } = useMantineColorScheme();
  const routerState = useRouterState();
  const currentPath = routerState.location.pathname;
  const { session } = routeApi.useLoaderData();

  const handleSignOut = async () => {
    await authClient.signOut({
      fetchOptions: {
        onSuccess: () => {
          window.location.href = '/';
        },
      },
    });
  };

  return (
    <AppShell
      header={{ height: 60 }}
      navbar={{
        width: 260,
        breakpoint: 'sm',
        collapsed: { mobile: !opened },
      }}
      padding="md"
    >
      <AppShell.Header className={classes.header}>
        <Group h="100%" px="md" justify="space-between">
          <Group>
            <Burger
              opened={opened}
              onClick={toggle}
              hiddenFrom="sm"
              size="sm"
            />
            <Link to="/dashboard" className={classes.logoLink}>
              <Group gap="xs">
                <ThemeIcon
                  size={32}
                  radius="md"
                  variant="gradient"
                  gradient={{ from: 'violet', to: 'indigo' }}
                >
                  <IconRocket size={18} />
                </ThemeIcon>
                <Text fw={700} size="lg" visibleFrom="xs">
                  ReleaseBot
                </Text>
              </Group>
            </Link>
          </Group>

          <Group gap="xs">
            <Tooltip label="Toggle theme">
              <ActionIcon
                variant="subtle"
                size="lg"
                onClick={() => toggleColorScheme()}
              >
                {colorScheme === 'dark' ? (
                  <IconSun size={20} />
                ) : (
                  <IconMoon size={20} />
                )}
              </ActionIcon>
            </Tooltip>
            <Tooltip label="Sign out">
              <ActionIcon variant="subtle" size="lg" onClick={handleSignOut}>
                <IconLogout size={20} />
              </ActionIcon>
            </Tooltip>
          </Group>
        </Group>
      </AppShell.Header>

      <AppShell.Navbar p="md" className={classes.navbar}>
        <AppShell.Section>
          <Button
            component={Link}
            to="/dashboard/subscriptions/new"
            fullWidth
            leftSection={<IconPlus size={16} />}
            variant="gradient"
            gradient={{ from: 'violet', to: 'indigo' }}
            mb="md"
          >
            Add Subscription
          </Button>
        </AppShell.Section>

        <AppShell.Section grow component={ScrollArea}>
          <Box className={classes.navLinks}>
            {NAV_ITEMS.map((item) => {
              return (
                <NavLink
                  key={item.to}
                  component={Link}
                  to={item.to}
                  label={item.label}
                  leftSection={<item.icon size={18} />}
                  active={item.to === currentPath}
                  className={classes.navLink}
                />
              );
            })}
          </Box>
        </AppShell.Section>

        <AppShell.Section className={classes.navFooter}>
          {/* User Profile */}
          <Menu position="top-start" withArrow>
            <Menu.Target>
              <Box className={classes.userSection}>
                <Group gap="sm" wrap="nowrap">
                  <Avatar
                    src={session.user.image}
                    alt={session.user.name}
                    radius="xl"
                    size="sm"
                  >
                    <IconUser size={16} />
                  </Avatar>
                  <Box style={{ flex: 1, minWidth: 0 }}>
                    <Text size="sm" fw={500} lineClamp={1}>
                      {session.user.name}
                    </Text>
                    <Text size="xs" c="dimmed" lineClamp={1}>
                      {session.user.email}
                    </Text>
                  </Box>
                </Group>
              </Box>
            </Menu.Target>
            <Menu.Dropdown>
              <Menu.Item
                leftSection={<IconSettings size={14} />}
                component={Link}
                to="/dashboard/settings"
              >
                Settings
              </Menu.Item>
              <Menu.Divider />
              <Menu.Item
                leftSection={<IconLogout size={14} />}
                color="red"
                onClick={handleSignOut}
              >
                Sign out
              </Menu.Item>
            </Menu.Dropdown>
          </Menu>
        </AppShell.Section>
      </AppShell.Navbar>

      <AppShell.Main className={classes.main}>
        <Outlet />
      </AppShell.Main>
    </AppShell>
  );
}
