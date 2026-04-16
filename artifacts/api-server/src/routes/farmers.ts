import { Router } from "express";
import {
  db,
  plantingRecordsTable,
  fertilizerRecordsTable,
  pesticideRecordsTable,
  harvestRecordsTable,
  aiQueriesTable,
} from "@workspace/db";
import { and, eq, desc, sql } from "drizzle-orm";
import { z } from "zod";
import { authMiddleware, AuthRequest } from "../middlewares/auth";

const router = Router();
router.use(authMiddleware as any);

// ── Zod schemas ───────────────────────────────────────────────────────────────

const dateString = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format");

const plantingSchema = z.object({
  crop_type: z.string().min(1).max(100).trim(),
  planting_date: dateString,
  field_location: z.string().max(200).trim().optional(),
  notes: z.string().max(1000).trim().optional(),
});

const fertilizerSchema = z.object({
  fertilizer_type: z.string().min(1).max(100).trim(),
  quantity_kg: z.coerce.number().positive("Quantity must be positive").max(99999),
  application_date: dateString,
  crop_applied_to: z.string().max(100).trim().optional(),
  notes: z.string().max(1000).trim().optional(),
});

const pesticideSchema = z.object({
  pesticide_type: z.string().min(1).max(100).trim(),
  application_date: dateString,
  target_pest: z.string().max(100).trim().optional(),
  quantity_used: z.coerce.number().positive().max(99999).optional(),
  notes: z.string().max(1000).trim().optional(),
});

const harvestSchema = z.object({
  crop_type: z.string().min(1).max(100).trim(),
  harvest_date: dateString,
  quantity_kg: z.coerce.number().positive("Quantity must be positive").max(999999),
  quality_rating: z.coerce.number().int().min(1).max(5).optional(),
  notes: z.string().max(1000).trim().optional(),
});

const aiQuerySchema = z.object({
  question: z.string().min(3, "Question too short").max(500, "Question too long").trim(),
});

const idParam = z.coerce.number().int().positive();

// ── Stats ─────────────────────────────────────────────────────────────────────

router.get("/farmers/stats", async (req: AuthRequest, res) => {
  const fid = req.farmer_id!;
  try {
    const [pCount] = await db
      .select({ count: sql<number>`count(*)` })
      .from(plantingRecordsTable)
      .where(eq(plantingRecordsTable.farmer_id, fid));
    const [fCount] = await db
      .select({ count: sql<number>`count(*)` })
      .from(fertilizerRecordsTable)
      .where(eq(fertilizerRecordsTable.farmer_id, fid));
    const [peCount] = await db
      .select({ count: sql<number>`count(*)` })
      .from(pesticideRecordsTable)
      .where(eq(pesticideRecordsTable.farmer_id, fid));
    const [hCount] = await db
      .select({ count: sql<number>`count(*)` })
      .from(harvestRecordsTable)
      .where(eq(harvestRecordsTable.farmer_id, fid));

    res.json({
      plantings: Number(pCount.count),
      fertilizers: Number(fCount.count),
      pesticides: Number(peCount.count),
      harvests: Number(hCount.count),
    });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to load stats" });
  }
});

// ── Recent activity ───────────────────────────────────────────────────────────

