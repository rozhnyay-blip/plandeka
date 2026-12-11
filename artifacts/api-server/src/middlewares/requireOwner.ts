import type { NextFunction, Request, Response } from "express";
import { clerkClient, getAuth } from "@clerk/express";

/**
 * The cabinet is only for the shop owner. Owner accounts are configured by
 * email in the OWNER_EMAILS env var (comma-separated). Only verified emails
 * on the Clerk account count, so nobody can claim an owner email by typing it.
 */
const CACHE_MS = 5 * 60 * 1000;
const cache = new Map<string, { email: string | null; isOwner: boolean; at: number }>();

function ownerEmails(): Set<string> {
  return new Set(
    (process.env.OWNER_EMAILS ?? "")
      .split(",")
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean),
  );
}

export async function resolveOwner(
  userId: string,
): Promise<{ email: string | null; isOwner: boolean }> {
  const hit = cache.get(userId);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit;

  const user = await clerkClient.users.getUser(userId);
  const verified = user.emailAddresses
    .filter((e) => e.verification?.status === "verified")
    .map((e) => e.emailAddress.toLowerCase());
  const primary =
    user.emailAddresses.find((e) => e.id === user.primaryEmailAddressId)
      ?.emailAddress ?? verified[0] ?? null;
  const owners = ownerEmails();
  const result = {
    email: primary,
    isOwner: verified.some((e) => owners.has(e)),
    at: Date.now(),
  };
  cache.set(userId, result);
  return result;
}

export function getUserId(req: Request): string | null {
  let auth: ReturnType<typeof getAuth>;
  try {
    auth = getAuth(req);
  } catch {
    // clerkMiddleware is not mounted (no Clerk keys configured) → anonymous.
    return null;
  }
  const userId =
    (auth?.sessionClaims?.userId as string | undefined) || auth?.userId;
  return userId ?? null;
}

export async function requireOwner(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const userId = getUserId(req);
  if (!userId) {
    res.status(401).json({ error: "Потрібно увійти." });
    return;
  }
  try {
    const { isOwner } = await resolveOwner(userId);
    if (!isOwner) {
      res.status(403).json({ error: "Доступ лише для власника магазину." });
      return;
    }
    next();
  } catch (err) {
    req.log.error({ err }, "Owner check failed");
    res.status(500).json({ error: "Не вдалося перевірити доступ." });
  }
}
