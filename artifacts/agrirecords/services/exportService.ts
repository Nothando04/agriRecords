import * as FileSystem from "expo-file-system";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { Platform, Alert } from "react-native";

// ── Types ─────────────────────────────────────────────────────────────────────

export interface MonthlyReport {
  month: string;
  plantings: number;
  fertilizers: number;
  pesticides: number;
  harvests: number;
  total_harvest_kg: number;
}

export interface PlantingRecord {
  record_id: number;
  crop_type: string;
  planting_date: string;
  field_location?: string;
  notes?: string;
  created_at: string;
}

export interface FertilizerRecord {
  record_id: number;
  fertilizer_type: string;
  quantity_kg: string;
  application_date: string;
  crop_applied_to?: string;
  notes?: string;
  created_at: string;
}

export interface PesticideRecord {
  record_id: number;
  pesticide_type: string;
  application_date: string;
  target_pest?: string;
  quantity_used?: string;
  notes?: string;
  created_at: string;
}

export interface HarvestRecord {
  record_id: number;
  crop_type: string;
  harvest_date: string;
  quantity_kg: string;
  quality_rating?: number;
  notes?: string;
  created_at: string;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function escapeCSV(val: unknown): string {
  if (val === null || val === undefined) return "";
  const str = String(val);
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function rowToCSV(values: unknown[]): string {
  return values.map(escapeCSV).join(",");
}

async function shareFile(uri: string, mimeType: string, filename: string) {
  if (Platform.OS === "web") {
    const a = document.createElement("a");
    a.href = uri;
    a.download = filename;
    a.click();
    return;
  }
  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await Sharing.shareAsync(uri, { mimeType, dialogTitle: `Share ${filename}`, UTI: mimeType });
  } else {
    Alert.alert("Saved", `File saved to: ${uri}`);
  }
}

// ── CSV exports ───────────────────────────────────────────────────────────────

export async function exportReportCSV(report: MonthlyReport[], farmerName: string): Promise<void> {
  const headers = rowToCSV(["Month", "Plantings", "Fertilizers", "Pesticides", "Harvests", "Total Harvest (kg)"]);
  const rows = report.map((r) =>
    rowToCSV([r.month, r.plantings, r.fertilizers, r.pesticides, r.harvests, r.total_harvest_kg.toFixed(2)])
  );
  const csv = ["AgriRecords Monthly Report", `Farmer: ${farmerName}`, `Exported: ${new Date().toLocaleString()}`, "", headers, ...rows].join("\n");
  await saveAndShare(csv, "text/csv", `agrirecords_monthly_${datestamp()}.csv`);
}

export async function exportPlantingCSV(records: PlantingRecord[], farmerName: string): Promise<void> {
  const headers = rowToCSV(["ID", "Crop Type", "Planting Date", "Field Location", "Notes", "Created"]);
  const rows = records.map((r) =>
    rowToCSV([r.record_id, r.crop_type, r.planting_date, r.field_location || "", r.notes || "", r.created_at])
  );
  const csv = ["AgriRecords — Planting Records", `Farmer: ${farmerName}`, `Exported: ${new Date().toLocaleString()}`, "", headers, ...rows].join("\n");
  await saveAndShare(csv, "text/csv", `agrirecords_planting_${datestamp()}.csv`);
}

export async function exportFertilizerCSV(records: FertilizerRecord[], farmerName: string): Promise<void> {
  const headers = rowToCSV(["ID", "Fertilizer Type", "Quantity (kg)", "Application Date", "Crop Applied To", "Notes", "Created"]);
  const rows = records.map((r) =>
    rowToCSV([r.record_id, r.fertilizer_type, r.quantity_kg, r.application_date, r.crop_applied_to || "", r.notes || "", r.created_at])
  );
  const csv = ["AgriRecords — Fertilizer Records", `Farmer: ${farmerName}`, `Exported: ${new Date().toLocaleString()}`, "", headers, ...rows].join("\n");
  await saveAndShare(csv, "text/csv", `agrirecords_fertilizer_${datestamp()}.csv`);
}

export async function exportPesticideCSV(records: PesticideRecord[], farmerName: string): Promise<void> {
  const headers = rowToCSV(["ID", "Pesticide Type", "Application Date", "Target Pest", "Quantity Used", "Notes", "Created"]);
  const rows = records.map((r) =>
    rowToCSV([r.record_id, r.pesticide_type, r.application_date, r.target_pest || "", r.quantity_used || "", r.notes || "", r.created_at])
  );
  const csv = ["AgriRecords — Pesticide Records", `Farmer: ${farmerName}`, `Exported: ${new Date().toLocaleString()}`, "", headers, ...rows].join("\n");
  await saveAndShare(csv, "text/csv", `agrirecords_pesticide_${datestamp()}.csv`);
}

export async function exportHarvestCSV(records: HarvestRecord[], farmerName: string): Promise<void> {
  const headers = rowToCSV(["ID", "Crop Type", "Harvest Date", "Quantity (kg)", "Quality Rating (1-5)", "Notes", "Created"]);
  const rows = records.map((r) =>
    rowToCSV([r.record_id, r.crop_type, r.harvest_date, r.quantity_kg, r.quality_rating ?? "", r.notes || "", r.created_at])
  );
  const csv = ["AgriRecords — Harvest Records", `Farmer: ${farmerName}`, `Exported: ${new Date().toLocaleString()}`, "", headers, ...rows].join("\n");
  await saveAndShare(csv, "text/csv", `agrirecords_harvest_${datestamp()}.csv`);
}

// ── PDF exports ───────────────────────────────────────────────────────────────

export async function exportReportPDF(report: MonthlyReport[], farmerName: string): Promise<void> {
  const totalPlantings = report.reduce((s, r) => s + r.plantings, 0);
  const totalFertilizers = report.reduce((s, r) => s + r.fertilizers, 0);
  const totalPesticides = report.reduce((s, r) => s + r.pesticides, 0);
  const totalHarvests = report.reduce((s, r) => s + r.harvests, 0);
  const totalHarvestKg = report.reduce((s, r) => s + r.total_harvest_kg, 0);

  const rows = report
    .map(
      (r) => `
      <tr>
        <td>${r.month}</td>
        <td>${r.plantings}</td>
        <td>${r.fertilizers}</td>
        <td>${r.pesticides}</td>
        <td>${r.harvests}</td>
        <td>${r.total_harvest_kg.toFixed(2)} kg</td>
      </tr>`
    )
    .join("");

  const html = buildPDFShell(
    `Monthly Farm Report — ${farmerName}`,
    farmerName,
    `
    <div class="summary-grid">
      <div class="summary-card green"><div class="summary-val">${totalPlantings}</div><div class="summary-label">Total Plantings</div></div>
      <div class="summary-card blue"><div class="summary-val">${totalFertilizers}</div><div class="summary-label">Fertilizer Applications</div></div>
      <div class="summary-card orange"><div class="summary-val">${totalPesticides}</div><div class="summary-label">Pesticide Applications</div></div>
      <div class="summary-card dark"><div class="summary-val">${totalHarvests}</div><div class="summary-label">Harvests</div></div>
      <div class="summary-card harvest"><div class="summary-val">${totalHarvestKg.toFixed(1)} kg</div><div class="summary-label">Total Harvest Yield</div></div>
    </div>
    <h3 class="section-heading">Monthly Breakdown</h3>
    <table>
      <thead>
        <tr><th>Month</th><th>Plantings</th><th>Fertilizers</th><th>Pesticides</th><th>Harvests</th><th>Harvest (kg)</th></tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>`
  );

  await printAndShare(html, `agrirecords_report_${datestamp()}.pdf`);
}

export async function exportAllRecordsPDF(
  plantings: PlantingRecord[],
  fertilizers: FertilizerRecord[],
  pesticides: PesticideRecord[],
  harvests: HarvestRecord[],
  farmerName: string
): Promise<void> {
  const plantingRows = plantings
    .map((r) => `<tr><td>${r.crop_type}</td><td>${r.planting_date}</td><td>${r.field_location || "—"}</td><td>${r.notes || "—"}</td></tr>`)
    .join("") || "<tr><td colspan='4' class='empty'>No records</td></tr>";

  const fertilizerRows = fertilizers
    .map((r) => `<tr><td>${r.fertilizer_type}</td><td>${r.quantity_kg} kg</td><td>${r.application_date}</td><td>${r.crop_applied_to || "—"}</td></tr>`)
    .join("") || "<tr><td colspan='4' class='empty'>No records</td></tr>";

  const pesticideRows = pesticides
    .map((r) => `<tr><td>${r.pesticide_type}</td><td>${r.application_date}</td><td>${r.target_pest || "—"}</td><td>${r.quantity_used || "—"}</td></tr>`)
    .join("") || "<tr><td colspan='4' class='empty'>No records</td></tr>";

  const harvestRows = harvests
    .map((r) => `<tr><td>${r.crop_type}</td><td>${r.harvest_date}</td><td>${r.quantity_kg} kg</td><td>${r.quality_rating ? "⭐".repeat(r.quality_rating) : "—"}</td></tr>`)
    .join("") || "<tr><td colspan='4' class='empty'>No records</td></tr>";

  const html = buildPDFShell(
    `Complete Farm Records — ${farmerName}`,
    farmerName,
    `
    <div class="summary-grid">
      <div class="summary-card green"><div class="summary-val">${plantings.length}</div><div class="summary-label">Planting Records</div></div>
      <div class="summary-card blue"><div class="summary-val">${fertilizers.length}</div><div class="summary-label">Fertilizer Records</div></div>
      <div class="summary-card orange"><div class="summary-val">${pesticides.length}</div><div class="summary-label">Pesticide Records</div></div>
      <div class="summary-card dark"><div class="summary-val">${harvests.length}</div><div class="summary-label">Harvest Records</div></div>
    </div>

    <h3 class="section-heading">🌱 Planting Records</h3>
    <table><thead><tr><th>Crop Type</th><th>Planting Date</th><th>Field Location</th><th>Notes</th></tr></thead><tbody>${plantingRows}</tbody></table>

    <h3 class="section-heading">💧 Fertilizer Records</h3>
    <table><thead><tr><th>Fertilizer</th><th>Quantity</th><th>Date</th><th>Crop Applied To</th></tr></thead><tbody>${fertilizerRows}</tbody></table>

    <h3 class="section-heading">🛡️ Pesticide Records</h3>
    <table><thead><tr><th>Pesticide</th><th>Date</th><th>Target Pest</th><th>Quantity</th></tr></thead><tbody>${pesticideRows}</tbody></table>

    <h3 class="section-heading">📦 Harvest Records</h3>
    <table><thead><tr><th>Crop Type</th><th>Harvest Date</th><th>Quantity</th><th>Quality</th></tr></thead><tbody>${harvestRows}</tbody></table>
    `
  );

  await printAndShare(html, `agrirecords_all_records_${datestamp()}.pdf`);
}

// ── Internal helpers ──────────────────────────────────────────────────────────

function datestamp(): string {
  return new Date().toISOString().slice(0, 10);
}

async function saveAndShare(content: string, mimeType: string, filename: string): Promise<void> {
  if (Platform.OS === "web") {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    return;
  }
  const uri = FileSystem.documentDirectory + filename;
  await FileSystem.writeAsStringAsync(uri, content, { encoding: FileSystem.EncodingType.UTF8 });
  await shareFile(uri, mimeType, filename);
}

async function printAndShare(html: string, filename: string): Promise<void> {
  if (Platform.OS === "web") {
    const win = window.open("", "_blank");
    if (win) {
      win.document.write(html);
      win.document.close();
      win.print();
    }
    return;
  }
  const { uri } = await Print.printToFileAsync({ html, base64: false });
  const dest = FileSystem.documentDirectory + filename;
  await FileSystem.moveAsync({ from: uri, to: dest });
  await shareFile(dest, "application/pdf", filename);
}

function buildPDFShell(title: string, farmerName: string, content: string): string {
  const now = new Date().toLocaleDateString("en-ZA", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #1a1a1a; background: #fff; padding: 0; }
  .page-header { background: linear-gradient(135deg, #2d7d32 0%, #1b5e20 100%); color: #fff; padding: 32px 40px 28px; }
  .logo-row { display: flex; align-items: center; gap: 12px; margin-bottom: 20px; }
  .logo-box { width: 44px; height: 44px; background: rgba(255,255,255,0.2); border-radius: 10px; display: flex; align-items: center; justify-content: center; font-size: 22px; }
  .logo-name { font-size: 22px; font-weight: 800; letter-spacing: -0.5px; }
  .logo-tagline { font-size: 12px; opacity: 0.8; }
  .report-title { font-size: 26px; font-weight: 700; margin-bottom: 6px; }
  .report-meta { font-size: 13px; opacity: 0.85; }
  .content { padding: 32px 40px; }
  .summary-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 12px; margin-bottom: 28px; }
  .summary-card { border-radius: 10px; padding: 16px 12px; text-align: center; }
  .summary-card.green { background: #e8f5e9; }
  .summary-card.blue { background: #e3f2fd; }
  .summary-card.orange { background: #fff3e0; }
  .summary-card.dark { background: #f3e5f5; }
  .summary-card.harvest { background: #e0f2f1; }
  .summary-val { font-size: 24px; font-weight: 800; color: #1a1a1a; }
  .summary-label { font-size: 11px; color: #555; margin-top: 4px; font-weight: 500; }
  .section-heading { font-size: 16px; font-weight: 700; color: #2d7d32; margin: 24px 0 10px; border-left: 4px solid #2d7d32; padding-left: 10px; }
  table { width: 100%; border-collapse: collapse; margin-bottom: 8px; font-size: 12px; }
  thead tr { background: #2d7d32; color: #fff; }
  th { padding: 9px 10px; text-align: left; font-weight: 600; }
  td { padding: 8px 10px; border-bottom: 1px solid #e8e8e8; }
  tr:nth-child(even) td { background: #f9f9f9; }
  .empty { color: #aaa; text-align: center; font-style: italic; }
  .footer { border-top: 1px solid #e0e0e0; margin-top: 32px; padding-top: 16px; font-size: 11px; color: #999; display: flex; justify-content: space-between; }
</style>
</head>
<body>
<div class="page-header">
  <div class="logo-row">
    <div class="logo-box">🌿</div>
    <div>
      <div class="logo-name">AgriRecords</div>
      <div class="logo-tagline">Farm management made simple</div>
    </div>
  </div>
  <div class="report-title">${title}</div>
  <div class="report-meta">Generated on ${now} · Farmer: ${farmerName}</div>
</div>
<div class="content">
  ${content}
  <div class="footer">
    <span>AgriRecords · Farm Management System</span>
    <span>Generated ${now}</span>
  </div>
</div>
</body>
</html>`;
}
