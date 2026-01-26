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
  test('fills owner and repo from GitHub release URL', async () => {
    const screen = await renderForm();

    await screen.getByRole('button', { name: 'GitHub Release' }).click();

    const quickFill = screen.getByPlaceholder('https://github.com/owner/repo');
    await quickFill.fill('https://github.com/vercel/next.js');

    await expect.element(screen.getByLabelText('Owner')).toHaveValue('vercel');
    await expect
      .element(screen.getByLabelText('Repository'))
      .toHaveValue('next.js');
  });

  test('fills owner and repo from GitHub tags URL', async () => {
    const screen = await renderForm();

    await screen.getByRole('button', { name: 'GitHub Tags' }).click();

    const quickFill = screen.getByPlaceholder('https://github.com/owner/repo');
    await quickFill.fill('https://github.com/mantinedev/mantine');

    await expect
      .element(screen.getByLabelText('Owner'))
      .toHaveValue('mantinedev');
    await expect
      .element(screen.getByLabelText('Repository'))
      .toHaveValue('mantine');
  });

  test('fills owner and repo from GitHub commits URL', async () => {
    const screen = await renderForm();

    await screen.getByRole('button', { name: 'GitHub Commits' }).click();

    const quickFill = screen.getByPlaceholder('https://github.com/owner/repo');
    await quickFill.fill('https://github.com/tanstack/router');

    await expect
      .element(screen.getByLabelText('Owner'))
      .toHaveValue('tanstack');
    await expect
      .element(screen.getByLabelText('Repository'))
      .toHaveValue('router');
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

  test('fills owner and image from GHCR docker pull command', async () => {
    const screen = await renderForm();

    await screen.getByRole('button', { name: 'GitHub Container' }).click();

    const quickFill = screen.getByPlaceholder(
      'docker pull ghcr.io/owner/image:tag',
    );
    await quickFill.fill('docker pull ghcr.io/cloudnative-pg/postgresql:15');

    await expect
      .element(screen.getByLabelText('Owner'))
      .toHaveValue('cloudnative-pg');
    await expect
      .element(screen.getByLabelText('Image Name'))
      .toHaveValue('postgresql');
  });

  test.each([
    ['ghcr.io/owner/image:tag', 'ghcr.io/vercel/next.js:latest'],
    ['ghcr.io/owner/image', 'ghcr.io/vercel/next.js'],
    ['https://ghcr.io/owner/image', 'https://ghcr.io/vercel/next.js'],
  ])('fills owner and image from GHCR URL: %s', async (_label, input) => {
    const screen = await renderForm();

    await screen.getByRole('button', { name: 'GitHub Container' }).click();

    const quickFill = screen.getByPlaceholder(
      'docker pull ghcr.io/owner/image:tag',
    );
    await quickFill.fill(input);

    await expect.element(screen.getByLabelText('Owner')).toHaveValue('vercel');
    await expect
      .element(screen.getByLabelText('Image Name'))
      .toHaveValue('next.js');
  });

  test('fills owner and image from GitHub Packages URL', async () => {
    const screen = await renderForm();

    await screen.getByRole('button', { name: 'GitHub Container' }).click();

    const quickFill = screen.getByPlaceholder(
      'docker pull ghcr.io/owner/image:tag',
    );
    await quickFill.fill(
      'https://github.com/cloudnative-pg/postgres-containers/pkgs/container/postgresql',
    );

    await expect
      .element(screen.getByLabelText('Owner'))
      .toHaveValue('cloudnative-pg');
    await expect
      .element(screen.getByLabelText('Image Name'))
      .toHaveValue('postgresql');
  });

  test('fills org and package from npm URL', async () => {
    const screen = await renderForm();

    await screen.getByRole('button', { name: 'npm Package' }).click();

    const quickFill = screen.getByPlaceholder(
      'https://www.npmjs.com/package/@org/package',
    );
    await quickFill.fill('https://www.npmjs.com/package/@tanstack/router');

    await expect
      .element(screen.getByLabelText('Organization / Scope (optional)'))
      .toHaveValue('@tanstack');
    await expect
      .element(screen.getByLabelText('Package Name'))
      .toHaveValue('router');
  });

  test('fills crate name from crates.io URL', async () => {
    const screen = await renderForm();

    await screen.getByRole('button', { name: 'Cargo Crate' }).click();

    const quickFill = screen.getByPlaceholder('https://crates.io/crates/serde');
    await quickFill.fill('https://crates.io/crates/serde');

    await expect
      .element(screen.getByLabelText('Crate Name'))
      .toHaveValue('serde');
  });
});
