import { useMutation } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';
import { toast } from 'sonner';
import {
  createSubscription,
  deleteSubscription,
  previewSubscription,
  previewSubscriptionByConfig,
  toggleSubscription,
  updateSubscription,
} from '../-api/subscriptions';
import type { PreviewSubscriptionInput } from './-preview';

export function useCreateSubscription() {
  const router = useRouter();

  return useMutation({
    mutationFn: (params: {
      name: string | null;
      source:
        | 'github-release'
        | 'github-tag'
        | 'github-commit'
        | 'dockerhub-image-tag'
        | 'ghcr-image-tag'
        | 'npm-version'
        | 'cargo-version'
        | 'advanced';
      sourceConfig: Record<string, unknown>;
    }) => createSubscription({ data: params }),
    onSuccess: async () => {
      await router.invalidate();
      toast.success('Subscription created successfully');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to create subscription');
    },
  });
}

export function useUpdateSubscription() {
  const router = useRouter();

  return useMutation({
    mutationFn: (params: {
      id: string;
      name?: string | null;
      enabled?: boolean;
      source?:
        | 'github-release'
        | 'github-tag'
        | 'github-commit'
        | 'dockerhub-image-tag'
        | 'ghcr-image-tag'
        | 'npm-version'
        | 'cargo-version'
        | 'advanced';
      sourceConfig?: Record<string, unknown>;
    }) => updateSubscription({ data: { ...params, action: 'update' } }),
    onSuccess: async () => {
      await router.invalidate();
      toast.success('Subscription updated successfully');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to update subscription');
    },
  });
}

export function useDeleteSubscription() {
  const router = useRouter();

  return useMutation({
    mutationFn: (params: { id: string }) =>
      deleteSubscription({ data: { id: params.id, action: 'delete' } }),
    onSuccess: async () => {
      await router.invalidate();
      toast.success('Subscription deleted successfully');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to delete subscription');
    },
  });
}

export function useToggleSubscription() {
  const router = useRouter();

  return useMutation({
    mutationFn: (params: { id: string }) =>
      toggleSubscription({ data: params }),
    onSuccess: async () => {
      await router.invalidate();
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to toggle subscription');
    },
  });
}

export function usePreviewSubscription() {
  return useMutation({
    mutationFn: (params: { id: string }) =>
      previewSubscription({ data: params }),
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to load preview');
    },
  });
}

export function usePreviewSubscriptionByConfig() {
  return useMutation({
    mutationFn: (params: PreviewSubscriptionInput) =>
      previewSubscriptionByConfig({ data: params }),
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to load preview');
    },
  });
}
