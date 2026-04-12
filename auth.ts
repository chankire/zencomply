import NextAuth from 'next-auth';
import MicrosoftEntraID from 'next-auth/providers/microsoft-entra-id';

export const { handlers, signIn, signOut, auth } = NextAuth({
  providers: [
    MicrosoftEntraID({
      clientId: process.env.MICROSOFT_CLIENT_ID!,
      clientSecret: process.env.MICROSOFT_CLIENT_SECRET!,
      // multi-tenant: 'common' allows any Microsoft organisation to sign in
      issuer: 'https://login.microsoftonline.com/common/v2.0',
      authorization: {
        params: {
          scope: 'openid profile email',
          tenant: 'common',
        },
      },
    }),
  ],
  pages: {
    signIn: '/login',
    error: '/login',
  },
  callbacks: {
    async jwt({ token, account, profile }) {
      if (account && profile) {
        token.email = profile.email ?? token.email;
        token.name = profile.name ?? token.name;
        // Microsoft-specific: organisation name from Entra ID
        const p = profile as Record<string, unknown>;
        token.organization = (p['company_name'] as string) ?? (p['onPremisesSamAccountName'] as string) ?? 'Microsoft Organisation';
        token.provider = 'microsoft';
      }
      return token;
    },
    async session({ session, token }) {
      session.user.email = token.email as string;
      session.user.name = token.name as string;
      (session as Record<string, unknown> & typeof session).organization = token.organization;
      (session as Record<string, unknown> & typeof session).provider = token.provider;
      return session;
    },
  },
});
