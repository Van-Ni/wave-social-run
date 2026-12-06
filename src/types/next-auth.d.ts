import type { DefaultSession } from "next-auth";
import type { JWT as DefaultJWT } from "next-auth/jwt";

declare module "next-auth" {
  interface User {
    id: string;
    name: string;
    email: string;
    sessionVersion: number;
  }

  interface Session {
    user: {
      id: string;
      name: string;
      email: string;
      sessionVersion: number;
    } & DefaultSession["user"];
  }
}

declare module "next-auth/jwt" {
  interface JWT extends DefaultJWT {
    adminId?: string;
    sessionVersion?: number;
  }
}

