import { relations, sql } from 'drizzle-orm';
import {
  timestamp as _timestamp,
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

import { ulid as genUlid0 } from 'ulid';

import { user } from './auth-schema';

export * from './auth-schema';

/** ================== utils ================== */
function timestamp(name?: string) {
  if (!name) {
    return _timestamp({ withTimezone: true, mode: 'date' });
  }
  return _timestamp(name, { withTimezone: true, mode: 'date' });
}

function genUlid() {
  return genUlid0().toLowerCase();
}

function ulid(name?: string) {
  if (!name) {
    return text();
  } else {
    return text(name);
  }
}

const createdAt = timestamp('created_at').notNull().defaultNow();
const updatedAt = timestamp('updated_at')
  .notNull()
  .defaultNow()
  // use sql`now()` if https://github.com/drizzle-team/drizzle-orm/issues/2388 get fixed
  .$onUpdate(() => new Date());
// const deletedAt = timestamp("deleted_at");

const RESTRICT = { onUpdate: 'restrict', onDelete: 'restrict' } as const;
// const CASCADE = { onUpdate: 'cascade', onDelete: 'cascade' } as const;

/** ================== notification channels ================== */
export type NotificationChannelType = 'telegram';

export const notificationChannels = pgTable(
  'notification_channels',
  {
    id: ulid().$defaultFn(genUlid).primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, RESTRICT),
    name: text().notNull(),
    type: text().$type<NotificationChannelType>().notNull(),
    info: jsonb().$type<Record<string, unknown>>().notNull(),
    telegramChatId: text('telegram_chat_id'),
    enabled: boolean().notNull().default(true),
    createdAt,
    updatedAt,
  },
  (table) => [
    index('notification_channels_user_id_idx').on(table.userId),
    uniqueIndex('notification_channels_user_id_type_unique_idx').on(
      table.userId,
      table.type,
    ),
    check('notification_channels_type_check', sql`type IN ('telegram')`),
    check(
      'notification_channels_telegram_chat_id_check',
      sql`${table.type} != 'telegram' OR ${table.telegramChatId} IS NOT NULL`,
    ),
  ],
);

export const notificationChannelsRelations = relations(
  notificationChannels,
  ({ one }) => ({
    user: one(user, {
      fields: [notificationChannels.userId],
      references: [user.id],
    }),
  }),
);

/** ================== subscriptions ================== */
/**
 * Source type IDs aligned with anyfeed API module IDs
 * @see GET /_/modules on the configured Anyfeed server
 */
export type SubscriptionSourceType =
  | 'github-release'
  | 'github-tag'
  | 'github-commit'
  | 'dockerhub-image-tag'
  | 'ghcr-image-tag'
  | 'npm-version'
  | 'cargo-version'
  | 'advanced';

export type SubscriptionSourceConfig =
  | {
      type: 'github-release';
      params: { owner: string; repo: string; ignorePreRelease?: boolean };
    }
  | { type: 'github-tag'; params: { owner: string; repo: string } }
  | { type: 'github-commit'; params: { owner: string; repo: string } }
  | {
      type: 'dockerhub-image-tag';
      params: { owner: string; image: string; arch?: string };
    }
  | {
      type: 'ghcr-image-tag';
      params: { owner: string; image: string; arch?: string };
    }
  | { type: 'npm-version'; params: { org?: string; package: string } }
  | { type: 'cargo-version'; params: { crate: string } }
  | {
      type: 'advanced';
      /** Raw DynamicRequest body for anyfeed API */

      body: Record<string, any>;
    };

export const subscriptions = pgTable(
  'subscriptions',
  {
    id: ulid().$defaultFn(genUlid).primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, RESTRICT),
    name: text(), // Display name (optional)
    source: text().$type<SubscriptionSourceType>().notNull(),
    sourceConfig: jsonb('source_config')
      .$type<SubscriptionSourceConfig>()
      .notNull(),
    enabled: boolean().notNull().default(true),
    lastCheckedAt: timestamp('last_checked_at'), // Last time we checked for updates
    lastVersion: text('last_version'), // Last version/release we notified about
    createdAt,
    updatedAt,
  },
  (table) => [
    index('subscriptions_user_id_idx').on(table.userId),
    index('subscriptions_source_idx').on(table.source),
    index('subscriptions_enabled_idx').on(table.enabled),
    check(
      'subscriptions_source_check',
      sql`source IN ('github-release', 'github-tag', 'github-commit', 'dockerhub-image-tag', 'ghcr-image-tag', 'npm-version', 'cargo-version', 'advanced')`,
    ),
  ],
);

