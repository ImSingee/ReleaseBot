import * as restate from '@restatedev/restate-sdk';

import { cronJob } from './cron';

// Fixed job ID for hourly subscription checker
const HOURLY_CHECKER_JOB_ID = 'hourly-subscription-checker';

export const setupService = restate.service({
  name: 'SetupService',
  handlers: {
    /**
     * Initialize scheduled tasks
     * Idempotent: multiple calls won't create duplicates or error
     */
    initialize: async (ctx: restate.Context) => {
      // Check if CronJob already exists
      const existingJob = await ctx
        .objectClient(cronJob, HOURLY_CHECKER_JOB_ID)
        .getInfo();

      if (existingJob) {
        return {
          status: 'already_exists',
          jobId: HOURLY_CHECKER_JOB_ID,
          nextExecutionTime: existingJob.next_execution_time,
        };
      }

      // Create hourly CronJob
      await ctx.objectClient(cronJob, HOURLY_CHECKER_JOB_ID).initiate({
        id: HOURLY_CHECKER_JOB_ID,
        cronExpression: '0 * * * *', // Every hour at minute 0
        service: 'HourlyChecker',
        method: 'check',
      });

      // Get the created job info
      const jobInfo = await ctx
        .objectClient(cronJob, HOURLY_CHECKER_JOB_ID)
        .getInfo();

      return {
        status: 'created',
        jobId: HOURLY_CHECKER_JOB_ID,
        nextExecutionTime: jobInfo?.next_execution_time,
      };
    },

    /**
     * Get initialization status
     */
    getStatus: async (ctx: restate.Context) => {
      const job = await ctx
        .objectClient(cronJob, HOURLY_CHECKER_JOB_ID)
        .getInfo();

      return {
        initialized: job !== null,
        jobId: HOURLY_CHECKER_JOB_ID,
        job,
      };
    },

    /**
     * Cancel and remove the scheduled task
     * Useful for maintenance or reconfiguration
     */
    teardown: async (ctx: restate.Context) => {
      const existingJob = await ctx
        .objectClient(cronJob, HOURLY_CHECKER_JOB_ID)
        .getInfo();

      if (!existingJob) {
        return {
          status: 'not_found',
          jobId: HOURLY_CHECKER_JOB_ID,
        };
      }

      await ctx.objectClient(cronJob, HOURLY_CHECKER_JOB_ID).cancel();

      return {
        status: 'cancelled',
        jobId: HOURLY_CHECKER_JOB_ID,
      };
    },
  },
});

export type SetupServiceType = typeof setupService;
