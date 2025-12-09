import { createFileRoute } from '@tanstack/react-router';
import { sendTelegramMessage } from './-callback/telegram';
import { handleBindCommand } from './-callback/bind';
import type { TelegramUpdate } from './-callback/types';

export const Route = createFileRoute('/api/telegram/callback')({
  server: {
    handlers: {
      POST: async ({ request }: { request: Request }) => {
        // Verify the request is from Telegram
        const secretToken = process.env.TELEGRAM_BOT_API_SECRET_TOKEN;
        const headerToken = request.headers.get(
          'X-Telegram-Bot-Api-Secret-Token',
        );

        if (secretToken && headerToken !== secretToken) {
          return Response.json({ error: 'Unauthorized' }, { status: 401 });
        }

        try {
          const update: TelegramUpdate = await request.json();
          const message = update.message;

          if (!message?.text) {
            return Response.json({ ok: true });
          }

          const chatId = message.chat.id;
          const text = message.text.trim();

          // Handle /start command (Quick Connect)
          // Format: /start <bindCode>
          if (text.startsWith('/start ')) {
            const bindCode = text.slice(7).trim();
            if (bindCode) {
              await handleBindCommand(chatId, bindCode, message.from);
            } else {
              await sendTelegramMessage(
                chatId,
                'Welcome to ReleaseBot! 🚀\n\nTo connect your account, please use the "Connect Telegram" button in the dashboard.',
              );
            }
            return Response.json({ ok: true });
          }

          // Handle /start without code
          if (text === '/start') {
            await sendTelegramMessage(
              chatId,
              'Welcome to ReleaseBot! 🚀\n\nTo connect your account, please use the "Connect Telegram" button in the dashboard.',
            );
            return Response.json({ ok: true });
          }

          // Handle /connect command (Manual Connect)
          // Format: /connect <bindCode>
          if (text.startsWith('/connect ')) {
            const bindCode = text.slice(9).trim();
            if (bindCode) {
              await handleBindCommand(chatId, bindCode, message.from);
            } else {
              await sendTelegramMessage(
                chatId,
                '❌ Please provide a code. Usage: /connect YOUR_CODE',
              );
            }
            return Response.json({ ok: true });
          }

          if (text === '/connect') {
            await sendTelegramMessage(
              chatId,
              '❌ Please provide a code. Usage: /connect YOUR_CODE',
            );
            return Response.json({ ok: true });
          }

          return Response.json({ ok: true });
        } catch (error) {
          console.error('Telegram webhook error:', error);
          return Response.json({ ok: true });
        }
      },
    },
  },
});
