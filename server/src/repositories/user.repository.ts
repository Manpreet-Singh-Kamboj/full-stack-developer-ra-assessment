import { eq } from "drizzle-orm";
import type { NewUser, User } from "../../types";
import { db } from "../db";
import { users } from "../db/schema";

export async function findUserByEmail(email: string): Promise<User | undefined> {
  const [user] = await db.select().from(users).where(eq(users.email, email));
  return user;
}

export async function createUser(data: NewUser): Promise<User> {
  const [user] = await db.insert(users).values(data).returning();
  return user;
}