router.get("/farmers/recent", async (req: AuthRequest, res) => {
  const fid = req.farmer_id!;
  try {
    const [plantings, fertilizers, pesticides, harvests] = await Promise.all([
      db
        .select()
        .from(plantingRecordsTable)
        .where(eq(plantingRecordsTable.farmer_id, fid))
        .orderBy(desc(plantingRecordsTable.created_at))
        .limit(3),
      db
        .select()
        .from(fertilizerRecordsTable)
        .where(eq(fertilizerRecordsTable.farmer_id, fid))
        .orderBy(desc(fertilizerRecordsTable.created_at))
        .limit(3),
      db
        .select()
        .from(pesticideRecordsTable)
        .where(eq(pesticideRecordsTable.farmer_id, fid))
        .orderBy(desc(pesticideRecordsTable.created_at))
        .limit(3),
      db
        .select()
        .from(harvestRecordsTable)
        .where(eq(harvestRecordsTable.farmer_id, fid))
        .orderBy(desc(harvestRecordsTable.created_at))
        .limit(3),
    ]);

    const recent = [
      ...plantings.map((r) => ({
        type: "planting",
        title: r.crop_type,
        subtitle: r.field_location || "No location",
        date: new Date(r.created_at).toLocaleDateString(),
      })),
      ...fertilizers.map((r) => ({
        type: "fertilizer",
        title: r.fertilizer_type,
        subtitle: `${r.quantity_kg} kg`,
        date: new Date(r.created_at).toLocaleDateString(),
      })),
      ...pesticides.map((r) => ({
        type: "pesticide",
        title: r.pesticide_type,
        subtitle: r.target_pest || "General application",
        date: new Date(r.created_at).toLocaleDateString(),
      })),
      ...harvests.map((r) => ({
        type: "harvest",
        title: r.crop_type,
        subtitle: `${r.quantity_kg} kg`,
        date: new Date(r.created_at).toLocaleDateString(),
      })),
    ]
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 8);

    res.json(recent);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to load recent activity" });
  }
});

// ── Reports ───────────────────────────────────────────────────────────────────

router.get("/farmers/reports", async (req: AuthRequest, res) => {
  const fid = req.farmer_id!;
  try {
    const [plantings, fertilizers, pesticides, harvests] = await Promise.all([
      db
        .select()
        .from(plantingRecordsTable)
        .where(eq(plantingRecordsTable.farmer_id, fid))
        .orderBy(desc(plantingRecordsTable.planting_date)),
      db
        .select()
        .from(fertilizerRecordsTable)
        .where(eq(fertilizerRecordsTable.farmer_id, fid))
        .orderBy(desc(fertilizerRecordsTable.application_date)),
      db
        .select()
        .from(pesticideRecordsTable)
        .where(eq(pesticideRecordsTable.farmer_id, fid))
        .orderBy(desc(pesticideRecordsTable.application_date)),
      db
        .select()
        .from(harvestRecordsTable)
        .where(eq(harvestRecordsTable.farmer_id, fid))
        .orderBy(desc(harvestRecordsTable.harvest_date)),
    ]);

    const monthMap: Record<
      string,
      { plantings: number; fertilizers: number; pesticides: number; harvests: number; total_harvest_kg: number }
    > = {};

    const getMonth = (dateStr: string) => {
      const d = new Date(dateStr);
      return `${d.toLocaleString("default", { month: "long" })} ${d.getFullYear()}`;
    };

    for (const r of plantings) {
      const m = getMonth(r.planting_date);
      if (!monthMap[m]) monthMap[m] = { plantings: 0, fertilizers: 0, pesticides: 0, harvests: 0, total_harvest_kg: 0 };
      monthMap[m].plantings++;
    }
    for (const r of fertilizers) {
      const m = getMonth(r.application_date);
      if (!monthMap[m]) monthMap[m] = { plantings: 0, fertilizers: 0, pesticides: 0, harvests: 0, total_harvest_kg: 0 };
      monthMap[m].fertilizers++;
    }
    for (const r of pesticides) {
      const m = getMonth(r.application_date);
      if (!monthMap[m]) monthMap[m] = { plantings: 0, fertilizers: 0, pesticides: 0, harvests: 0, total_harvest_kg: 0 };
      monthMap[m].pesticides++;
    }
    for (const r of harvests) {
      const m = getMonth(r.harvest_date);
      if (!monthMap[m]) monthMap[m] = { plantings: 0, fertilizers: 0, pesticides: 0, harvests: 0, total_harvest_kg: 0 };
      monthMap[m].harvests++;
      monthMap[m].total_harvest_kg += parseFloat(r.quantity_kg as unknown as string) || 0;
    }

    const report = Object.entries(monthMap).map(([month, data]) => ({ month, ...data }));
    res.json(report);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to generate report" });
  }
});

