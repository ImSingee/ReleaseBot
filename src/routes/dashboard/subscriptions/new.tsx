import { Link, createFileRoute, useNavigate } from '@tanstack/react-router';
import { Box, Button, Group, Stack, Text, Title } from '@mantine/core';
import { IconArrowLeft } from '@tabler/icons-react';
import { useCreateSubscription } from './-hooks';
import { SubscriptionForm } from './-components/SubscriptionForm';

export const Route = createFileRoute('/dashboard/subscriptions/new')({
  component: NewSubscriptionPage,
});

function NewSubscriptionPage() {
  const navigate = useNavigate();
  const createMutation = useCreateSubscription();

  const handleSubmit = async (data: {
    name: string | null;
    source: string;
    sourceConfig: Record<string, unknown>;
    enabled: boolean;
  }) => {
    await createMutation.mutateAsync({
      name: data.name,
      source: data.source as any,
      sourceConfig: data.sourceConfig,
    });
    navigate({ to: '/dashboard/subscriptions' });
  };

  const handleCancel = () => {
    navigate({ to: '/dashboard/subscriptions' });
  };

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

      <Box>
        <Title order={2}>Add Subscription</Title>
        <Text c="dimmed" size="sm">
          Choose a source type and configure your subscription
        </Text>
      </Box>

      <SubscriptionForm
        mode="create"
        onSubmit={handleSubmit}
        onCancel={handleCancel}
        isSubmitting={createMutation.isPending}
      />
    </Stack>
  );
}
