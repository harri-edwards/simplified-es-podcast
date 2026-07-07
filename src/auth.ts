import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import Credentials from "next-auth/providers/credentials";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { prisma } from "@/lib/db";
import { googleConfigured, guestEnabled, GUEST_EMAIL } from "@/lib/auth-config";

// Provider list is assembled from what's configured. Google is the real path;
// the guest credentials provider is only added when guest login is enabled.
const providers = [];

if (googleConfigured) {
  providers.push(
    Google({
      clientId: process.env.AUTH_GOOGLE_ID,
      clientSecret: process.env.AUTH_GOOGLE_SECRET,
    }),
  );
}

if (guestEnabled) {
  providers.push(
    Credentials({
      id: "guest",
      name: "Guest",
      credentials: {},
      // No password — this is a local demo account. Find-or-create a stable
      // guest user so its practice history persists between visits.
      authorize: async () => {
        const user =
          (await prisma.user.findUnique({ where: { email: GUEST_EMAIL } })) ??
          (await prisma.user.create({
            data: { email: GUEST_EMAIL, name: "Guest golfer" },
          }));
        return { id: user.id, name: user.name, email: user.email, image: user.image };
      },
    }),
  );
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma),
  // JWT sessions so the Credentials (guest) provider works alongside the
  // database-backed Google adapter.
  session: { strategy: "jwt" },
  trustHost: true,
  providers,
  pages: { signIn: "/login" },
  callbacks: {
    jwt({ token, user }) {
      if (user?.id) token.sub = user.id;
      return token;
    },
    session({ session, token }) {
      if (token.sub && session.user) session.user.id = token.sub;
      return session;
    },
  },
});
