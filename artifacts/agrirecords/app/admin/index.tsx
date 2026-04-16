import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/context/AuthContext";
import { useApi } from "@/hooks/useApi";
import { useColors } from "@/hooks/useColors";

interface FarmerSummary {
  farmer_id: number;
  username: string;
  full_name: string;
  email: string;
  phone: string | null;
  role: "farmer" | "admin";
  is_active: number;
  last_login: string | null;
  created_at: string;
  total_records: number;
}

export default function AdminScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { request } = useApi();
  const router = useRouter();

  const [farmers, setFarmers] = useState<FarmerSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await request("/admin/farmers");
      setFarmers(data);
    } catch (err: unknown) {
      Alert.alert("Error", err instanceof Error ? err.message : "Failed to load farmers");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [request]);

  useEffect(() => {
    if (user?.role !== "admin") {
      router.replace("/(tabs)/dashboard");
      return;
    }
    load();
  }, [load, user, router]);

  const toggleActive = async (farmerId: number, currentActive: number) => {
    const action = currentActive ? "deactivate" : "activate";
    Alert.alert(
      "Confirm",
      `Are you sure you want to ${action} this farmer?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: action.charAt(0).toUpperCase() + action.slice(1),
          style: currentActive ? "destructive" : "default",
          onPress: async () => {
            try {
              await request(`/admin/farmers/${farmerId}/toggle`, { method: "PATCH" });
              load();
            } catch {
              Alert.alert("Error", "Failed to update farmer status");
            }
          },
        },
      ]
    );
  };

  const topPad = insets.top + (Platform.OS === "web" ? 67 : 0);
  const activeFarmers = farmers.filter((f) => f.is_active);
  const totalRecords = farmers.reduce((sum, f) => sum + f.total_records, 0);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.header,
          { paddingTop: topPad + 16, backgroundColor: colors.background, borderBottomColor: colors.border },
        ]}
      >
        <TouchableOpacity onPress={() => router.back()}>
          <Feather name="arrow-left" size={24} color={colors.foreground} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: colors.foreground }]}>Admin Panel</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 40) },
        ]}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={colors.primary} />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Summary cards */}
        <View style={styles.summaryRow}>
          <View style={[styles.summaryCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={[styles.summaryIcon, { backgroundColor: colors.primary + "18" }]}>
              <Feather name="users" size={20} color={colors.primary} />
            </View>
            <Text style={[styles.summaryValue, { color: colors.foreground }]}>{farmers.length}</Text>
            <Text style={[styles.summaryLabel, { color: colors.mutedForeground }]}>Total Farmers</Text>
          </View>
          <View style={[styles.summaryCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={[styles.summaryIcon, { backgroundColor: colors.success + "18" }]}>
              <Feather name="user-check" size={20} color={colors.success} />
            </View>
            <Text style={[styles.summaryValue, { color: colors.foreground }]}>{activeFarmers.length}</Text>
            <Text style={[styles.summaryLabel, { color: colors.mutedForeground }]}>Active</Text>
          </View>
          <View style={[styles.summaryCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={[styles.summaryIcon, { backgroundColor: colors.info + "18" }]}>
              <Feather name="file-text" size={20} color={colors.info} />
            </View>
            <Text style={[styles.summaryValue, { color: colors.foreground }]}>{totalRecords}</Text>
            <Text style={[styles.summaryLabel, { color: colors.mutedForeground }]}>Records</Text>
          </View>
        </View>

        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
          All Farmers ({farmers.length})
        </Text>

        {loading ? (
          <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 40 }} />
        ) : farmers.length === 0 ? (
          <View style={[styles.empty, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Feather name="users" size={40} color={colors.mutedForeground} />
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>No farmers registered yet</Text>
          </View>
        ) : (
          farmers.map((farmer) => (
            <View
              key={farmer.farmer_id}
              style={[styles.farmerCard, { backgroundColor: colors.card, borderColor: colors.border }]}
            >
              <View style={styles.farmerTop}>
                <View style={[styles.farmerAvatar, { backgroundColor: farmer.is_active ? colors.primary : colors.muted }]}>
                  <Text style={[styles.farmerAvatarText, { color: farmer.is_active ? "#fff" : colors.mutedForeground }]}>
                    {farmer.full_name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2)}
                  </Text>
                </View>
                <View style={styles.farmerInfo}>
                  <Text style={[styles.farmerName, { color: colors.foreground }]}>{farmer.full_name}</Text>
                  <Text style={[styles.farmerUsername, { color: colors.mutedForeground }]}>@{farmer.username}</Text>
                  <Text style={[styles.farmerEmail, { color: colors.mutedForeground }]}>{farmer.email}</Text>
                </View>
                <View style={styles.farmerMeta}>
                  <View style={[styles.statusBadge, { backgroundColor: farmer.is_active ? colors.success + "18" : colors.destructive + "18" }]}>
                    <View style={[styles.statusDot, { backgroundColor: farmer.is_active ? colors.success : colors.destructive }]} />
                    <Text style={[styles.statusText, { color: farmer.is_active ? colors.success : colors.destructive }]}>
                      {farmer.is_active ? "Active" : "Inactive"}
                    </Text>
                  </View>
                </View>
              </View>

              <View style={[styles.farmerDivider, { backgroundColor: colors.border }]} />

              <View style={styles.farmerBottom}>
                <View style={styles.farmerStat}>
                  <Feather name="file-text" size={13} color={colors.mutedForeground} />
                  <Text style={[styles.farmerStatText, { color: colors.mutedForeground }]}>
                    {farmer.total_records} records
                  </Text>
                </View>
                <View style={styles.farmerStat}>
                  <Feather name="calendar" size={13} color={colors.mutedForeground} />
                  <Text style={[styles.farmerStatText, { color: colors.mutedForeground }]}>
                    Joined {new Date(farmer.created_at).toLocaleDateString()}
                  </Text>
                </View>
                {farmer.role !== "admin" && (
                  <TouchableOpacity
                    style={[
                      styles.toggleBtn,
                      {
                        backgroundColor: farmer.is_active ? colors.destructive + "15" : colors.success + "15",
                        borderColor: farmer.is_active ? colors.destructive : colors.success,
                      },
                    ]}
                    onPress={() => toggleActive(farmer.farmer_id, farmer.is_active)}
                  >
                    <Feather
                      name={farmer.is_active ? "user-x" : "user-check"}
                      size={13}
                      color={farmer.is_active ? colors.destructive : colors.success}
                    />
                    <Text
                      style={[
                        styles.toggleText,
                        { color: farmer.is_active ? colors.destructive : colors.success },
                      ]}
                    >
                      {farmer.is_active ? "Deactivate" : "Activate"}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  title: { fontSize: 20, fontWeight: "800" },
  scroll: { flex: 1 },
  scrollContent: { padding: 20 },
  summaryRow: { flexDirection: "row", gap: 10, marginBottom: 24 },
  summaryCard: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    alignItems: "center",
    gap: 8,
  },
  summaryIcon: { width: 40, height: 40, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  summaryValue: { fontSize: 22, fontWeight: "700" },
  summaryLabel: { fontSize: 11, fontWeight: "500", textAlign: "center" },
  sectionTitle: { fontSize: 17, fontWeight: "700", marginBottom: 12 },
  empty: { borderRadius: 14, borderWidth: 1, padding: 40, alignItems: "center", gap: 12 },
  emptyText: { fontSize: 14 },
  farmerCard: { borderRadius: 16, borderWidth: 1, padding: 16, marginBottom: 12 },
  farmerTop: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  farmerAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  farmerAvatarText: { fontSize: 16, fontWeight: "700" },
  farmerInfo: { flex: 1, gap: 2 },
  farmerName: { fontSize: 15, fontWeight: "700" },
  farmerUsername: { fontSize: 12 },
  farmerEmail: { fontSize: 12 },
  farmerMeta: { alignItems: "flex-end" },
  statusBadge: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 20 },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusText: { fontSize: 11, fontWeight: "600" },
  farmerDivider: { height: 1, marginVertical: 12 },
  farmerBottom: { flexDirection: "row", alignItems: "center", gap: 12, flexWrap: "wrap" },
  farmerStat: { flexDirection: "row", alignItems: "center", gap: 4 },
  farmerStatText: { fontSize: 12 },
  toggleBtn: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20, borderWidth: 1, marginLeft: "auto" },
  toggleText: { fontSize: 12, fontWeight: "600" },
});
