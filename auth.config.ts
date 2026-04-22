import type { NextAuthConfig } from 'next-auth';
import Google from 'next-auth/providers/google';
import Credentials from 'next-auth/providers/credentials';

/**
 * Edge-safe auth config — shared between middleware (edge runtime) and
 * the full auth.ts (which layers the Prisma adapter on top).
 *
 * Credentials.authorize is intentionally a stub here; the real lookup lives
 * in auth.ts where we can import Prisma without breaking the edge bundle.
 */
const providers: NextAuthConfig['providers'] = [
  Credentials({
    credentials: {
      email: { label: 'Email', type: 'email' },
      password: { label: 'Password', type: 'password' }
    },
    async authorize() {
      // Overridden in auth.ts with the real Prisma-backed implementation.
      return null;
    }
  })
];

// Only enable Google if env vars are present — otherwise the button is hidden.
if (process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET) {
  providers.push(
    Google({
      clientId: process.env.AUTH_GOOGLE_ID,
      clientSecret: process.env.AUTH_GOOGLE_SECRET,
      allowDangerousEmailAccountLinking: true
    })
  );
}

export const authConfig = {
  providers,
  pages: { signIn: '/login' },
  callbacks: {
    authorized({ auth, request }) {
      const { pathname } = request.nextUrl;
      const isAuthed = !!auth?.user;

      // Public routes
      const publicPaths = ['/login', '/signup', '/api/auth'];
      const isPublic = publicPaths.some(p => pathname === p || pathname.startsWith(p + '/'));

      if (isPublic) {
        // Logged-in users visiting /login or /signup → send to dashboard
        if (isAuthed && (pathname === '/login' || pathname === '/signup')) {
          return Response.redirect(new URL('/', request.nextUrl));
        }
        return true;
      }

      if (!isAuthed) {
        const callback = encodeURIComponent(pathname + request.nextUrl.search);
        return Response.redirect(new URL(`/login?callbackUrl=${callback}`, request.nextUrl));
      }

      // Role-gated admin routes
      const role = (auth.user as any).role as string | undefined;
      if (pathname.startsWith('/admin') && role !== 'admin' && role !== 'super_admin') {
        return Response.redirect(new URL('/', request.nextUrl));
      }
      return true;
    },
    async jwt({ token, user, trigger, session }) {
      if (user) {
        token.id = (user as any).id;
        token.role = (user as any).role ?? 'user';
      }
      // Allow session.update({ role }) from a server action to refresh the token
      if (trigger === 'update' && session?.role) {
        token.role = session.role;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as any).id = token.id as string;
        (session.user as any).role = (token.role as string) ?? 'user';
      }
      return session;
    }
  },
  session: { strategy: 'jwt' },
  trustHost: true
} satisfies NextAuthConfig;