// ── Planting CRUD ─────────────────────────────────────────────────────────────

router.get("/farmers/planting", async (req: AuthRequest, res) => {
  try {
    const records = await db
      .select()
      .from(plantingRecordsTable)
      .where(eq(plantingRecordsTable.farmer_id, req.farmer_id!))
      .orderBy(desc(plantingRecordsTable.created_at));
    res.json(records);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed" });
  }
});

router.post("/farmers/planting", async (req: AuthRequest, res) => {
  const parsed = plantingSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.errors[0].message });
    return;
  }
  try {
    const [record] = await db
      .insert(plantingRecordsTable)
      .values({ farmer_id: req.farmer_id!, ...parsed.data })
      .returning();
    res.status(201).json(record);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to save" });
  }
});

router.delete("/farmers/planting/:id", async (req: AuthRequest, res) => {
  const idResult = idParam.safeParse(req.params.id);
  if (!idResult.success) { res.status(400).json({ error: "Invalid ID" }); return; }
  try {
    const result = await db
      .delete(plantingRecordsTable)
      .where(and(eq(plantingRecordsTable.record_id, idResult.data), eq(plantingRecordsTable.farmer_id, req.farmer_id!)));
    res.json({ success: true });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed" });
  }
});

// ── Fertilizer CRUD ───────────────────────────────────────────────────────────

router.get("/farmers/fertilizer", async (req: AuthRequest, res) => {
  try {
    const records = await db
      .select()
      .from(fertilizerRecordsTable)
      .where(eq(fertilizerRecordsTable.farmer_id, req.farmer_id!))
      .orderBy(desc(fertilizerRecordsTable.created_at));
    res.json(records);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed" });
  }
});

router.post("/farmers/fertilizer", async (req: AuthRequest, res) => {
  const parsed = fertilizerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.errors[0].message });
    return;
  }
  try {
    const [record] = await db
      .insert(fertilizerRecordsTable)
      .values({ farmer_id: req.farmer_id!, ...parsed.data, quantity_kg: parsed.data.quantity_kg.toString() })
      .returning();
    res.status(201).json(record);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to save" });
  }
});

router.delete("/farmers/fertilizer/:id", async (req: AuthRequest, res) => {
  const idResult = idParam.safeParse(req.params.id);
  if (!idResult.success) { res.status(400).json({ error: "Invalid ID" }); return; }
  try {
    await db
      .delete(fertilizerRecordsTable)
      .where(and(eq(fertilizerRecordsTable.record_id, idResult.data), eq(fertilizerRecordsTable.farmer_id, req.farmer_id!)));
    res.json({ success: true });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed" });
  }
});

// ── Pesticide CRUD ────────────────────────────────────────────────────────────

router.get("/farmers/pesticide", async (req: AuthRequest, res) => {
  try {
    const records = await db
      .select()
      .from(pesticideRecordsTable)
      .where(eq(pesticideRecordsTable.farmer_id, req.farmer_id!))
      .orderBy(desc(pesticideRecordsTable.created_at));
    res.json(records);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed" });
  }
});

router.post("/farmers/pesticide", async (req: AuthRequest, res) => {
  const parsed = pesticideSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.errors[0].message });
    return;
  }
  try {
    const [record] = await db
      .insert(pesticideRecordsTable)
      .values({
        farmer_id: req.farmer_id!,
        ...parsed.data,
        quantity_used: parsed.data.quantity_used != null ? parsed.data.quantity_used.toString() : null,
      })
      .returning();
    res.status(201).json(record);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to save" });
  }
});

router.delete("/farmers/pesticide/:id", async (req: AuthRequest, res) => {
  const idResult = idParam.safeParse(req.params.id);
  if (!idResult.success) { res.status(400).json({ error: "Invalid ID" }); return; }
  try {
    await db
      .delete(pesticideRecordsTable)
      .where(and(eq(pesticideRecordsTable.record_id, idResult.data), eq(pesticideRecordsTable.farmer_id, req.farmer_id!)));
    res.json({ success: true });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed" });
  }
});

