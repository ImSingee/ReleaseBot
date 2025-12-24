import { Link, createFileRoute, useNavigate } from '@tanstack/react-router';
import { Box, Button, Group, Stack, Text, Title } from '@mantine/core';
import { modals } from '@mantine/modals';
import { IconArrowLeft } from '@tabler/icons-react';
import { getSubscriptionById } from '../-api/subscriptions';
import { useUpdateSubscription } from './-hooks';
import { SubscriptionForm } from './-components/SubscriptionForm';

export const Route = createFileRoute('/dashboard/subscriptions/$id/edit')({
  component: EditSubscriptionPage,
  loader: async ({ params }) => {
    const subscription = await getSubscriptionById({ data: { id: params.id } });
    return { subscription };
  },
});

function EditSubscriptionPage() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const { subscription } = Route.useLoaderData();
  const updateMutation = useUpdateSubscription();

  /**
   * Check if source or sourceConfig has changed (not name or enabled)
   */
  const hasSourceChanged = (newData: {
    source: string;
    sourceConfig: Record<string, unknown>;
  }) => {
    // Check if source type changed
    if (newData.source !== subscription.source) {
      return true;
    }

    // Compare sourceConfig params based on source type
    const existingConfig = subscription.sourceConfig;

    // For advanced type, compare the body directly
    if (newData.source === 'advanced' && existingConfig.type === 'advanced') {
      return (
        JSON.stringify(newData.sourceConfig.body) !==
        JSON.stringify(existingConfig.body)
      );
    }

    // For other types, compare the params
    if (existingConfig.type !== 'advanced') {
      // Compare each relevant field based on source type
      switch (newData.source) {
        case 'github-release': {
          const params = existingConfig.params as {
            owner: string;
            repo: string;
            ignorePreRelease?: boolean;
          };
          return (
            newData.sourceConfig.owner !== params.owner ||
            newData.sourceConfig.repo !== params.repo ||
            Boolean(newData.sourceConfig.ignorePreRelease) !==
              Boolean(params.ignorePreRelease)
          );
        }
        case 'github-tag':
        case 'github-commit': {
          const params = existingConfig.params as {
            owner: string;
            repo: string;
          };
          return (
            newData.sourceConfig.owner !== params.owner ||
            newData.sourceConfig.repo !== params.repo
          );
        }
        case 'dockerhub-image-tag':
        case 'ghcr-image-tag': {
          const params = existingConfig.params as {
            owner: string;
            image: string;
            arch?: string;
          };
          return (
            newData.sourceConfig.owner !== params.owner ||
            newData.sourceConfig.image !== params.image ||
            (newData.sourceConfig.arch || '') !== (params.arch || '')
          );
        }
        case 'npm-version': {
          const params = existingConfig.params as {
            org?: string;
            package: string;
          };
          return (
            (newData.sourceConfig.org || '') !== (params.org || '') ||
            newData.sourceConfig.package !== params.package
          );
        }
        case 'cargo-version': {
          const params = existingConfig.params as { crate: string };
          return newData.sourceConfig.crate !== params.crate;
        }
        default:
          return false;
      }
    }

    return false;
  };

  const handleSubmit = async (data: {
    name: string | null;
    source: string;
    sourceConfig: Record<string, unknown>;
    enabled: boolean;
  }) => {
    const sourceChanged = hasSourceChanged(data);

    const performUpdate = async () => {
      await updateMutation.mutateAsync({
        id,
        name: data.name,
        source: data.source as any,
        sourceConfig: data.sourceConfig,
        enabled: data.enabled,
      });
      navigate({ to: '/dashboard/subscriptions/$id', params: { id } });
    };

    // Show warning if source or sourceConfig changed
    if (sourceChanged) {
      modals.openConfirmModal({
        title: 'Confirm Changes',
        children: (
          <Text size="sm">
            Any version updates since the last check will be ignored. Version
            monitoring will restart from now.
          </Text>
        ),
        labels: { confirm: 'Continue', cancel: 'Cancel' },
        confirmProps: {
          variant: 'gradient',
          gradient: { from: 'violet', to: 'indigo' },
        },
        onConfirm: performUpdate,
      });
    } else {
      await performUpdate();
    }
  };

  const handleCancel = () => {
    navigate({ to: '/dashboard/subscriptions/$id', params: { id } });
  };

  return (
    <Stack gap="lg">
      {/* Page Header */}
      <Group gap="md">
        <Button
          component={Link}
          to={`/dashboard/subscriptions/${id}`}
          variant="subtle"
          color="gray"
          leftSection={<IconArrowLeft size={16} />}
          size="sm"
        >
          Back
        </Button>
      </Group>

      <Box>
        <Title order={2}>Edit Subscription</Title>
        <Text c="dimmed" size="sm">
          Modify subscription settings
        </Text>
      </Box>

      <SubscriptionForm
        mode="edit"
        initialData={subscription}
        onSubmit={handleSubmit}
        onCancel={handleCancel}
        isSubmitting={updateMutation.isPending}
      />
    </Stack>
  );
}
