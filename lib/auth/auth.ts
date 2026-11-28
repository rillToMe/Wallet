import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { prismaAdapter } from "better-auth/adapters/prisma";
import bcrypt from "bcryptjs";
import { prisma } from "../db/prisma";
import { seedDefaultCategories } from "../services/categories";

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
  },
  account: {
    modelName: "AuthAccount",
  },
  verification: {
    modelName: "Verification",
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => ({ data: { ...user, image: null } }),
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
