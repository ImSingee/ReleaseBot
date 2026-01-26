import { MantineProvider } from '@mantine/core';
import { ModalsProvider } from '@mantine/modals';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from 'vitest-browser-react';
import { describe, expect, test, vi } from 'vitest';
import { SubscriptionForm } from './-components/SubscriptionForm';
import type { ReactNode } from 'react';
import { shadcnTheme as theme } from '~ui/shadcn-blue-theme/theme';
import { shadcnCssVariableResolver as cssVariablesResolver } from '~ui/shadcn-blue-theme/cssVariableResolver';

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
      mutations: {
        retry: false,
      },
    },
  });

  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <MantineProvider
        theme={theme}
        cssVariablesResolver={cssVariablesResolver}
      >
        <ModalsProvider>
          <QueryClientProvider client={queryClient}>
            {children}
          </QueryClientProvider>
        </ModalsProvider>
      </MantineProvider>
    );
  };
};

const renderForm = async () => {
  const Wrapper = createWrapper();

  return render(
    <SubscriptionForm
      mode="create"
      onSubmit={vi.fn().mockResolvedValue(undefined)}
      onCancel={vi.fn()}
      isSubmitting={false}
    />,
    { wrapper: Wrapper },
  );
};

describe('SubscriptionForm quick fill', () => {
  test('fills owner and repo from GitHub URL', async () => {
    const screen = await renderForm();

    await screen.getByRole('button', { name: 'GitHub Release' }).click();

    const quickFill = screen.getByPlaceholder('https://github.com/owner/repo');
    await quickFill.fill('https://github.com/vercel/next.js');

    await expect.element(screen.getByLabelText('Owner')).toHaveValue('vercel');
    await expect
      .element(screen.getByLabelText('Repository'))
      .toHaveValue('next.js');
  });

  test('fills owner and image from Docker Hub URL', async () => {
    const screen = await renderForm();

    await screen.getByRole('button', { name: 'Docker Hub' }).click();

    const quickFill = screen.getByPlaceholder(
      'https://hub.docker.com/r/owner/image',
    );
    await quickFill.fill('https://hub.docker.com/r/library/nginx');

    await expect.element(screen.getByLabelText('Owner')).toHaveValue('library');
    await expect
      .element(screen.getByLabelText('Image Name'))
      .toHaveValue('nginx');
  });
});
