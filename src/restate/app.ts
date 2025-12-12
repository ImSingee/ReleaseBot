import * as restate from '@restatedev/restate-sdk';
import { services } from './jobs';

void restate.serve({
  services: services,
  port: 9080,
});
