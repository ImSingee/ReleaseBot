import { ulid as genUlid0 } from 'ulid';
import { db, schema } from '../src/db';
import type { NotificationChannelType } from '../src/db/schema';

function genUlid() {
  return genUlid0().toLowerCase();
}

// Clear the database in dependency-safe order
async function clearDatabase() {
  console.log('🧹 Clearing existing data...');

  // Deletion order matters: remove child tables before parent tables
  await db.delete(schema.notificationChannels);

  console.log('✅ Database cleared');
}

const sampleNotificationChannels: Array<{
  name: string;
  type: NotificationChannelType;
  telegramChatId: string;
  enabled: boolean;
}> = [
  {
    name: 'Telegram Bot',
    type: 'telegram',
    telegramChatId: '12345678',
    enabled: true,
  },
];

async function seedNotificationChannels() {
  console.log('📦 Inserting notification channels...');

  // Get an existing user to associate channels with
  const users = await db.select().from(schema.user).limit(1);

  if (users.length === 0) {
    console.log(
      '⚠️ No users found. Please create a user first before seeding notification channels.',
    );
    return;
  }

  const userId = users[0].id;

  const seededChannels = await db
    .insert(schema.notificationChannels)
    .values(
      sampleNotificationChannels.map((channel) => ({
        id: genUlid(),
        userId,
        name: channel.name,
        type: channel.type,
        telegramChatId: channel.telegramChatId,
        enabled: channel.enabled,
      })),
    )
    .returning({
      id: schema.notificationChannels.id,
      name: schema.notificationChannels.name,
    });

  console.log(`✅ Seeded ${seededChannels.length} notification channels`);
}

async function main() {
  await clearDatabase();

  await seedNotificationChannels();

  console.log('🎉 Finished seeding all apps!');
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
