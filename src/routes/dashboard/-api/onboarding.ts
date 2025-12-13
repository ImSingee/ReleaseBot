import { queryOptions } from '@tanstack/react-query';
import { createServerFn } from '@tanstack/react-start';
import { getRequest } from '@tanstack/react-start/server';
import { and, eq } from 'drizzle-orm';
import { auth } from '~auth/server';
import { db, schema } from '~/db';

export interface OnboardingStep {
  id: string;
  completed: boolean;
}

export interface OnboardingStatus {
  steps: {
    account: OnboardingStep;
    telegram: OnboardingStep;
    subscription: OnboardingStep;
    notification: OnboardingStep;
  };
  /** Telegram bind token, only present if telegram is not connected */
  telegramBindToken: string | null;
  /** Whether all onboarding steps are complete */
  isComplete: boolean;
}

function generateBindCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 18; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export const getOnboardingStatus = createServerFn({
  method: 'GET',
}).handler(async (): Promise<OnboardingStatus> => {
  const request = getRequest();
  const session = await auth.api.getSession({ headers: request.headers });

  if (!session) {
    throw new Error('Unauthorized');
  }

  const userId = session.user.id;

  // Step 1: Account - always completed since user is logged in
  const accountCompleted = true;

  // Step 2: Telegram - check if user has a telegram channel with chatId
  const telegramChannel = await db.query.notificationChannels.findFirst({
    where: and(
      eq(schema.notificationChannels.userId, userId),
      eq(schema.notificationChannels.type, 'telegram'),
    ),
  });
  const telegramCompleted = !!telegramChannel?.telegramChatId;

  // Get or create telegram bind token if not connected
  let telegramBindToken: string | null = null;
  if (!telegramCompleted) {
    let verification = await db.query.verificationCodes.findFirst({
      where: and(
        eq(schema.verificationCodes.userId, userId),
        eq(schema.verificationCodes.type, 'telegram_bind_id'),
      ),
    });

    if (!verification) {
      const code = generateBindCode();
      const [newVerification] = await db
        .insert(schema.verificationCodes)
        .values({
          code,
          type: 'telegram_bind_id',
          userId,
          value: {},
        })
        .returning();
      verification = newVerification;
    }
    telegramBindToken = verification.code;
  }

  // Step 3: Subscription - check if user has at least one subscription
  const subscription = await db.query.subscriptions.findFirst({
    where: eq(schema.subscriptions.userId, userId),
  });
  const subscriptionCompleted = !!subscription;

  // Step 4: Notification - check if user has configured notification settings
  const userSettings = await db.query.userSettings.findFirst({
    where: eq(schema.userSettings.userId, userId),
  });
  const notificationCompleted = !!userSettings;

  // Calculate overall completion
  const isComplete =
    telegramCompleted && subscriptionCompleted && notificationCompleted;

  return {
    steps: {
      account: { id: 'account', completed: accountCompleted },
      telegram: { id: 'telegram', completed: telegramCompleted },
      subscription: { id: 'subscription', completed: subscriptionCompleted },
      notification: { id: 'notification', completed: notificationCompleted },
    },
    telegramBindToken,
    isComplete,
  };
});

export const onboardingQueryOptions = () =>
  queryOptions({
    queryKey: ['onboarding'],
    queryFn: () => getOnboardingStatus(),
    refetchOnWindowFocus: true,
    // Poll every 5 seconds if onboarding is not complete
    refetchInterval: (query) => (query.state.data?.isComplete ? false : 5000),
  });