// ── Harvest CRUD ──────────────────────────────────────────────────────────────

router.get("/farmers/harvest", async (req: AuthRequest, res) => {
  try {
    const records = await db
      .select()
      .from(harvestRecordsTable)
      .where(eq(harvestRecordsTable.farmer_id, req.farmer_id!))
      .orderBy(desc(harvestRecordsTable.created_at));
    res.json(records);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed" });
  }
});

router.post("/farmers/harvest", async (req: AuthRequest, res) => {
  const parsed = harvestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.errors[0].message });
    return;
  }
  try {
    const [record] = await db
      .insert(harvestRecordsTable)
      .values({ farmer_id: req.farmer_id!, ...parsed.data, quantity_kg: parsed.data.quantity_kg.toString() })
      .returning();
    res.status(201).json(record);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to save" });
  }
});

router.delete("/farmers/harvest/:id", async (req: AuthRequest, res) => {
  const idResult = idParam.safeParse(req.params.id);
  if (!idResult.success) { res.status(400).json({ error: "Invalid ID" }); return; }
  try {
    await db
      .delete(harvestRecordsTable)
      .where(and(eq(harvestRecordsTable.record_id, idResult.data), eq(harvestRecordsTable.farmer_id, req.farmer_id!)));
    res.json({ success: true });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed" });
  }
});

// ── AI Query ──────────────────────────────────────────────────────────────────

router.post("/farmers/ai-query", async (req: AuthRequest, res) => {
  const parsed = aiQuerySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.errors[0].message });
    return;
  }

  const { question } = parsed.data;

  try {
    const farmingKnowledge: Record<string, string> = {
      fertilizer:
        "For most crops, a balanced NPK fertilizer (e.g., 3:2:1 ratio) works well. Apply nitrogen-rich fertilizers early in the growth stage and phosphorus/potassium during flowering and fruiting. Always test your soil first for best results.",
      maize:
        "Maize grows best in warm soil (above 10°C) with full sun. Plant seeds 5cm deep, 25-35cm apart. Fertilize with nitrogen at planting and again at knee height. Water consistently during silking and ear development.",
      aphids:
        "To control aphids organically: introduce natural predators like ladybugs, use neem oil spray, or apply a soap water solution. Remove heavily infested leaves. Maintain healthy soil to build plant resistance.",
      tomato:
        "Tomatoes thrive in well-drained, fertile soil with pH 6.0-6.8. Plant after last frost. Water deeply but infrequently. Stake or cage for support. Watch for blight and treat with copper-based fungicide.",
      "crop rotation":
        "A good 4-year rotation: 1) Legumes (beans/peas) to fix nitrogen, 2) Brassicas (cabbage/kale), 3) Root vegetables (carrots/potatoes), 4) Fruits/cereals (tomatoes/maize). This breaks pest cycles and restores soil nutrients.",
      planting:
        "Best planting times depend on your climate zone. In temperate regions, plant cool-season crops (leafy greens, peas) in early spring, warm-season crops (tomatoes, peppers, maize) after last frost. Check your local frost dates.",
    };

    let response = "";
    const q = question.toLowerCase();
    let found = false;

    for (const [key, answer] of Object.entries(farmingKnowledge)) {
      if (q.includes(key)) {
        response = answer;
        found = true;
        break;
      }
    }

    if (!found) {
      response = `Regarding "${question}": For best farming practices, I recommend consulting local agricultural extension services for region-specific advice. Generally, successful farming relies on soil testing, proper irrigation, integrated pest management, and timely harvesting. Would you like specific advice on any farming topic?`;
    }

    await db.insert(aiQueriesTable).values({
      farmer_id: req.farmer_id!,
      question_text: question,
      response_text: response,
    });
    res.json({ response });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to process query" });
  }
});

export default router;
