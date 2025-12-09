import { createAuthClient } from 'better-auth/react';
import { oneTapClient } from 'better-auth/client/plugins';

export const authClient = createAuthClient({
  // baseURL: "http://localhost:3000", // The base URL of the server (optional if you're using the same domain)
  plugins: [
    oneTapClient({
      clientId: import.meta.env.VITE_GOOGLE_CLIENT_ID,
    }),
  ],
});

export type Session = typeof authClient.$Infer.Session;
