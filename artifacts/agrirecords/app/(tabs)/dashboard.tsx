import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import * as Haptics from "expo-haptics";
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { RecordCard } from "@/components/RecordCard";
import { SectionHeader } from "@/components/SectionHeader";
import { StatCard } from "@/components/StatCard";
import { useAuth } from "@/context/AuthContext";
import { useApi } from "@/hooks/useApi";
import { useColors } from "@/hooks/useColors";

interface DashboardStats {
  plantings: number;
  fertilizers: number;
  pesticides: number;
  harvests: number;
}

interface RecentRecord {
  type: string;
  title: string;
  subtitle: string;
  date: string;
}

export default function DashboardScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user, logout } = useAuth();
  const { request } = useApi();
  const router = useRouter();

  const [stats, setStats] = useState<DashboardStats>({ plantings: 0, fertilizers: 0, pesticides: 0, harvests: 0 });
  const [recent, setRecent] = useState<RecentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const [s, r] = await Promise.all([
        request("/farmers/stats"),
        request("/farmers/recent"),
      ]);
      setStats(s);
      setRecent(r);
    } catch {
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [request]);

  useEffect(() => { load(); }, [load]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    load();
  }, [load]);

  const handleLogout = async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await logout();
    router.replace("/auth/login");
  };

  const typeIcon: Record<string, keyof typeof Feather.glyphMap> = {
    planting: "sun",
    fertilizer: "droplet",
    pesticide: "shield",
    harvest: "package",
  };
  const typeColor: Record<string, string> = {
    planting: colors.success,
    fertilizer: colors.info,
    pesticide: colors.warning,
    harvest: colors.primary,
  };

  const topPad = insets.top + (Platform.OS === "web" ? 67 : 0);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <LinearGradient
        colors={[colors.primary, colors.primary + "cc"]}
        style={[styles.headerBg, { paddingTop: topPad }]}
      >
        <View style={styles.headerContent}>
          <View>
            <Text style={styles.greeting}>Good morning,</Text>
            <Text style={styles.userName}>{user?.full_name || user?.username}</Text>
          </View>
          <TouchableOpacity onPress={handleLogout} style={styles.logoutBtn}>
            <Feather name="log-out" size={20} color="rgba(255,255,255,0.9)" />
          </TouchableOpacity>
        </View>
      </LinearGradient>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 80) },
        ]}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        showsVerticalScrollIndicator={false}
      >
        {loading ? (
          <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 40 }} />
        ) : (
          <>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Overview</Text>
            <View style={styles.statsRow}>
              <StatCard label="Plantings" value={stats.plantings} icon="sun" color={colors.success} />
              <StatCard label="Fertilizers" value={stats.fertilizers} icon="droplet" color={colors.info} />
            </View>
            <View style={styles.statsRow}>
              <StatCard label="Pesticides" value={stats.pesticides} icon="shield" color={colors.warning} />
              <StatCard label="Harvests" value={stats.harvests} icon="package" color={colors.primary} />
            </View>

            <View style={{ marginTop: 24 }}>
              <SectionHeader
                title="Recent Activity"
                actionLabel="View all"
                onAction={() => router.push("/(tabs)/records")}
              />
              {recent.length === 0 ? (
                <View style={[styles.empty, { backgroundColor: colors.card, borderColor: colors.border }]}>
                  <Feather name="inbox" size={36} color={colors.mutedForeground} />
                  <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
                    No records yet. Start by adding your first farm record.
                  </Text>
                </View>
              ) : (
                recent.map((r, i) => (
                  <RecordCard
                    key={i}
                    title={r.title}
                    subtitle={r.subtitle}
                    date={r.date}
                    icon={typeIcon[r.type] || "file-text"}
                    iconColor={typeColor[r.type]}
                    badge={r.type.charAt(0).toUpperCase() + r.type.slice(1)}
                    badgeColor={typeColor[r.type]}
                  />
                ))
              )}
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  headerBg: { paddingHorizontal: 20, paddingBottom: 24 },
  headerContent: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingTop: 16 },
  greeting: { fontSize: 14, color: "rgba(255,255,255,0.8)", fontWeight: "500" },
  userName: { fontSize: 22, color: "#fff", fontWeight: "800" },
  logoutBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(255,255,255,0.15)", alignItems: "center", justifyContent: "center" },
  scroll: { flex: 1 },
  scrollContent: { padding: 20 },
  sectionTitle: { fontSize: 17, fontWeight: "700", marginBottom: 12 },
  statsRow: { flexDirection: "row", gap: 12, marginBottom: 12 },
  empty: { borderRadius: 14, borderWidth: 1, padding: 32, alignItems: "center", gap: 12 },
  emptyText: { fontSize: 14, textAlign: "center" },
});
