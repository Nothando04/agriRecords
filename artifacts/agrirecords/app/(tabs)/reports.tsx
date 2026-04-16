import { Feather } from "@expo/vector-icons";
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApi } from "@/hooks/useApi";
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";
import {
  exportReportCSV,
  exportReportPDF,
  exportPlantingCSV,
  exportFertilizerCSV,
  exportPesticideCSV,
  exportHarvestCSV,
  exportAllRecordsPDF,
  type MonthlyReport,
  type PlantingRecord,
  type FertilizerRecord,
  type PesticideRecord,
  type HarvestRecord,
} from "@/services/exportService";

type ExportFormat = "csv" | "pdf";

function ExportButton({
  label,
  icon,
  onPress,
  loading,
  color,
}: {
  label: string;
  icon: keyof typeof Feather.glyphMap;
  onPress: () => void;
  loading?: boolean;
  color: string;
}) {
  const colors = useColors();
  return (
    <TouchableOpacity
      style={[styles.exportBtn, { borderColor: color + "50", backgroundColor: color + "12" }]}
      onPress={onPress}
      activeOpacity={0.75}
      disabled={loading}
    >
      {loading ? (
        <ActivityIndicator size="small" color={color} />
      ) : (
        <Feather name={icon} size={16} color={color} />
      )}
      <Text style={[styles.exportBtnText, { color }]}>{label}</Text>
    </TouchableOpacity>
  );
}

