import { betterAuth } from 'better-auth/minimal';
import { admin, oneTap } from 'better-auth/plugins';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { tanstackStartCookies } from 'better-auth/tanstack-start';

// FIXME: We have to use ../db (rather than ~db) here to make @better-auth/cli happy
// See https://github.com/better-auth/better-auth/issues/6373
import { db } from '../db';

const disableSignup = process.env.DISABLE_SIGNUP === '1';

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: 'pg',
  }),
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID as string,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
      disableSignUp: disableSignup,
    },
  },
  experimental: { joins: true },
  // advanced: {
  //   ipAddress: {
  //     ipAddressHeaders: ["x-forwarded-for", "cf-connecting-ip"],
  //   },
  // },
  plugins: [
    oneTap(),
    admin(),
    tanstackStartCookies(), // This should be the last plugin
  ],
});
