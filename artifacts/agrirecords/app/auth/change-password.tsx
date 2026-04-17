import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import * as Haptics from "expo-haptics";
import React, { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { FormInput } from "@/components/FormInput";
import { PrimaryButton } from "@/components/PrimaryButton";
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";
import { BASE_URL } from "@/context/AuthContext";

export default function ChangePasswordScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { token, logout } = useAuth();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [errors, setErrors] = useState<{
    current?: string;
    new?: string;
    confirm?: string;
  }>({});

  const validate = () => {
    const e: typeof errors = {};
    if (!currentPassword) e.current = "Current password is required";
    if (!newPassword) e.new = "New password is required";
    else if (newPassword.length < 8) e.new = "Must be at least 8 characters";
    else if (!/[a-zA-Z]/.test(newPassword)) e.new = "Must contain at least one letter";
    else if (!/[0-9]/.test(newPassword)) e.new = "Must contain at least one number";
    if (!confirmPassword) e.confirm = "Please confirm your new password";
    else if (newPassword !== confirmPassword) e.confirm = "Passwords do not match";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleChange = async () => {
    if (!validate()) return;
    setLoading(true);
    try {
      const res = await fetch(`${BASE_URL}/auth/change-password`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ current_password: currentPassword, new_password: newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        if (res.status === 401) setErrors((e) => ({ ...e, current: data.error }));
        else Alert.alert("Error", data.error || "Failed to change password");
        return;
      }
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setDone(true);
    } catch {
      Alert.alert("Network Error", "Could not connect to the server.");
    } finally {
      setLoading(false);
    }
  };

  const topPad = insets.top + (Platform.OS === "web" ? 67 : 0);

  const checks = [
    { label: "8+ characters", pass: newPassword.length >= 8 },
    { label: "Contains a letter", pass: /[a-zA-Z]/.test(newPassword) },
    { label: "Contains a number", pass: /[0-9]/.test(newPassword) },
    { label: "Passwords match", pass: newPassword.length > 0 && newPassword === confirmPassword },
  ];

  const passed = checks.filter((c) => c.pass).length;
  const strengthColor =
    passed <= 1 ? "#D32F2F" : passed === 2 ? "#F57C00" : passed === 3 ? "#388E3C" : "#1B5E20";

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.kav}>
        <ScrollView
          contentContainerStyle={[
            styles.scroll,
            { paddingTop: topPad + 16, paddingBottom: insets.bottom + 40 },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Back */}
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
            <Feather name="arrow-left" size={20} color={colors.foreground} />
            <Text style={[styles.backText, { color: colors.foreground }]}>Back</Text>
          </TouchableOpacity>

          {/* Header */}
          <View style={styles.headerBlock}>
            <View style={[styles.iconWrap, { backgroundColor: colors.primary + "18" }]}>
              <Feather name="lock" size={26} color={colors.primary} />
            </View>
            <Text style={[styles.title, { color: colors.foreground }]}>Change Password</Text>
            <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
              Keep your account secure with a strong password
            </Text>
          </View>

          {!done ? (
            <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <FormInput
                label="Current Password"
                icon="lock"
                placeholder="Enter your current password"
                value={currentPassword}
                onChangeText={(t) => { setCurrentPassword(t); setErrors((e) => ({ ...e, current: undefined })); }}
                isPassword
                error={errors.current}
              />
              <FormInput
                label="New Password"
                icon="lock"
                placeholder="Min 8 chars, letters + numbers"
                value={newPassword}
                onChangeText={(t) => { setNewPassword(t); setErrors((e) => ({ ...e, new: undefined })); }}
                isPassword
                error={errors.new}
              />
              <FormInput
                label="Confirm New Password"
                icon="lock"
                placeholder="Repeat your new password"
                value={confirmPassword}
                onChangeText={(t) => { setConfirmPassword(t); setErrors((e) => ({ ...e, confirm: undefined })); }}
                isPassword
                error={errors.confirm}
              />

              {/* Strength */}
              {newPassword.length > 0 && (
                <View style={styles.strengthWrap}>
                  <View style={styles.strengthBar}>
                    {[0, 1, 2, 3].map((i) => (
                      <View
                        key={i}
                        style={[
                          styles.strengthSegment,
                          { backgroundColor: i < passed ? strengthColor : colors.border },
                        ]}
                      />
                    ))}
                  </View>
                  <View style={styles.checkList}>
                    {checks.map((c) => (
                      <View key={c.label} style={styles.checkItem}>
                        <Feather
                          name={c.pass ? "check" : "circle"}
                          size={11}
                          color={c.pass ? colors.success : colors.border}
                        />
                        <Text style={[styles.checkText, { color: c.pass ? colors.foreground : colors.mutedForeground }]}>
                          {c.label}
                        </Text>
                      </View>
                    ))}
                  </View>
                </View>
              )}

              <PrimaryButton label={loading ? "Updating…" : "Change Password"} loading={loading} onPress={handleChange} />
            </View>
          ) : (
            <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <View style={styles.successContent}>
                <View style={[styles.successIcon, { backgroundColor: colors.success + "15" }]}>
                  <Feather name="check-circle" size={42} color={colors.success} />
                </View>
                <Text style={[styles.successTitle, { color: colors.foreground }]}>Password Updated!</Text>
                <Text style={[styles.successText, { color: colors.mutedForeground }]}>
                  Your account password has been changed successfully.
                </Text>
              </View>
              <PrimaryButton label="Back to Profile" onPress={() => router.replace("/(tabs)/profile")} />
              <TouchableOpacity
                style={[styles.signOutBtn, { borderColor: colors.border }]}
                onPress={async () => { await logout(); router.replace("/auth/login"); }}
              >
                <Feather name="log-out" size={15} color={colors.destructive} />
                <Text style={[styles.signOutText, { color: colors.destructive }]}>Sign Out All Devices</Text>
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  kav: { flex: 1 },
  scroll: { flexGrow: 1, paddingHorizontal: 20 },
  backBtn: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 24 },
  backText: { fontSize: 15, fontWeight: "600" },
  headerBlock: { alignItems: "center", gap: 8, marginBottom: 28 },
  iconWrap: { width: 64, height: 64, borderRadius: 18, alignItems: "center", justifyContent: "center", marginBottom: 4 },
  title: { fontSize: 24, fontWeight: "800", letterSpacing: -0.5 },
  subtitle: { fontSize: 14, textAlign: "center" },
  card: { borderRadius: 20, borderWidth: 1, padding: 22, gap: 0 },
  strengthWrap: { marginBottom: 16, gap: 8 },
  strengthBar: { flexDirection: "row", gap: 4 },
  strengthSegment: { flex: 1, height: 4, borderRadius: 2 },
  checkList: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  checkItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  checkText: { fontSize: 11 },
  successContent: { alignItems: "center", gap: 12, marginBottom: 24 },
  successIcon: { width: 76, height: 76, borderRadius: 38, alignItems: "center", justifyContent: "center" },
  successTitle: { fontSize: 22, fontWeight: "800" },
  successText: { fontSize: 14, textAlign: "center", lineHeight: 20 },
  signOutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 12,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  signOutText: { fontSize: 14, fontWeight: "600" },
});
