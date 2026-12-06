import { Router, type IRouter } from "express";
import { getAuth } from "@clerk/express";
import { and, eq, sql } from "drizzle-orm";
import { db, notebooksTable } from "@workspace/db";
import { ExportNotebookResponse, GetNotebookResponse, SaveNotebookBody, SaveNotebookResponse } from "@workspace/api-zod";
import { getClerkProxyHost } from "../middlewares/clerkProxyMiddleware";

const router: IRouter = Router();
const empty = () => ({ version: 1, sources: [], items: [], attempts: [] });

router.use("/notebook", (req, res, next) => {
  res.set("Cache-Control", "no-store, private");
  res.set("Vary", "Cookie");
  const auth = getAuth(req);
  const userId = auth.sessionClaims?.userId || auth.userId;
  if (typeof userId !== "string" || !userId) {
    res.status(401).json({ error: "Sign in to access your notebook." });
    return;
  }
  // Never accept ownership from a URL, query string, or request body.
  res.locals.userId = userId;
  if (!["GET", "HEAD", "OPTIONS"].includes(req.method)) {
    const origin = req.get("origin");
    let sameOrigin = true;
    try { sameOrigin = !origin || new URL(origin).host === getClerkProxyHost(req); }
    catch { sameOrigin = false; }
    if (req.get("sec-fetch-site") === "cross-site" || !sameOrigin) {
      res.status(403).json({ error: "Cross-site writes are not allowed." });
      return;
    }
    if (!req.is("application/json")) {
      res.status(415).json({ error: "Use application/json." });
      return;
    }
  }
  next();
});

async function readNotebook(userId: string) {
  await db.insert(notebooksTable).values({ userId, data: empty() }).onConflictDoNothing();
  const [row] = await db.select().from(notebooksTable).where(eq(notebooksTable.userId, userId));
  return GetNotebookResponse.parse({ revision: row.revision, data: row.data });
}

router.get("/notebook", async (_req, res): Promise<void> => {
  res.json(await readNotebook(res.locals.userId));
});

router.put("/notebook", async (req, res): Promise<void> => {
  const parsed = SaveNotebookBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "The notebook contains invalid data. Nothing was saved." });
    return;
  }
  const { data, revision } = parsed.data;
  const sourceIds = new Set(data.sources.map((s) => s.id));
  const itemIds = new Set(data.items.map((i) => i.id));
  const attemptIds = new Set(data.attempts.map((a) => a.id));
  if (sourceIds.size !== data.sources.length || itemIds.size !== data.items.length ||
    attemptIds.size !== data.attempts.length ||
    data.items.some((i) => i.citations.some((c) => !sourceIds.has(c.sourceId))) ||
    data.attempts.some((a) => !itemIds.has(a.itemId))) {
    res.status(400).json({ error: "Duplicate IDs or broken source/study links. Nothing was saved." });
    return;
  }
  const [row] = await db.update(notebooksTable).set({
    data, revision: sql`${notebooksTable.revision} + 1`, updatedAt: new Date(),
  }).where(and(eq(notebooksTable.userId, res.locals.userId), eq(notebooksTable.revision, revision))).returning();
  if (!row) {
    res.status(409).json({ error: "This notebook changed in another session. Download your unsaved changes before reloading." });
    return;
  }
  res.json(SaveNotebookResponse.parse({ revision: row.revision, data: row.data }));
});

router.get("/notebook/export", async (_req, res): Promise<void> => {
  const snapshot = await readNotebook(res.locals.userId);
  res.set("Content-Disposition", `attachment; filename="margin-study-guide-${new Date().toISOString().slice(0, 10)}.json"`);
  res.json(ExportNotebookResponse.parse(snapshot.data));
});

export default router;
