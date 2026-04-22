import NextAuth from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import Google from 'next-auth/providers/google';
import { PrismaAdapter } from '@auth/prisma-adapter';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/db';
import { authConfig } from './auth.config';

/**
 * Full auth setup — runs in Node.js runtime only. The middleware uses
 * auth.config.ts directly so it stays edge-safe (no Prisma).
 */
export const { auth, handlers, signIn, signOut } = NextAuth({
  ...authConfig,
  adapter: PrismaAdapter(prisma),
  providers: [
    Credentials({
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' }
      },
      async authorize(creds) {
        const email = String(creds?.email ?? '').trim().toLowerCase();
        const password = String(creds?.password ?? '');
        if (!email || !password) return null;

        const user = await prisma.user.findUnique({ where: { email } });
        if (!user || !user.password) return null;
        if (!user.isActive) return null;

        const ok = await bcrypt.compare(password, user.password);
        if (!ok) return null;

        return {
          id: user.id,
          email: user.email,
          name: user.name ?? user.email,
          image: user.image ?? undefined,
          role: user.role
        } as any;
      }
    }),
    ...(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET
      ? [Google({
          clientId: process.env.AUTH_GOOGLE_ID,
          clientSecret: process.env.AUTH_GOOGLE_SECRET,
          allowDangerousEmailAccountLinking: true
        })]
      : [])
  ],
  events: {
    async createUser({ user }) {
      // First user ever → super_admin. Emails on SUPER_ADMIN_EMAILS list → super_admin.
      const superList = (process.env.SUPER_ADMIN_EMAILS ?? '')
        .split(',')
        .map(s => s.trim().toLowerCase())
        .filter(Boolean);
      const isListed = user.email && superList.includes(user.email.toLowerCase());
      const total = await prisma.user.count();
      if (isListed || total === 1) {
        await prisma.user.update({
          where: { id: user.id! },
          data: { role: 'super_admin' }
        });
      }
    }
  }
});