export default function ReportsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { request } = useApi();
  const { user } = useAuth();

  const [report, setReport] = useState<MonthlyReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [exportingReport, setExportingReport] = useState<ExportFormat | null>(null);
  const [exportingType, setExportingType] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await request("/farmers/reports");
      setReport(data);
    } catch {
    } finally {
      setLoading(false);
    }
  }, [request]);

  useEffect(() => { load(); }, [load]);

  const farmerName = user?.full_name || "Farmer";
  const topPad = insets.top + (Platform.OS === "web" ? 67 : 0);
  const maxHarvest = Math.max(...report.map((r) => r.total_harvest_kg), 1);

  // ── Export handlers ──────────────────────────────────────────────────────

  const handleExportReportCSV = async () => {
    if (report.length === 0) { Alert.alert("No Data", "Add farm records first to generate a report."); return; }
    setExportingReport("csv");
    try { await exportReportCSV(report, farmerName); }
    catch (e) { Alert.alert("Export Failed", "Could not export the report. Please try again."); }
    finally { setExportingReport(null); }
  };

  const handleExportReportPDF = async () => {
    if (report.length === 0) { Alert.alert("No Data", "Add farm records first to generate a report."); return; }
    setExportingReport("pdf");
    try { await exportReportPDF(report, farmerName); }
    catch (e) { Alert.alert("Export Failed", "Could not generate the PDF. Please try again."); }
    finally { setExportingReport(null); }
  };

  const handleExportRecordType = async (type: "planting" | "fertilizer" | "pesticide" | "harvest") => {
    setExportingType(type);
    try {
      const records = await request(`/farmers/${type}`);
      if (!records || records.length === 0) {
        Alert.alert("No Records", `You have no ${type} records to export.`);
        return;
      }
      switch (type) {
        case "planting": await exportPlantingCSV(records as PlantingRecord[], farmerName); break;
        case "fertilizer": await exportFertilizerCSV(records as FertilizerRecord[], farmerName); break;
        case "pesticide": await exportPesticideCSV(records as PesticideRecord[], farmerName); break;
        case "harvest": await exportHarvestCSV(records as HarvestRecord[], farmerName); break;
      }
    } catch {
      Alert.alert("Export Failed", "Could not export records. Please try again.");
    } finally {
      setExportingType(null);
    }
  };

  const handleExportAllPDF = async () => {
    setExportingType("all-pdf");
    try {
      const [plantings, fertilizers, pesticides, harvests] = await Promise.all([
        request("/farmers/planting"),
        request("/farmers/fertilizer"),
        request("/farmers/pesticide"),
        request("/farmers/harvest"),
      ]);
      await exportAllRecordsPDF(
        plantings as PlantingRecord[],
        fertilizers as FertilizerRecord[],
        pesticides as PesticideRecord[],
        harvests as HarvestRecord[],
        farmerName
      );
    } catch {
      Alert.alert("Export Failed", "Could not generate the PDF. Please try again.");
    } finally {
      setExportingType(null);
    }
  };

  const totalRecords = report.reduce((s, r) => s + r.plantings + r.fertilizers + r.pesticides + r.harvests, 0);
  const totalYield = report.reduce((s, r) => s + r.total_harvest_kg, 0);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View
        style={[
          styles.header,
          { paddingTop: topPad + 16, backgroundColor: colors.background, borderBottomColor: colors.border },
        ]}
      >
        <Text style={[styles.title, { color: colors.foreground }]}>Farm Reports</Text>
        <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
          {report.length} months · {totalRecords} records
        </Text>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 90) },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Summary cards */}
        {!loading && report.length > 0 && (
          <View style={styles.summaryRow}>
            <View style={[styles.summaryCard, { backgroundColor: colors.primary + "15", flex: 1 }]}>
              <Feather name="package" size={18} color={colors.primary} />
              <Text style={[styles.summaryVal, { color: colors.foreground }]}>{totalYield.toFixed(0)} kg</Text>
              <Text style={[styles.summaryLabel, { color: colors.mutedForeground }]}>Total Yield</Text>
            </View>
            <View style={[styles.summaryCard, { backgroundColor: colors.success + "15", flex: 1 }]}>
              <Feather name="list" size={18} color={colors.success} />
              <Text style={[styles.summaryVal, { color: colors.foreground }]}>{totalRecords}</Text>
              <Text style={[styles.summaryLabel, { color: colors.mutedForeground }]}>Total Records</Text>
            </View>
            <View style={[styles.summaryCard, { backgroundColor: colors.info + "15", flex: 1 }]}>
              <Feather name="calendar" size={18} color={colors.info} />
              <Text style={[styles.summaryVal, { color: colors.foreground }]}>{report.length}</Text>
              <Text style={[styles.summaryLabel, { color: colors.mutedForeground }]}>Months Active</Text>
            </View>
          </View>
        )}

        {/* Export Monthly Report */}
        <View style={[styles.exportCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.exportCardHeader}>
            <View style={[styles.exportCardIcon, { backgroundColor: colors.primary + "18" }]}>
              <Feather name="file-text" size={20} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.exportCardTitle, { color: colors.foreground }]}>Monthly Report</Text>
              <Text style={[styles.exportCardSub, { color: colors.mutedForeground }]}>
                Summary of all farm activities by month
              </Text>
            </View>
          </View>
          <View style={styles.exportBtnRow}>
            <ExportButton
              label={exportingReport === "csv" ? "Exporting…" : "Export CSV"}
              icon="download"
              onPress={handleExportReportCSV}
              loading={exportingReport === "csv"}
              color={colors.success}
            />
            <ExportButton
              label={exportingReport === "pdf" ? "Generating…" : "Export PDF"}
              icon="file"
              onPress={handleExportReportPDF}
              loading={exportingReport === "pdf"}
              color={colors.primary}
            />
          </View>
        </View>

        {/* Export All Records PDF */}
        <View style={[styles.exportCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.exportCardHeader}>
            <View style={[styles.exportCardIcon, { backgroundColor: colors.info + "18" }]}>
              <Feather name="book-open" size={20} color={colors.info} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.exportCardTitle, { color: colors.foreground }]}>Complete Farm Records</Text>
              <Text style={[styles.exportCardSub, { color: colors.mutedForeground }]}>
                All planting, fertilizer, pesticide & harvest records in one PDF
              </Text>
            </View>
          </View>
          <ExportButton
            label={exportingType === "all-pdf" ? "Generating PDF…" : "Download Full PDF Report"}
            icon="printer"
            onPress={handleExportAllPDF}
            loading={exportingType === "all-pdf"}
            color={colors.info}
          />
        </View>

        {/* Individual record type CSV exports */}
        <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>EXPORT BY RECORD TYPE</Text>
        <View style={styles.recordExportGrid}>
          {([
            { type: "planting" as const, label: "Planting Records", icon: "sun" as const, color: colors.success },
            { type: "fertilizer" as const, label: "Fertilizer Records", icon: "droplet" as const, color: colors.info },
            { type: "pesticide" as const, label: "Pesticide Records", icon: "shield" as const, color: colors.warning },
            { type: "harvest" as const, label: "Harvest Records", icon: "package" as const, color: colors.primary },
          ]).map(({ type, label, icon, color }) => (
            <TouchableOpacity
              key={type}
              style={[
                styles.recordExportCard,
                { backgroundColor: colors.card, borderColor: color + "40" },
                exportingType === type && { opacity: 0.7 },
              ]}
              onPress={() => handleExportRecordType(type)}
              disabled={exportingType === type}
              activeOpacity={0.75}
            >
              <View style={[styles.recordExportIcon, { backgroundColor: color + "18" }]}>
                {exportingType === type ? (
                  <ActivityIndicator size="small" color={color} />
                ) : (
                  <Feather name={icon} size={20} color={color} />
                )}
              </View>
              <Text style={[styles.recordExportLabel, { color: colors.foreground }]}>{label}</Text>
              <View style={[styles.csvBadge, { backgroundColor: color + "18" }]}>
                <Feather name="download" size={11} color={color} />
                <Text style={[styles.csvBadgeText, { color }]}>CSV</Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>

        {/* Monthly charts */}
        {loading ? (
          <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 40 }} />
        ) : report.length === 0 ? (
          <View style={[styles.empty, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Feather name="bar-chart-2" size={40} color={colors.mutedForeground} />
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
              No data yet. Add farm records to generate reports and enable exports.
            </Text>
          </View>
        ) : (
          <>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Monthly Summary</Text>
            {report.map((r, i) => (
              <View
                key={i}
                style={[styles.reportCard, { backgroundColor: colors.card, borderColor: colors.border }]}
              >
                <View style={styles.reportHeader}>
                  <Text style={[styles.monthLabel, { color: colors.foreground }]}>{r.month}</Text>
                  <View style={[styles.harvestBadge, { backgroundColor: colors.primary + "18" }]}>
                    <Feather name="package" size={12} color={colors.primary} />
                    <Text style={[styles.harvestBadgeText, { color: colors.primary }]}>
                      {r.total_harvest_kg.toFixed(1)} kg
                    </Text>
                  </View>
                </View>

                <View style={styles.barRow}>
                  <View style={styles.barLabelCol}>
                    <Text style={[styles.barLabel, { color: colors.mutedForeground }]}>Yield</Text>
                  </View>
                  <View style={[styles.barTrack, { backgroundColor: colors.muted }]}>
                    <View
                      style={[
                        styles.barFill,
                        {
                          width: `${(r.total_harvest_kg / maxHarvest) * 100}%`,
                          backgroundColor: colors.primary,
                        },
                      ]}
                    />
                  </View>
                </View>

                <View style={styles.statsGrid}>
                  {[
                    { label: "Plantings", val: r.plantings, color: colors.success, icon: "sun" as const },
                    { label: "Fertilizers", val: r.fertilizers, color: colors.info, icon: "droplet" as const },
                    { label: "Pesticides", val: r.pesticides, color: colors.warning, icon: "shield" as const },
                    { label: "Harvests", val: r.harvests, color: colors.primary, icon: "package" as const },
                  ].map((s) => (
                    <View key={s.label} style={[styles.miniStat, { backgroundColor: s.color + "12" }]}>
                      <Feather name={s.icon} size={14} color={s.color} />
                      <Text style={[styles.miniStatVal, { color: colors.foreground }]}>{s.val}</Text>
                      <Text style={[styles.miniStatLabel, { color: colors.mutedForeground }]}>{s.label}</Text>
                    </View>
                  ))}
                </View>
              </View>
            ))}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 20, paddingBottom: 12, borderBottomWidth: 1 },
  title: { fontSize: 24, fontWeight: "800" },
  subtitle: { fontSize: 13, marginTop: 2 },
  scroll: { flex: 1 },
  scrollContent: { padding: 20 },

  summaryRow: { flexDirection: "row", gap: 10, marginBottom: 16 },
  summaryCard: { borderRadius: 14, padding: 14, alignItems: "center", gap: 4 },
  summaryVal: { fontSize: 20, fontWeight: "800" },
  summaryLabel: { fontSize: 10, fontWeight: "600" },

  exportCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    marginBottom: 12,
    gap: 12,
  },
  exportCardHeader: { flexDirection: "row", alignItems: "center", gap: 12 },
  exportCardIcon: { width: 44, height: 44, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  exportCardTitle: { fontSize: 15, fontWeight: "700" },
  exportCardSub: { fontSize: 12, marginTop: 2 },
  exportBtnRow: { flexDirection: "row", gap: 10 },
  exportBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1.5,
  },
  exportBtnText: { fontSize: 13, fontWeight: "700" },

  sectionLabel: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1,
    marginBottom: 10,
    marginTop: 4,
  },
  recordExportGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginBottom: 20 },
  recordExportCard: {
    width: "47.5%",
    borderRadius: 14,
    borderWidth: 1.5,
    padding: 16,
    gap: 8,
    alignItems: "flex-start",
  },
  recordExportIcon: { width: 40, height: 40, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  recordExportLabel: { fontSize: 13, fontWeight: "600", lineHeight: 18 },
  csvBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 20,
    alignSelf: "flex-start",
  },
  csvBadgeText: { fontSize: 11, fontWeight: "700" },

  sectionTitle: { fontSize: 17, fontWeight: "700", marginBottom: 12 },
  empty: { borderRadius: 14, borderWidth: 1, padding: 40, alignItems: "center", gap: 12 },
  emptyText: { fontSize: 14, textAlign: "center" },
  reportCard: { borderRadius: 16, borderWidth: 1, padding: 16, marginBottom: 12 },
  reportHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  monthLabel: { fontSize: 16, fontWeight: "700" },
  harvestBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  harvestBadgeText: { fontSize: 12, fontWeight: "600" },
  barRow: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 12 },
  barLabelCol: { width: 36 },
  barLabel: { fontSize: 12, fontWeight: "500" },
  barTrack: { flex: 1, height: 8, borderRadius: 4, overflow: "hidden" },
  barFill: { height: 8, borderRadius: 4 },
  statsGrid: { flexDirection: "row", gap: 8 },
  miniStat: { flex: 1, borderRadius: 10, padding: 10, alignItems: "center", gap: 4 },
  miniStatVal: { fontSize: 18, fontWeight: "700" },
  miniStatLabel: { fontSize: 10, fontWeight: "500" },
});
