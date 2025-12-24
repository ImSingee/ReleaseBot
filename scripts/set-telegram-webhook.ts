import * as readline from 'node:readline';

const botToken = process.env.TELEGRAM_BOT_TOKEN;
const secretAPIToken = process.env.TELEGRAM_BOT_API_SECRET_TOKEN;

// Check required environment variables
if (!botToken) {
  console.error('❌ Error: TELEGRAM_BOT_TOKEN is not set');
  process.exit(1);
}

if (!secretAPIToken) {
  console.error('❌ Error: TELEGRAM_BOT_API_SECRET_TOKEN is not set');
  process.exit(1);
}

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

function prompt(question: string): Promise<string> {
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      resolve(answer.trim());
    });
  });
}

async function setWebhook(url: string) {
  const apiUrl = `https://api.telegram.org/bot${botToken}/setWebhook`;

  const response = await fetch(apiUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      url,
      secret_token: secretAPIToken,
      allowed_updates: ['message'],
    }),
  });

  const result = await response.json();
  return result;
}

async function getWebhookInfo() {
  const apiUrl = `https://api.telegram.org/bot${botToken}/getWebhookInfo`;
  const response = await fetch(apiUrl);
  const result = await response.json();
  return result;
}

async function main() {
  console.log('🤖 Telegram Webhook Setup\n');

  // Get current webhook info
  console.log('Fetching current webhook info...');
  const currentInfo = await getWebhookInfo();

  if (currentInfo.ok && currentInfo.result.url) {
    console.log(`Current webhook URL: ${currentInfo.result.url}\n`);
  } else {
    console.log('No webhook is currently set.\n');
  }

  // Prompt for domain URL
  const domainUrl = await prompt(
    'Enter your domain URL (e.g., https://yourdomain.com): ',
  );

  if (!domainUrl) {
    console.log('❌ No URL provided. Exiting.');
    rl.close();
    process.exit(1);
  }

  // Validate URL format
  try {
    new URL(domainUrl);
  } catch {
    console.error('❌ Invalid URL format.');
    rl.close();
    process.exit(1);
  }

  // Build full webhook URL with fixed callback path
  const webhookUrl = domainUrl.replace(/\/+$/, '') + '/api/telegram/callback';

  // Confirm before setting
  const confirm = await prompt(`\nSet webhook to "${webhookUrl}"? (y/N): `);

  if (confirm.toLowerCase() !== 'y') {
    console.log('Cancelled.');
    rl.close();
    process.exit(0);
  }

  // Set the webhook
  console.log('\nSetting webhook...');
  const result = await setWebhook(webhookUrl);

  if (result.ok) {
    console.log('✅ Webhook set successfully!');
    console.log(`   URL: ${webhookUrl}`);
    console.log(`   Secret token: configured`);
  } else {
    console.error('❌ Failed to set webhook:');
    console.error(result);
  }

  rl.close();
}

main().catch((error) => {
  console.error('Error:', error);
  rl.close();
  process.exit(1);
});
