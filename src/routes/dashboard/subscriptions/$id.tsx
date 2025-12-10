import { Link, createFileRoute, useNavigate } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import {
  ActionIcon,
  Badge,
  Box,
  Button,
  Card,
  Code,
  Group,
  Loader,
  Stack,
  Switch,
  Text,
  TextInput,
  ThemeIcon,
  Title,
} from '@mantine/core';
import {
  IconArrowLeft,
  IconExternalLink,
  IconPencil,
  IconTrash,
} from '@tabler/icons-react';
import { modals } from '@mantine/modals';
import {
  subscriptionsQueryOptions,
  useDeleteSubscription,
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

  const subscription = subscriptions.find(
    (sub: { id: string }) => sub.id === id,
  );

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

          <Group gap="xs" align="flex-start">
            <Text fw={500} size="sm" style={{ minWidth: 120 }}>
              Source Type:
            </Text>
            <Badge variant="light" color={color}>
              {subscription.source}
            </Badge>
          </Group>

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

          {sourceUrl && (
            <Group gap="xs" align="flex-start">
              <Text fw={500} size="sm" style={{ minWidth: 120 }}>
                Source URL:
              </Text>
              <Button
                component="a"
                href={sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                variant="subtle"
                size="xs"
                leftSection={<IconExternalLink size={14} />}
              >
                Open Source
              </Button>
            </Group>
          )}

          <Group gap="xs" align="flex-start">
            <Text fw={500} size="sm" style={{ minWidth: 120 }}>
              Configuration:
            </Text>
            <Code block style={{ flex: 1, maxWidth: '100%' }}>
              {JSON.stringify(subscription.sourceConfig, null, 2)}
            </Code>
          </Group>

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
          color="red"
          leftSection={<IconTrash size={16} />}
          onClick={handleDelete}
          loading={deleteMutation.isPending}
        >
          Delete Subscription
        </Button>
      </Group>
    </Stack>
  );
}
