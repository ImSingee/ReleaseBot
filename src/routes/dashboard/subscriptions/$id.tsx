import { Link, createFileRoute, useNavigate } from '@tanstack/react-router';
import {
  ActionIcon,
  Anchor,
  Badge,
  Box,
  Button,
  Card,
  Code,
  Group,
  Stack,
  Switch,
  Text,
  TextInput,
  ThemeIcon,
  Title,
} from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import {
  IconArrowLeft,
  IconEye,
  IconPencil,
  IconTrash,
} from '@tabler/icons-react';
import { modals } from '@mantine/modals';
import { getSubscriptionById } from '../-api/subscriptions';
import {
  useDeleteSubscription,
  usePreviewSubscription,
  useToggleSubscription,
  useUpdateSubscription,
} from './-hooks';
import {
  getSourceColor,
  getSourceDisplayName,
  getSourceIcon,
  getSourceUrl,
  getSubscriptionDisplayName,
} from './-utils';
import { PreviewVersionsDrawer } from './-components/PreviewVersionsDrawer';

export const Route = createFileRoute('/dashboard/subscriptions/$id')({
  component: SubscriptionDetailPage,
  loader: async ({ params }) => {
    const subscription = await getSubscriptionById({ data: { id: params.id } });
    return { subscription };
  },
});

function SubscriptionDetailPage() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const { subscription } = Route.useLoaderData();
  const deleteMutation = useDeleteSubscription();
  const toggleMutation = useToggleSubscription();
  const updateMutation = useUpdateSubscription();
  const previewMutation = usePreviewSubscription();
  const [drawerOpened, { open: openDrawer, close: closeDrawer }] =
    useDisclosure(false);

  const handlePreview = () => {
    openDrawer();
    previewMutation.mutate({ id });
  };

  const handleDelete = () => {
    modals.openConfirmModal({
      title: 'Delete Subscription',
      children: (
        <Text size="sm">
          Are you sure you want to delete this subscription? This action cannot
          be undone.
        </Text>
      ),
      labels: { confirm: 'Delete', cancel: 'Cancel' },
      confirmProps: { color: 'red' },
      onConfirm: () => {
        deleteMutation.mutate(
          { id },
          {
            onSuccess: () => {
              navigate({ to: '/dashboard/subscriptions' });
            },
          },
        );
      },
    });
  };

  const handleRename = () => {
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

  const handleToggle = () => {
    toggleMutation.mutate({ id });
  };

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
                  handleToggle();
                }}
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
        >
          Delete Subscription
        </Button>
      </Group>

      {/* Preview Drawer */}
      <PreviewVersionsDrawer
        opened={drawerOpened}
        onClose={closeDrawer}
        isLoading={previewMutation.isPending}
        data={previewMutation.data}
        error={previewMutation.error}
      />
    </Stack>
  );
}
