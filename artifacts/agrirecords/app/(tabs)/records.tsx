import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import * as Haptics from "expo-haptics";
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
import { RecordCard } from "@/components/RecordCard";
import { SectionHeader } from "@/components/SectionHeader";
import { useApi } from "@/hooks/useApi";
import { useColors } from "@/hooks/useColors";

type RecordType = "planting" | "fertilizer" | "pesticide" | "harvest";

const TABS: { key: RecordType; label: string; icon: keyof typeof Feather.glyphMap }[] = [
  { key: "planting", label: "Planting", icon: "sun" },
  { key: "fertilizer", label: "Fertilizer", icon: "droplet" },
  { key: "pesticide", label: "Pesticide", icon: "shield" },
  { key: "harvest", label: "Harvest", icon: "package" },
];

export default function RecordsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { request } = useApi();
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<RecordType>("planting");
  const [records, setRecords] = useState<Record<RecordType, unknown[]>>({
    planting: [],
    fertilizer: [],
    pesticide: [],
    harvest: [],
  });
  const [loading, setLoading] = useState(true);

  const typeColor: Record<RecordType, string> = {
    planting: colors.success,
    fertilizer: colors.info,
    pesticide: colors.warning,
    harvest: colors.primary,
  };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [p, f, pe, h] = await Promise.all([
        request("/farmers/planting"),
        request("/farmers/fertilizer"),
        request("/farmers/pesticide"),
        request("/farmers/harvest"),
      ]);
      setRecords({ planting: p, fertilizer: f, pesticide: pe, harvest: h });
    } catch {
    } finally {
      setLoading(false);
    }
  }, [request]);

  useEffect(() => { load(); }, [load]);

  const handleDelete = async (type: RecordType, id: number) => {
    Alert.alert(
      "Delete Record",
      "Are you sure you want to delete this record?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              await request(`/farmers/${type}/${id}`, { method: "DELETE" });
              load();
            } catch {
              Alert.alert("Error", "Could not delete record");
            }
          },
        },
      ]
    );
  };

  const formatRecord = (type: RecordType, rec: Record<string, unknown>) => {
    if (type === "planting") {
      return {
        id: rec.record_id as number,
        title: rec.crop_type as string,
        subtitle: (rec.field_location as string) || "No location",
        date: new Date(rec.planting_date as string).toLocaleDateString(),
      };
    }
    if (type === "fertilizer") {
      return {
        id: rec.record_id as number,
        title: rec.fertilizer_type as string,
        subtitle: `${rec.quantity_kg} kg — ${(rec.crop_applied_to as string) || "General"}`,
        date: new Date(rec.application_date as string).toLocaleDateString(),
      };
    }
    if (type === "pesticide") {
      return {
        id: rec.record_id as number,
        title: rec.pesticide_type as string,
        subtitle: (rec.target_pest as string) || "No target specified",
        date: new Date(rec.application_date as string).toLocaleDateString(),
      };
    }
    return {
      id: rec.record_id as number,
      title: rec.crop_type as string,
      subtitle: `${rec.quantity_kg} kg — Rating: ${rec.quality_rating || "N/A"}/5`,
      date: new Date(rec.harvest_date as string).toLocaleDateString(),
    };
  };

  const topPad = insets.top + (Platform.OS === "web" ? 67 : 0);
  const active = TABS.find((t) => t.key === activeTab)!;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 16, backgroundColor: colors.background, borderBottomColor: colors.border }]}>
        <Text style={[styles.title, { color: colors.foreground }]}>Farm Records</Text>
        <TouchableOpacity
          style={[styles.addBtn, { backgroundColor: colors.primary }]}
          onPress={() => router.push(`/records/add?type=${activeTab}`)}
        >
          <Feather name="plus" size={20} color="#fff" />
        </TouchableOpacity>
      </View>

      <View style={[styles.tabBar, { backgroundColor: colors.background, borderBottomColor: colors.border }]}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabContent}>
          {TABS.map((tab) => {
            const isActive = activeTab === tab.key;
            return (
              <TouchableOpacity
                key={tab.key}
                style={[
                  styles.tab,
                  isActive && { backgroundColor: typeColor[tab.key], borderColor: typeColor[tab.key] },
                  !isActive && { backgroundColor: colors.card, borderColor: colors.border },
                ]}
                onPress={() => setActiveTab(tab.key)}
              >
                <Feather name={tab.icon} size={14} color={isActive ? "#fff" : colors.mutedForeground} />
                <Text style={[styles.tabLabel, { color: isActive ? "#fff" : colors.mutedForeground }]}>
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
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
        ) : (
          <>
            <SectionHeader
              title={`${active.label} Records (${records[activeTab].length})`}
              actionLabel="Add New"
              onAction={() => router.push(`/records/add?type=${activeTab}`)}
            />
            {(records[activeTab] as Record<string, unknown>[]).length === 0 ? (
              <View style={[styles.empty, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Feather name={active.icon} size={36} color={colors.mutedForeground} />
                <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
                  No {active.label.toLowerCase()} records yet
                </Text>
              </View>
            ) : (
              (records[activeTab] as Record<string, unknown>[]).map((rec) => {
                const formatted = formatRecord(activeTab, rec);
                return (
                  <RecordCard
                    key={formatted.id}
                    title={formatted.title}
                    subtitle={formatted.subtitle}
                    date={formatted.date}
                    icon={active.icon}
                    iconColor={typeColor[activeTab]}
                    onDelete={() => handleDelete(activeTab, formatted.id)}
                  />
                );
              })
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, paddingBottom: 16, borderBottomWidth: 1 },
  title: { fontSize: 24, fontWeight: "800" },
  addBtn: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  tabBar: { borderBottomWidth: 1 },
  tabContent: { paddingHorizontal: 16, paddingVertical: 10, gap: 8 },
  tab: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1 },
  tabLabel: { fontSize: 13, fontWeight: "600" },
  scroll: { flex: 1 },
  scrollContent: { padding: 20 },
  empty: { borderRadius: 14, borderWidth: 1, padding: 40, alignItems: "center", gap: 12 },
  emptyText: { fontSize: 14 },
});
