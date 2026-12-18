import { getServerSession } from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import connectDB from "@/lib/db";
import User from "@/models/User";

export function normalizeEmail(email) {
  return String(email || "").trim().toLowerCase();
}

export function isAdminEmail(email) {
  const adminEmail = normalizeEmail(process.env.ADMIN_EMAIL);
  const candidate = normalizeEmail(email);
  return Boolean(adminEmail && candidate && adminEmail === candidate);
}

export const authOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID || "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
    }),
    CredentialsProvider({
      name: "Email and Password",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const email = normalizeEmail(credentials?.email);
        const password = String(credentials?.password || "");

        if (!email || !password) {
          throw new Error("Please enter both email and password.");
        }

        await connectDB();

        const user = await User.findOne({ email });
        if (!user) {
          throw new Error("Invalid email or password.");
        }

        if (!user.passwordHash) {
          throw new Error(
            "This account was created with Google. Please sign in using Continue with Google."
          );
        }

        const isValid = await bcrypt.compare(password, user.passwordHash);
        if (!isValid) {
          throw new Error("Invalid email or password.");
        }

        if (isAdminEmail(user.email) && user.role !== "admin") {
          user.role = "admin";
          await user.save();
        }

        return {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          role: user.role,
        };
      },
    }),
  ],
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  pages: {
    signIn: "/login",
  },
  callbacks: {
    async signIn({ user, account, profile }) {
      if (account?.provider === "google") {
        const email = normalizeEmail(user?.email || profile?.email);
        if (!email) {
          return false;
        }

        await connectDB();

        let dbUser = await User.findOne({ email });
        const expectedRole = isAdminEmail(email) ? "admin" : "user";

        if (!dbUser) {
          const displayName =
            String(user?.name || profile?.name || "").trim() ||
            email.split("@")[0];

          dbUser = await User.create({
            name: displayName,
            email,
            role: expectedRole,
            provider: "google",
          });
        } else if (expectedRole === "admin" && dbUser.role !== "admin") {
          dbUser.role = "admin";
          await dbUser.save();
        }

        // Attach MongoDB user ID and role for the jwt callback
        user.id = dbUser._id.toString();
        user.role = dbUser.role;
        user.name = dbUser.name;
        user.email = dbUser.email;
      }

      return true;
    },

    async jwt({ token, user, account }) {
      if (user) {
        if (account?.provider === "google") {
          await connectDB();
          const email = normalizeEmail(user.email || token.email);
          const dbUser = await User.findOne({ email });
          if (dbUser) {
            token.id = dbUser._id.toString();
            token.role = dbUser.role;
            token.name = dbUser.name;
            token.email = dbUser.email;
          }
        } else {
          token.id = user.id;
          token.role = user.role;
        }
      }
      return token;
    },

    async session({ session, token }) {
      if (session?.user) {
        session.user.id = token.id;
        session.user.role = token.role || "user";
      }
      return session;
    },
  },
  secret: process.env.NEXTAUTH_SECRET,
};

export function getAuthSession() {
  return getServerSession(authOptions);
}
