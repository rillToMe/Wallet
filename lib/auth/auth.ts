import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { prismaAdapter } from "better-auth/adapters/prisma";
import bcrypt from "bcryptjs";
import { prisma } from "../db/prisma";
import { seedDefaultCategories } from "../services/categories";
import { LANGUAGE_COOKIE, resolveLanguage } from "../i18n";

export const auth = betterAuth({
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  secret: process.env.AUTH_SECRET,
  baseURL: process.env.BETTER_AUTH_URL ?? "http://localhost:3000",
  trustedOrigins: [
    "https://dompetin.kyuzenstudio.com",
  ],
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    password: {
      hash: (password) => bcrypt.hash(password, 12),
      verify: ({ password, hash }) => bcrypt.compare(password, hash),
    },
  },
  session: {
    modelName: "AuthSession",
    expiresIn: 60 * 60 * 24 * 30,
    updateAge: 60 * 60 * 24,
  },
  user: {
    modelName: "User",
    additionalFields: {
      language: { type: "string", required: false, defaultValue: "id", input: false },
    },
  },
  account: {
    modelName: "AuthAccount",
  },
  verification: {
    modelName: "Verification",
  },
  databaseHooks: {
    session: {
      create: {
        after: async (session, context) => {
          const user = await prisma.user.findUniqueOrThrow({ where: { id: session.userId }, select: { language: true } });
          await context?.setCookie(LANGUAGE_COOKIE, resolveLanguage(user.language), {
            path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax", httpOnly: true,
            secure: process.env.NODE_ENV === "production",
          });
        },
      },
    },
    user: {
      create: {
        before: async (user, context) => ({ data: { ...user, image: null, language: resolveLanguage(context?.getCookie(LANGUAGE_COOKIE)) } }),
        after: async (user) => {
          await seedDefaultCategories(user.id);
        },
      },
      update: {
        before: async (user) => {
          if (user.image !== undefined) throw new APIError("BAD_REQUEST", { message: "Use the profile photo form to update your photo." });
          return { data: user };
        },
      },
    },
  },
});
