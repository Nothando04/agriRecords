import { Router } from "express";
import { db, usersTable, plantingRecordsTable, fertilizerRecordsTable, pesticideRecordsTable, harvestRecordsTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { authMiddleware, AuthRequest } from "../middlewares/auth";

const router = Router();

function adminOnly(req: AuthRequest, res: any, next: any) {
  if (req.role !== "admin") {
    res.status(403).json({ error: "Admin access required" });
    return;
  }
  next();
}

router.use(authMiddleware as any);
router.use(adminOnly);

router.get("/admin/farmers", async (req: AuthRequest, res) => {
  try {
    const farmers = await db
      .select({
        farmer_id: usersTable.farmer_id,
        username: usersTable.username,
        full_name: usersTable.full_name,
        email: usersTable.email,
        phone: usersTable.phone,
        role: usersTable.role,
        is_active: usersTable.is_active,
        last_login: usersTable.last_login,
        created_at: usersTable.created_at,
      })
      .from(usersTable)
      .orderBy(usersTable.created_at);

    const farmersWithCounts = await Promise.all(
      farmers.map(async (farmer) => {
        const [p] = await db.select({ count: sql<number>`count(*)` }).from(plantingRecordsTable).where(eq(plantingRecordsTable.farmer_id, farmer.farmer_id));
        const [f] = await db.select({ count: sql<number>`count(*)` }).from(fertilizerRecordsTable).where(eq(fertilizerRecordsTable.farmer_id, farmer.farmer_id));
        const [pe] = await db.select({ count: sql<number>`count(*)` }).from(pesticideRecordsTable).where(eq(pesticideRecordsTable.farmer_id, farmer.farmer_id));
        const [h] = await db.select({ count: sql<number>`count(*)` }).from(harvestRecordsTable).where(eq(harvestRecordsTable.farmer_id, farmer.farmer_id));

        return {
          ...farmer,
          total_records:
            Number(p.count) + Number(f.count) + Number(pe.count) + Number(h.count),
        };
      })
    );

    res.json(farmersWithCounts);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to load farmers" });
  }
});

router.patch("/admin/farmers/:id/toggle", async (req: AuthRequest, res) => {
  const farmerId = parseInt(req.params.id);
  try {
    const [farmer] = await db
      .select({ is_active: usersTable.is_active })
      .from(usersTable)
      .where(eq(usersTable.farmer_id, farmerId))
      .limit(1);

    if (!farmer) {
      res.status(404).json({ error: "Farmer not found" });
      return;
    }

    const newStatus = farmer.is_active ? 0 : 1;
    await db
      .update(usersTable)
      .set({ is_active: newStatus })
      .where(eq(usersTable.farmer_id, farmerId));

    res.json({ success: true, is_active: newStatus });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to update farmer" });
  }
});

export default router;
