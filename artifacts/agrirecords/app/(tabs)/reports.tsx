import { Feather } from "@expo/vector-icons";
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApi } from "@/hooks/useApi";
import { useColors } from "@/hooks/useColors";

interface Report {
  month: string;
  plantings: number;
  fertilizers: number;
  pesticides: number;
  harvests: number;
  total_harvest_kg: number;
}

export default function ReportsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { request } = useApi();

  const [report, setReport] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);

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

  const topPad = insets.top + (Platform.OS === "web" ? 67 : 0);
  const maxHarvest = Math.max(...report.map((r) => r.total_harvest_kg), 1);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 16, backgroundColor: colors.background, borderBottomColor: colors.border }]}>
        <Text style={[styles.title, { color: colors.foreground }]}>Farm Reports</Text>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 80) },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {loading ? (
          <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 40 }} />
        ) : report.length === 0 ? (
          <View style={[styles.empty, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Feather name="bar-chart-2" size={40} color={colors.mutedForeground} />
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
              No data available yet. Add farm records to generate reports.
            </Text>
          </View>
        ) : (
          <>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Monthly Summary</Text>
            {report.map((r, i) => (
              <View key={i} style={[styles.reportCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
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
                    <Text style={[styles.barLabel, { color: colors.mutedForeground }]}>Harvest</Text>
                  </View>
                  <View style={[styles.barTrack, { backgroundColor: colors.muted }]}>
                    <View
                      style={[
                        styles.barFill,
                        { width: `${(r.total_harvest_kg / maxHarvest) * 100}%`, backgroundColor: colors.primary },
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
  header: { paddingHorizontal: 20, paddingBottom: 16, borderBottomWidth: 1 },
  title: { fontSize: 24, fontWeight: "800" },
  scroll: { flex: 1 },
  scrollContent: { padding: 20 },
  sectionTitle: { fontSize: 17, fontWeight: "700", marginBottom: 12 },
  empty: { borderRadius: 14, borderWidth: 1, padding: 40, alignItems: "center", gap: 12 },
  emptyText: { fontSize: 14, textAlign: "center" },
  reportCard: { borderRadius: 16, borderWidth: 1, padding: 16, marginBottom: 12 },
  reportHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12 },
  monthLabel: { fontSize: 16, fontWeight: "700" },
  harvestBadge: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  harvestBadgeText: { fontSize: 12, fontWeight: "600" },
  barRow: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 12 },
  barLabelCol: { width: 56 },
  barLabel: { fontSize: 12, fontWeight: "500" },
  barTrack: { flex: 1, height: 8, borderRadius: 4, overflow: "hidden" },
  barFill: { height: 8, borderRadius: 4 },
  statsGrid: { flexDirection: "row", gap: 8 },
  miniStat: { flex: 1, borderRadius: 10, padding: 10, alignItems: "center", gap: 4 },
  miniStatVal: { fontSize: 18, fontWeight: "700" },
  miniStatLabel: { fontSize: 10, fontWeight: "500" },
});
