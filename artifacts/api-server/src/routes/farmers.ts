import { Router } from "express";
import { db, plantingRecordsTable, fertilizerRecordsTable, pesticideRecordsTable, harvestRecordsTable, aiQueriesTable } from "@workspace/db";
import { eq, desc, sql } from "drizzle-orm";
import { authMiddleware, AuthRequest } from "../middlewares/auth";

const router = Router();
router.use(authMiddleware as any);

// Stats
router.get("/farmers/stats", async (req: AuthRequest, res) => {
  const fid = req.farmer_id!;
  try {
    const [pCount] = await db.select({ count: sql<number>`count(*)` }).from(plantingRecordsTable).where(eq(plantingRecordsTable.farmer_id, fid));
    const [fCount] = await db.select({ count: sql<number>`count(*)` }).from(fertilizerRecordsTable).where(eq(fertilizerRecordsTable.farmer_id, fid));
    const [peCount] = await db.select({ count: sql<number>`count(*)` }).from(pesticideRecordsTable).where(eq(pesticideRecordsTable.farmer_id, fid));
    const [hCount] = await db.select({ count: sql<number>`count(*)` }).from(harvestRecordsTable).where(eq(harvestRecordsTable.farmer_id, fid));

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

// Recent activity
router.get("/farmers/recent", async (req: AuthRequest, res) => {
  const fid = req.farmer_id!;
  try {
    const [plantings, fertilizers, pesticides, harvests] = await Promise.all([
      db.select().from(plantingRecordsTable).where(eq(plantingRecordsTable.farmer_id, fid)).orderBy(desc(plantingRecordsTable.created_at)).limit(3),
      db.select().from(fertilizerRecordsTable).where(eq(fertilizerRecordsTable.farmer_id, fid)).orderBy(desc(fertilizerRecordsTable.created_at)).limit(3),
      db.select().from(pesticideRecordsTable).where(eq(pesticideRecordsTable.farmer_id, fid)).orderBy(desc(pesticideRecordsTable.created_at)).limit(3),
      db.select().from(harvestRecordsTable).where(eq(harvestRecordsTable.farmer_id, fid)).orderBy(desc(harvestRecordsTable.created_at)).limit(3),
    ]);

    const recent = [
      ...plantings.map(r => ({ type: "planting", title: r.crop_type, subtitle: r.field_location || "No location", date: new Date(r.created_at).toLocaleDateString() })),
      ...fertilizers.map(r => ({ type: "fertilizer", title: r.fertilizer_type, subtitle: `${r.quantity_kg} kg`, date: new Date(r.created_at).toLocaleDateString() })),
      ...pesticides.map(r => ({ type: "pesticide", title: r.pesticide_type, subtitle: r.target_pest || "General application", date: new Date(r.created_at).toLocaleDateString() })),
      ...harvests.map(r => ({ type: "harvest", title: r.crop_type, subtitle: `${r.quantity_kg} kg`, date: new Date(r.created_at).toLocaleDateString() })),
    ]
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 8);

    res.json(recent);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to load recent activity" });
  }
});

// Reports
router.get("/farmers/reports", async (req: AuthRequest, res) => {
  const fid = req.farmer_id!;
  try {
    const [plantings, fertilizers, pesticides, harvests] = await Promise.all([
      db.select().from(plantingRecordsTable).where(eq(plantingRecordsTable.farmer_id, fid)).orderBy(desc(plantingRecordsTable.planting_date)),
      db.select().from(fertilizerRecordsTable).where(eq(fertilizerRecordsTable.farmer_id, fid)).orderBy(desc(fertilizerRecordsTable.application_date)),
      db.select().from(pesticideRecordsTable).where(eq(pesticideRecordsTable.farmer_id, fid)).orderBy(desc(pesticideRecordsTable.application_date)),
      db.select().from(harvestRecordsTable).where(eq(harvestRecordsTable.farmer_id, fid)).orderBy(desc(harvestRecordsTable.harvest_date)),
    ]);

    const monthMap: Record<string, { plantings: number; fertilizers: number; pesticides: number; harvests: number; total_harvest_kg: number }> = {};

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

// Planting CRUD
router.get("/farmers/planting", async (req: AuthRequest, res) => {
  try {
    const records = await db.select().from(plantingRecordsTable).where(eq(plantingRecordsTable.farmer_id, req.farmer_id!)).orderBy(desc(plantingRecordsTable.created_at));
    res.json(records);
  } catch (err) { req.log.error(err); res.status(500).json({ error: "Failed" }); }
});

router.post("/farmers/planting", async (req: AuthRequest, res) => {
  const { crop_type, planting_date, field_location, notes } = req.body;
  if (!crop_type || !planting_date) { res.status(400).json({ error: "crop_type and planting_date required" }); return; }
  try {
    const [record] = await db.insert(plantingRecordsTable).values({ farmer_id: req.farmer_id!, crop_type, planting_date, field_location: field_location || null, notes: notes || null }).returning();
    res.status(201).json(record);
  } catch (err) { req.log.error(err); res.status(500).json({ error: "Failed to save" }); }
});

router.delete("/farmers/planting/:id", async (req: AuthRequest, res) => {
  try {
    await db.delete(plantingRecordsTable).where(eq(plantingRecordsTable.record_id, parseInt(req.params.id)));
    res.json({ success: true });
  } catch (err) { req.log.error(err); res.status(500).json({ error: "Failed" }); }
});

// Fertilizer CRUD
router.get("/farmers/fertilizer", async (req: AuthRequest, res) => {
  try {
    const records = await db.select().from(fertilizerRecordsTable).where(eq(fertilizerRecordsTable.farmer_id, req.farmer_id!)).orderBy(desc(fertilizerRecordsTable.created_at));
    res.json(records);
  } catch (err) { req.log.error(err); res.status(500).json({ error: "Failed" }); }
});

router.post("/farmers/fertilizer", async (req: AuthRequest, res) => {
  const { fertilizer_type, quantity_kg, application_date, crop_applied_to, notes } = req.body;
  if (!fertilizer_type || !quantity_kg || !application_date) { res.status(400).json({ error: "Required fields missing" }); return; }
  try {
    const [record] = await db.insert(fertilizerRecordsTable).values({ farmer_id: req.farmer_id!, fertilizer_type, quantity_kg: quantity_kg.toString(), application_date, crop_applied_to: crop_applied_to || null, notes: notes || null }).returning();
    res.status(201).json(record);
  } catch (err) { req.log.error(err); res.status(500).json({ error: "Failed to save" }); }
});

router.delete("/farmers/fertilizer/:id", async (req: AuthRequest, res) => {
  try {
    await db.delete(fertilizerRecordsTable).where(eq(fertilizerRecordsTable.record_id, parseInt(req.params.id)));
    res.json({ success: true });
  } catch (err) { req.log.error(err); res.status(500).json({ error: "Failed" }); }
});

// Pesticide CRUD
router.get("/farmers/pesticide", async (req: AuthRequest, res) => {
  try {
    const records = await db.select().from(pesticideRecordsTable).where(eq(pesticideRecordsTable.farmer_id, req.farmer_id!)).orderBy(desc(pesticideRecordsTable.created_at));
    res.json(records);
  } catch (err) { req.log.error(err); res.status(500).json({ error: "Failed" }); }
});

router.post("/farmers/pesticide", async (req: AuthRequest, res) => {
  const { pesticide_type, application_date, target_pest, quantity_used, notes } = req.body;
  if (!pesticide_type || !application_date) { res.status(400).json({ error: "Required fields missing" }); return; }
  try {
    const [record] = await db.insert(pesticideRecordsTable).values({ farmer_id: req.farmer_id!, pesticide_type, application_date, target_pest: target_pest || null, quantity_used: quantity_used ? quantity_used.toString() : null, notes: notes || null }).returning();
    res.status(201).json(record);
  } catch (err) { req.log.error(err); res.status(500).json({ error: "Failed to save" }); }
});

router.delete("/farmers/pesticide/:id", async (req: AuthRequest, res) => {
  try {
    await db.delete(pesticideRecordsTable).where(eq(pesticideRecordsTable.record_id, parseInt(req.params.id)));
    res.json({ success: true });
  } catch (err) { req.log.error(err); res.status(500).json({ error: "Failed" }); }
});

// Harvest CRUD
router.get("/farmers/harvest", async (req: AuthRequest, res) => {
  try {
    const records = await db.select().from(harvestRecordsTable).where(eq(harvestRecordsTable.farmer_id, req.farmer_id!)).orderBy(desc(harvestRecordsTable.created_at));
    res.json(records);
  } catch (err) { req.log.error(err); res.status(500).json({ error: "Failed" }); }
});

router.post("/farmers/harvest", async (req: AuthRequest, res) => {
  const { crop_type, harvest_date, quantity_kg, quality_rating, notes } = req.body;
  if (!crop_type || !harvest_date || !quantity_kg) { res.status(400).json({ error: "Required fields missing" }); return; }
  try {
    const [record] = await db.insert(harvestRecordsTable).values({ farmer_id: req.farmer_id!, crop_type, harvest_date, quantity_kg: quantity_kg.toString(), quality_rating: quality_rating ? parseInt(quality_rating) : null, notes: notes || null }).returning();
    res.status(201).json(record);
  } catch (err) { req.log.error(err); res.status(500).json({ error: "Failed to save" }); }
});

router.delete("/farmers/harvest/:id", async (req: AuthRequest, res) => {
  try {
    await db.delete(harvestRecordsTable).where(eq(harvestRecordsTable.record_id, parseInt(req.params.id)));
    res.json({ success: true });
  } catch (err) { req.log.error(err); res.status(500).json({ error: "Failed" }); }
});

// AI Query
router.post("/farmers/ai-query", async (req: AuthRequest, res) => {
  const { question } = req.body;
  if (!question) { res.status(400).json({ error: "Question is required" }); return; }

  try {
    const farmingKnowledge: Record<string, string> = {
      "fertilizer": "For most crops, a balanced NPK fertilizer (e.g., 3:2:1 ratio) works well. Apply nitrogen-rich fertilizers early in the growth stage and phosphorus/potassium during flowering and fruiting. Always test your soil first for best results.",
      "maize": "Maize grows best in warm soil (above 10°C) with full sun. Plant seeds 5cm deep, 25-35cm apart. Fertilize with nitrogen at planting and again at knee height. Water consistently during silking and ear development.",
      "aphids": "To control aphids organically: introduce natural predators like ladybugs, use neem oil spray, or apply a soap water solution. Remove heavily infested leaves. Maintain healthy soil to build plant resistance.",
      "tomato": "Tomatoes thrive in well-drained, fertile soil with pH 6.0-6.8. Plant after last frost. Water deeply but infrequently. Stake or cage for support. Watch for blight and treat with copper-based fungicide.",
      "crop rotation": "A good 4-year rotation: 1) Legumes (beans/peas) to fix nitrogen, 2) Brassicas (cabbage/kale), 3) Root vegetables (carrots/potatoes), 4) Fruits/cereals (tomatoes/maize). This breaks pest cycles and restores soil nutrients.",
      "planting": "Best planting times depend on your climate zone. In temperate regions, plant cool-season crops (leafy greens, peas) in early spring, warm-season crops (tomatoes, peppers, maize) after last frost. Check your local frost dates.",
    };

    let response = "As your AgriRecords AI assistant, here is what I know: ";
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

    await db.insert(aiQueriesTable).values({ farmer_id: req.farmer_id!, question_text: question, response_text: response });
    res.json({ response });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to process query" });
  }
});

export default router;