export const subscriptionsRelations = relations(subscriptions, ({ one }) => ({
  user: one(user, {
    fields: [subscriptions.userId],
    references: [user.id],
  }),
}));

// Type for client use
export type Subscription = typeof subscriptions.$inferSelect;

/** ================== notification stats ================== */
/**
 * Daily notification statistics per user (UTC date)
 */
export const notificationStats = pgTable(
  'notification_stats',
  {
    userId: text('user_id')
      .notNull()
      .references(() => user.id, RESTRICT),
    /** UTC date in YYYY-MM-DD format */
    date: text().notNull(),
    /** Number of notifications sent on this date */
    count: integer().notNull().default(0),
    createdAt,
    updatedAt,
  },
  (table) => [primaryKey({ columns: [table.userId, table.date] })],
);

export const notificationStatsRelations = relations(
  notificationStats,
  ({ one }) => ({
    user: one(user, {
      fields: [notificationStats.userId],
      references: [user.id],
    }),
  }),
);

/** ================== verification codes ================== */
export type VerificationCodeType = 'telegram_bind_id';

export const verificationCodes = pgTable('verification_codes', {
  code: text().primaryKey(),
  type: text().$type<VerificationCodeType>().notNull(),
  userId: text(),
  value: jsonb().$type<Record<string, unknown>>().notNull(),
  createdAt,
});

/** ================== user limits ================== */
/**
 * User limits table for tracking subscription limits and plan info.
 * Not all users have an entry - if missing, use default Free limits.
 */
export const userLimits = pgTable('user_limits', {
  userId: text('user_id')
    .primaryKey()
    .references(() => user.id, RESTRICT),
  /** Plan name for display (e.g., "Sponsor", "Pro") */
  planName: text('plan_name').notNull(),
  /** Maximum number of subscriptions allowed */
  subscriptionLimit: integer('subscription_limit').notNull().default(50),
  createdAt,
  updatedAt,
});

export const userLimitsRelations = relations(userLimits, ({ one }) => ({
  user: one(user, {
    fields: [userLimits.userId],
    references: [user.id],
  }),
}));

// Type for client use
export type UserLimit = typeof userLimits.$inferSelect;

/** ================== user settings ================== */
/**
 * User notification settings.
 * Not all users have an entry - if missing, use defaults:
 * - notification_mode: 'paused'
 * - scheduled_daily_push_time: null
 */
export type NotificationMode = 'paused' | 'daily';

export const userSettings = pgTable(
  'user_settings',
  {
    userId: text('user_id')
      .primaryKey()
      .references(() => user.id, RESTRICT),
    notificationMode: text('notification_mode')
      .$type<NotificationMode>()
      .notNull()
      .default('paused'),
    /** Hour in UTC (0-23) for daily scheduled push. Frontend converts to/from user's timezone. Required when notification_mode is 'daily'. */
    scheduledDailyPushTime: integer('scheduled_daily_push_time'),
    /** Reason for paused status. Set by system when auto-paused due to errors (e.g., Telegram blocked). Cleared when user manually changes notification mode. */
    pausedReason: text('paused_reason'),
    createdAt,
    updatedAt,
  },
  (table) => [
    check(
      'user_settings_daily_push_time_check',
      sql`${table.notificationMode} != 'daily' OR ${table.scheduledDailyPushTime} IS NOT NULL`,
    ),
  ],
);

export const userSettingsRelations = relations(userSettings, ({ one }) => ({
  user: one(user, {
    fields: [userSettings.userId],
    references: [user.id],
  }),
}));

// Type for client use
export type UserSettings = typeof userSettings.$inferSelect;
