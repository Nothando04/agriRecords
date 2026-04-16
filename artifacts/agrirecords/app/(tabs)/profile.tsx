import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import * as Haptics from "expo-haptics";
import React, { useState } from "react";
import {
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";

interface MenuItemProps {
  icon: keyof typeof Feather.glyphMap;
  label: string;
  subtitle?: string;
  onPress: () => void;
  color?: string;
  showChevron?: boolean;
}

function MenuItem({ icon, label, subtitle, onPress, color, showChevron = true }: MenuItemProps) {
  const colors = useColors();
  const c = color || colors.foreground;
  return (
    <TouchableOpacity
      style={[styles.menuItem, { backgroundColor: colors.card, borderColor: colors.border }]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={[styles.menuIcon, { backgroundColor: c + "15" }]}>
        <Feather name={icon} size={18} color={c} />
      </View>
      <View style={styles.menuText}>
        <Text style={[styles.menuLabel, { color: c }]}>{label}</Text>
        {subtitle && <Text style={[styles.menuSub, { color: colors.mutedForeground }]}>{subtitle}</Text>}
      </View>
      {showChevron && <Feather name="chevron-right" size={16} color={colors.mutedForeground} />}
    </TouchableOpacity>
  );
}

export default function ProfileScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user, logout } = useAuth();
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);

  const topPad = insets.top + (Platform.OS === "web" ? 67 : 0);

  const handleLogout = () => {
    Alert.alert("Sign Out", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Sign Out",
        style: "destructive",
        onPress: async () => {
          setLoggingOut(true);
          await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          await logout();
          router.replace("/auth/login");
        },
      },
    ]);
  };

  const initials = user?.full_name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.header,
          { paddingTop: topPad + 16, backgroundColor: colors.background, borderBottomColor: colors.border },
        ]}
      >
        <Text style={[styles.title, { color: colors.foreground }]}>Profile</Text>
        {user?.role === "admin" && (
          <TouchableOpacity
            style={[styles.adminBtn, { backgroundColor: colors.primary }]}
            onPress={() => router.push("/admin")}
          >
            <Feather name="shield" size={14} color="#fff" />
            <Text style={styles.adminBtnText}>Admin</Text>
          </TouchableOpacity>
        )}
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 80) },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Avatar Card */}
        <View style={[styles.avatarCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
            <Text style={styles.avatarText}>{initials}</Text>
          </View>
          <View style={styles.userInfo}>
            <Text style={[styles.userName, { color: colors.foreground }]}>{user?.full_name}</Text>
            <Text style={[styles.userEmail, { color: colors.mutedForeground }]}>{user?.email}</Text>
            <View style={styles.badgeRow}>
              <View style={[styles.roleBadge, { backgroundColor: colors.primary + "18" }]}>
                <Feather name="shield" size={11} color={colors.primary} />
                <Text style={[styles.roleText, { color: colors.primary }]}>
                  {user?.role === "admin" ? "Admin" : "Farmer"}
                </Text>
              </View>
              <View style={[styles.roleBadge, { backgroundColor: colors.success + "18" }]}>
                <Feather name="check-circle" size={11} color={colors.success} />
                <Text style={[styles.roleText, { color: colors.success }]}>Active</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Account Details */}
        <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>ACCOUNT</Text>
        <MenuItem
          icon="user"
          label="Username"
          subtitle={`@${user?.username}`}
          onPress={() => {}}
          showChevron={false}
        />
        {user?.phone && (
          <MenuItem
            icon="phone"
            label="Phone"
            subtitle={user.phone}
            onPress={() => {}}
            showChevron={false}
          />
        )}
        <MenuItem
          icon="calendar"
          label="Member Since"
          subtitle={user?.created_at ? new Date(user.created_at).toLocaleDateString("en-ZA", { year: "numeric", month: "long", day: "numeric" }) : ""}
          onPress={() => {}}
          showChevron={false}
        />

        {/* Records shortcuts */}
        <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>QUICK ACTIONS</Text>
        <MenuItem
          icon="sun"
          label="Add Planting Record"
          onPress={() => router.push("/records/add?type=planting")}
          color={colors.success}
        />
        <MenuItem
          icon="droplet"
          label="Add Fertilizer Record"
          onPress={() => router.push("/records/add?type=fertilizer")}
          color={colors.info}
        />
        <MenuItem
          icon="shield"
          label="Add Pesticide Record"
          onPress={() => router.push("/records/add?type=pesticide")}
          color={colors.warning}
        />
        <MenuItem
          icon="package"
          label="Add Harvest Record"
          onPress={() => router.push("/records/add?type=harvest")}
          color={colors.primary}
        />

        {/* Admin */}
        {user?.role === "admin" && (
          <>
            <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>ADMINISTRATION</Text>
            <MenuItem
              icon="users"
              label="Admin Panel"
              subtitle="Manage all farmers"
              onPress={() => router.push("/admin")}
              color={colors.primary}
            />
          </>
        )}

        {/* Sign out */}
        <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>SESSION</Text>
        <MenuItem
          icon="log-out"
          label="Sign Out"
          onPress={handleLogout}
          color={colors.destructive}
          showChevron={false}
        />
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
  title: { fontSize: 24, fontWeight: "800" },
  adminBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  adminBtnText: { color: "#fff", fontSize: 13, fontWeight: "700" },
  scroll: { flex: 1 },
  scrollContent: { padding: 20 },
  avatarCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    borderRadius: 20,
    borderWidth: 1,
    padding: 20,
    marginBottom: 24,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { fontSize: 24, fontWeight: "800", color: "#fff" },
  userInfo: { flex: 1, gap: 4 },
  userName: { fontSize: 18, fontWeight: "700" },
  userEmail: { fontSize: 13 },
  badgeRow: { flexDirection: "row", gap: 8, marginTop: 4 },
  roleBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 20,
  },
  roleText: { fontSize: 11, fontWeight: "600" },
  sectionLabel: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1,
    marginBottom: 8,
    marginTop: 8,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    marginBottom: 8,
  },
  menuIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  menuText: { flex: 1 },
  menuLabel: { fontSize: 15, fontWeight: "600" },
  menuSub: { fontSize: 12, marginTop: 2 },
});
