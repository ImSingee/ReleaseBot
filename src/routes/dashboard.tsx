import { createFileRoute, redirect } from '@tanstack/react-router';
import { createServerFn } from '@tanstack/react-start';
import { getRequest } from '@tanstack/react-start/server';
import { DashboardLayout } from './dashboard/-layout';
import { auth } from '~auth/server';

const getSession = createServerFn({ method: 'GET' }).handler(async () => {
  const request = getRequest();
  const session = await auth.api.getSession({ headers: request.headers });
  return session;
});

export const Route = createFileRoute('/dashboard')({
  beforeLoad: async () => {
    const session = await getSession();
    if (!session) {
      throw redirect({ to: '/signin' });
    }
    return { session };
  },
  loader: ({ context }) => {
    return { session: context.session };
  },
  component: DashboardLayout,
});
