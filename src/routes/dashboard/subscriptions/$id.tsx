import { Link, createFileRoute, useNavigate } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import {
  ActionIcon,
  Anchor,
  Badge,
  Box,
  Button,
  Card,
  Code,
  Drawer,
  Group,
  Loader,
  ScrollArea,
  Stack,
  Switch,
  Text,
  TextInput,
  ThemeIcon,
  Timeline,
  Title,
} from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import {
  IconArrowLeft,
  IconEye,
  IconPencil,
  IconTag,
  IconTrash,
} from '@tabler/icons-react';
import { modals } from '@mantine/modals';
import dayjs from 'dayjs';
import {
  subscriptionsQueryOptions,
  useDeleteSubscription,
  usePreviewSubscription,
  useToggleSubscription,
  useUpdateSubscription,
} from '../-api/subscriptions';
import {
  getSourceColor,
  getSourceDisplayName,
  getSourceIcon,
  getSourceUrl,
  getSubscriptionDisplayName,
} from './-utils';
import type { JSONFeedItem } from '~/anyfeed';

export const Route = createFileRoute('/dashboard/subscriptions/$id')({
  component: SubscriptionDetailPage,
});

function SubscriptionDetailPage() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const { data: subscriptions = [], isLoading } = useQuery(
    subscriptionsQueryOptions,
  );
  const deleteMutation = useDeleteSubscription();
  const toggleMutation = useToggleSubscription();
  const updateMutation = useUpdateSubscription();
  const previewMutation = usePreviewSubscription();
  const [drawerOpened, { open: openDrawer, close: closeDrawer }] =
    useDisclosure(false);

  const subscription = subscriptions.find(
    (sub: { id: string }) => sub.id === id,
  );

  const handlePreview = () => {
    openDrawer();
    previewMutation.mutate({ id });
  };

  const handleDelete = async () => {
    if (confirm('Are you sure you want to delete this subscription?')) {
      await deleteMutation.mutateAsync({ id });
      navigate({ to: '/dashboard/subscriptions' });
    }
  };

  const handleRename = () => {
    if (!subscription) return;
    const currentName = getSubscriptionDisplayName(subscription);
    let newName = currentName;
    modals.openConfirmModal({
      title: 'Rename Subscription',
      children: (
        <TextInput
          label="Display Name"
          defaultValue={currentName}
          onChange={(e) => {
            newName = e.currentTarget.value;
          }}
          data-autofocus
        />
      ),
      labels: { confirm: 'Save', cancel: 'Cancel' },
      onConfirm: () => {
        updateMutation.mutate({
          id: subscription.id,
          name: newName.trim() || null,
        });
      },
    });
  };

  if (isLoading) {
    return (
      <Stack gap="lg" align="center" py="xl">
        <Loader size="lg" />
        <Text c="dimmed">Loading subscription...</Text>
      </Stack>
    );
  }

  if (!subscription) {
    return (
      <Stack gap="lg">
        <Button
          component={Link}
          to="/dashboard/subscriptions"
          variant="subtle"
          color="gray"
          leftSection={<IconArrowLeft size={16} />}
          size="sm"
        >
          Back
        </Button>
        <Card withBorder radius="md" p="xl">
          <Text ta="center" c="dimmed">
            Subscription not found
          </Text>
        </Card>
      </Stack>
    );
  }

  const Icon = getSourceIcon(subscription.source);
  const color = getSourceColor(subscription.source);
  const sourceUrl = getSourceUrl(subscription.sourceConfig);
  const displayName = getSubscriptionDisplayName(subscription);
  const sourceDisplay = getSourceDisplayName(subscription.sourceConfig);

  return (
    <Stack gap="lg">
      {/* Page Header */}
      <Group gap="md">
        <Button
          component={Link}
          to="/dashboard/subscriptions"
          variant="subtle"
          color="gray"
          leftSection={<IconArrowLeft size={16} />}
          size="sm"
        >
          Back
        </Button>
      </Group>

      {/* Subscription Info */}
      <Card withBorder radius="md" p="lg">
        <Stack gap="md">
          <Group justify="space-between" wrap="wrap">
            <Group gap="md">
              <ThemeIcon size={64} radius="md" variant="light" color={color}>
                <Icon size={32} />
              </ThemeIcon>
              <Box>
                <Title order={3}>{displayName}</Title>
                <Text size="sm" c="dimmed" mt={4}>
                  {sourceDisplay}
                </Text>
              </Box>
            </Group>
            <Group gap="sm">
              <Badge
                size="lg"
                variant="light"
                color={subscription.enabled ? 'green' : 'gray'}
              >
                {subscription.enabled ? 'Active' : 'Paused'}
              </Badge>
              <Switch
                label="Enabled"
                checked={subscription.enabled}
                onChange={() => {
                  toggleMutation.mutate({ id: subscription.id });
                }}
                disabled={toggleMutation.isPending}
                size="md"
              />
            </Group>
          </Group>
        </Stack>
      </Card>

      {/* Details */}
      <Card withBorder radius="md" p="lg">
        <Stack gap="md">
          <Title order={4}>Details</Title>

          <Group gap="xs" align="center">
            <Text fw={500} size="sm" style={{ minWidth: 120 }}>
              Display Name:
            </Text>
            <Text size="sm">{displayName}</Text>
            <ActionIcon
              variant="subtle"
              size="sm"
              onClick={handleRename}
              title="Rename"
            >
              <IconPencil size={14} />
            </ActionIcon>
          </Group>

          <Group gap="xs" align="flex-start">
            <Text fw={500} size="sm" style={{ minWidth: 120 }}>
              Source Type:
            </Text>
            <Badge variant="light" color={color}>
              {subscription.source}
            </Badge>
          </Group>

          <Group gap="xs" align="flex-start">
            <Text fw={500} size="sm" style={{ minWidth: 120 }}>
              {subscription.sourceConfig.type === 'advanced'
                ? 'Config:'
                : 'Params:'}
            </Text>
            <Code block style={{ flex: 1, maxWidth: '100%' }}>
              {subscription.sourceConfig.type === 'advanced'
                ? JSON.stringify(subscription.sourceConfig.body, null, 2)
                : JSON.stringify(
                    (
                      subscription.sourceConfig as {
                        params: Record<string, unknown>;
                      }
                    ).params,
                    null,
                    2,
                  )}
            </Code>
          </Group>

          {sourceUrl && (
            <Group gap="xs" align="flex-start">
              <Text fw={500} size="sm" style={{ minWidth: 120 }}>
                Source URL:
              </Text>
              <Anchor
                href={sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                size="sm"
              >
                {sourceUrl}
              </Anchor>
            </Group>
          )}

          {subscription.lastVersion && (
            <Group gap="xs" align="flex-start">
              <Text fw={500} size="sm" style={{ minWidth: 120 }}>
                Last Version:
              </Text>
              <Badge size="sm" variant="light" color="violet">
                {subscription.lastVersion}
              </Badge>
            </Group>
          )}

          {subscription.lastCheckedAt && (
            <Group gap="xs" align="flex-start">
              <Text fw={500} size="sm" style={{ minWidth: 120 }}>
                Last Checked:
              </Text>
              <Text size="sm">
                {new Date(subscription.lastCheckedAt).toLocaleString()}
              </Text>
            </Group>
          )}

          <Group gap="xs" align="flex-start">
            <Text fw={500} size="sm" style={{ minWidth: 120 }}>
              Created:
            </Text>
            <Text size="sm">
              {new Date(subscription.createdAt).toLocaleString()}
            </Text>
          </Group>

          <Group gap="xs" align="flex-start">
            <Text fw={500} size="sm" style={{ minWidth: 120 }}>
              Updated:
            </Text>
            <Text size="sm">
              {new Date(subscription.updatedAt).toLocaleString()}
            </Text>
          </Group>
        </Stack>
      </Card>

      {/* Actions */}
      <Group justify="flex-end">
        <Button
          variant="light"
          color="blue"
          leftSection={<IconEye size={16} />}
          onClick={handlePreview}
        >
          Preview Versions
        </Button>
        <Button
          variant="light"
          color="red"
          leftSection={<IconTrash size={16} />}
          onClick={handleDelete}
          loading={deleteMutation.isPending}
        >
          Delete Subscription
        </Button>
      </Group>

      {/* Preview Drawer */}
      <Drawer
        opened={drawerOpened}
        onClose={closeDrawer}
        title="Version Preview"
        position="right"
        size="lg"
        padding="md"
      >
        <PreviewContent
          isLoading={previewMutation.isPending}
          data={previewMutation.data}
          error={previewMutation.error}
        />
      </Drawer>
    </Stack>
  );
}

