import { greeter } from './greeter';
import { cronJob, cronJobInitiator } from './cron';
import type { EndpointOptions } from '@restatedev/restate-sdk';

export * from './cron';
export * from './greeter';

export const services: EndpointOptions['services'] = [
  greeter,
  cronJob,
  cronJobInitiator,
];
