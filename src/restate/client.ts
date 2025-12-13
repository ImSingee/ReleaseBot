import * as clients from '@restatedev/restate-sdk-clients';
import type { GreeterService, SubscriptionCheckerService } from './jobs';

const RESTATE_INGRESS_URL = process.env.RESTATE_INGRESS_URL;
if (!RESTATE_INGRESS_URL) {
  throw new Error('RESTATE_INGRESS_URL is not set');
}

export const restateClient = clients.connect({ url: RESTATE_INGRESS_URL });

export const greeterClient = restateClient.serviceClient<GreeterService>({
  name: 'Greeter',
});

export const subscriptionCheckerSendClient = (subscriptionId: string) =>
  restateClient.objectSendClient<SubscriptionCheckerService>(
    { name: 'SubscriptionChecker' },
    subscriptionId,
  );