function PreviewContent({
  isLoading,
  data,
  error,
}: {
  isLoading: boolean;
  data?: { title: string; description?: string; items: Array<JSONFeedItem> };
  error?: Error | null;
}) {
  if (isLoading) {
    return (
      <Stack align="center" py="xl">
        <Loader size="lg" />
        <Text c="dimmed">Loading version information...</Text>
      </Stack>
    );
  }

  if (error) {
    return (
      <Stack align="center" py="xl">
        <Text c="red" fw={500}>
          Failed to load preview
        </Text>
        <Text c="dimmed" size="sm">
          {error.message}
        </Text>
      </Stack>
    );
  }

  if (!data || data.items.length === 0) {
    return (
      <Stack align="center" py="xl">
        <Text c="dimmed">No versions found</Text>
      </Stack>
    );
  }

  return (
    <ScrollArea h="calc(100vh - 120px)">
      <Stack gap="md">
        {data.title && (
          <Box>
            <Title order={4}>{data.title}</Title>
            {data.description && (
              <Text size="sm" c="dimmed" mt={4}>
                {data.description}
              </Text>
            )}
          </Box>
        )}
        <Timeline active={-1} bulletSize={24} lineWidth={2}>
          {data.items.map((item, index) => (
            <Timeline.Item
              key={item.id || index}
              bullet={<IconTag size={12} />}
              title={
                <Group gap="xs">
                  <Text fw={500}>{item.title || item.id}</Text>
                  {index === 0 && (
                    <Badge size="xs" color="green">
                      Latest
                    </Badge>
                  )}
                </Group>
              }
            >
              {item.date_published && (
                <Text size="xs" c="dimmed" mt={4}>
                  {dayjs(item.date_published).format('YYYY-MM-DD HH:mm')}
                </Text>
              )}
              {item.summary && (
                <Text size="sm" mt={4} c="dimmed" lineClamp={3}>
                  {item.summary}
                </Text>
              )}
              {item.content_text && (
                <Box
                  mt={8}
                  p="xs"
                  style={{
                    backgroundColor: 'var(--mantine-color-gray-light)',
                    borderRadius: 'var(--mantine-radius-sm)',
                    border: '1px solid var(--mantine-color-default-border)',
                  }}
                >
                  <Text
                    size="xs"
                    style={{
                      whiteSpace: 'pre-wrap',
                      fontFamily: 'var(--mantine-font-family-monospace)',
                      lineHeight: 1.5,
                    }}
                    lineClamp={10}
                  >
                    {item.content_text}
                  </Text>
                </Box>
              )}
              {item.url && (
                <Anchor
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  size="xs"
                  mt={4}
                >
                  View details →
                </Anchor>
              )}
            </Timeline.Item>
          ))}
        </Timeline>
      </Stack>
    </ScrollArea>
  );
}
