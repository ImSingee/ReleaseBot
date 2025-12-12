import { cronJob, cronJobInitiator } from './cron';
import { greeter } from './greeter';
import { hourlyChecker } from './hourly-checker';
import { setupService } from './setup-service';
import { subscriptionChecker } from './subscription-checker';
import { telegramNotifier } from './telegram-notifier';
import type { EndpointOptions } from '@restatedev/restate-sdk';

export * from './cron';
export * from './greeter';
export * from './hourly-checker';
export * from './setup-service';
export * from './subscription-checker';
export * from './telegram-notifier';

export const services: EndpointOptions['services'] = [
  greeter,
  cronJob,
  cronJobInitiator,
  setupService,
  hourlyChecker,
  subscriptionChecker,
  telegramNotifier,
];
