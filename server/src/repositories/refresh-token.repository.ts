import { eq } from "drizzle-orm";
import { db } from "../db";
import { refreshTokens } from "../db/schema";

export async function createRefreshToken(userId: string, expiresAt: Date): Promise<string> {
  const [row] = await db.insert(refreshTokens).values({ userId, expiresAt }).returning({ id: refreshTokens.id });
  return row.id;
}

export async function deleteRefreshToken(id: string): Promise<boolean> {
  const deleted = await db.delete(refreshTokens).where(eq(refreshTokens.id, id)).returning({ id: refreshTokens.id });
  return deleted.length > 0;
}
