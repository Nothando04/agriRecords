import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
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
import { useColors } from "@/hooks/useColors";

const BASE_URL = `https://${process.env.EXPO_PUBLIC_DOMAIN}/api`;

type Step = "verify" | "reset" | "done";

function StepIndicator({ current }: { current: Step }) {
  const colors = useColors();
  const steps: Step[] = ["verify", "reset", "done"];
  return (
    <View style={styles.stepRow}>
      {steps.map((s, i) => {
        const active = steps.indexOf(current) >= i;
        return (
          <React.Fragment key={s}>
            <View
              style={[
                styles.stepDot,
                { backgroundColor: active ? colors.primary : colors.muted, borderColor: active ? colors.primary : colors.border },
              ]}
            >
              {steps.indexOf(current) > i ? (
                <Feather name="check" size={10} color="#fff" />
              ) : (
                <Text style={[styles.stepNum, { color: active ? "#fff" : colors.mutedForeground }]}>{i + 1}</Text>
              )}
            </View>
            {i < steps.length - 1 && (
              <View style={[styles.stepLine, { backgroundColor: steps.indexOf(current) > i ? colors.primary : colors.border }]} />
            )}
          </React.Fragment>
        );
      })}
    </View>
  );
}

export default function ForgotPasswordScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [step, setStep] = useState<Step>("verify");
  const [loading, setLoading] = useState(false);

  // Step 1 — verify identity
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [verifyErrors, setVerifyErrors] = useState<{ username?: string; email?: string }>({});

  // Step 2 — new password
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordErrors, setPasswordErrors] = useState<{ newPassword?: string; confirmPassword?: string }>({});

  const validateVerify = () => {
    const e: typeof verifyErrors = {};
    if (!username.trim()) e.username = "Username is required";
    if (!email.trim()) e.email = "Email is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) e.email = "Enter a valid email address";
    setVerifyErrors(e);
    return Object.keys(e).length === 0;
  };

  const validatePassword = () => {
    const e: typeof passwordErrors = {};
    if (!newPassword) e.newPassword = "New password is required";
    else if (newPassword.length < 8) e.newPassword = "Password must be at least 8 characters";
    else if (!/[a-zA-Z]/.test(newPassword)) e.newPassword = "Password must contain at least one letter";
    else if (!/[0-9]/.test(newPassword)) e.newPassword = "Password must contain at least one number";
    if (!confirmPassword) e.confirmPassword = "Please confirm your password";
    else if (newPassword !== confirmPassword) e.confirmPassword = "Passwords do not match";
    setPasswordErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleVerify = async () => {
    if (!validateVerify()) return;
    setLoading(true);
    try {
      // Check if account exists by attempting a dry-run — we just move to step 2
      // The actual verification happens on reset to prevent enumeration
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setStep("reset");
    } catch {
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async () => {
    if (!validatePassword()) return;
    setLoading(true);
    try {
      const res = await fetch(`${BASE_URL}/auth/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: username.trim().toLowerCase(),
          email: email.trim().toLowerCase(),
          new_password: newPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        if (res.status === 400 && data.error?.includes("No account")) {
          // Account not found — go back to verify step
          setStep("verify");
          setVerifyErrors({ email: "No account found with this username and email combination" });
        } else {
          Alert.alert("Reset Failed", data.error || "Please try again.");
        }
        return;
      }
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setStep("done");
    } catch {
      Alert.alert("Network Error", "Could not connect to the server. Check your internet connection.");
    } finally {
      setLoading(false);
    }
  };

  const topPad = insets.top + (Platform.OS === "web" ? 67 : 0);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <LinearGradient
        colors={[colors.primary + "30", colors.background]}
        style={styles.gradient}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 0.4 }}
      />

      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.kav}>
        <ScrollView
          contentContainerStyle={[
            styles.scroll,
            { paddingTop: topPad + 16, paddingBottom: insets.bottom + 24 },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Back button */}
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
            <Feather name="arrow-left" size={20} color={colors.foreground} />
            <Text style={[styles.backText, { color: colors.foreground }]}>Back to Sign In</Text>
          </TouchableOpacity>

          {/* Icon + title */}
          <View style={styles.header}>
            <View style={[styles.iconWrap, { backgroundColor: colors.primary + "18" }]}>
              <Feather name="unlock" size={28} color={colors.primary} />
            </View>
            <Text style={[styles.title, { color: colors.foreground }]}>Reset Password</Text>
            <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
              {step === "verify"
                ? "Enter your username and registered email to verify your identity"
                : step === "reset"
                ? "Create a strong new password for your account"
                : "Your password has been reset successfully"}
            </Text>
          </View>

          {/* Step indicator */}
          <StepIndicator current={step} />

          {/* ── Step 1: Verify identity ── */}
          {step === "verify" && (
            <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <View style={styles.cardHeader}>
                <View style={[styles.stepBadge, { backgroundColor: colors.primary }]}>
                  <Text style={styles.stepBadgeText}>1</Text>
                </View>
                <Text style={[styles.cardTitle, { color: colors.foreground }]}>Verify Your Identity</Text>
              </View>

              <FormInput
                label="Username"
                icon="user"
                placeholder="Your account username"
                value={username}
                onChangeText={(t) => { setUsername(t); setVerifyErrors((e) => ({ ...e, username: undefined })); }}
                autoCapitalize="none"
                autoCorrect={false}
                error={verifyErrors.username}
              />
              <FormInput
                label="Registered Email"
                icon="mail"
                placeholder="Email address on your account"
                value={email}
                onChangeText={(t) => { setEmail(t); setVerifyErrors((e) => ({ ...e, email: undefined })); }}
                autoCapitalize="none"
                keyboardType="email-address"
                error={verifyErrors.email}
              />

              <View style={[styles.infoBox, { backgroundColor: colors.muted, borderColor: colors.border }]}>
                <Feather name="info" size={14} color={colors.mutedForeground} />
                <Text style={[styles.infoText, { color: colors.mutedForeground }]}>
                  Both your username and the email you registered with must match to proceed.
                </Text>
              </View>

              <PrimaryButton label="Continue" loading={loading} onPress={handleVerify} />
            </View>
          )}

          {/* ── Step 2: New password ── */}
          {step === "reset" && (
            <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <View style={styles.cardHeader}>
                <View style={[styles.stepBadge, { backgroundColor: colors.primary }]}>
                  <Text style={styles.stepBadgeText}>2</Text>
                </View>
                <Text style={[styles.cardTitle, { color: colors.foreground }]}>Set New Password</Text>
              </View>

              <View style={[styles.accountBadge, { backgroundColor: colors.primary + "12", borderColor: colors.primary + "30" }]}>
                <Feather name="user" size={13} color={colors.primary} />
                <Text style={[styles.accountBadgeText, { color: colors.primary }]}>
                  Resetting password for @{username.toLowerCase()}
                </Text>
              </View>

              <FormInput
                label="New Password"
                icon="lock"
                placeholder="Min 8 chars, include letters + numbers"
                value={newPassword}
                onChangeText={(t) => { setNewPassword(t); setPasswordErrors((e) => ({ ...e, newPassword: undefined })); }}
                isPassword
                error={passwordErrors.newPassword}
              />
              <FormInput
                label="Confirm New Password"
                icon="lock"
                placeholder="Repeat your new password"
                value={confirmPassword}
                onChangeText={(t) => { setConfirmPassword(t); setPasswordErrors((e) => ({ ...e, confirmPassword: undefined })); }}
                isPassword
                error={passwordErrors.confirmPassword}
              />

              {/* Password strength indicator */}
              <PasswordStrength password={newPassword} colors={colors} />

              <PrimaryButton label={loading ? "Resetting…" : "Reset Password"} loading={loading} onPress={handleReset} />

              <TouchableOpacity style={styles.backStepBtn} onPress={() => setStep("verify")}>
                <Feather name="arrow-left" size={14} color={colors.mutedForeground} />
                <Text style={[styles.backStepText, { color: colors.mutedForeground }]}>Change username/email</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* ── Step 3: Success ── */}
          {step === "done" && (
            <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <View style={styles.successContent}>
                <View style={[styles.successIcon, { backgroundColor: colors.success + "18" }]}>
                  <Feather name="check-circle" size={40} color={colors.success} />
                </View>
                <Text style={[styles.successTitle, { color: colors.foreground }]}>Password Reset!</Text>
                <Text style={[styles.successText, { color: colors.mutedForeground }]}>
                  Your password has been updated successfully. You can now sign in with your new password.
                </Text>
                <View style={[styles.successBadge, { backgroundColor: colors.success + "12" }]}>
                  <Feather name="shield" size={14} color={colors.success} />
                  <Text style={[styles.successBadgeText, { color: colors.success }]}>
                    Account secured
                  </Text>
                </View>
              </View>
              <PrimaryButton
                label="Sign In Now"
                onPress={() => {
                  router.replace("/auth/login");
                }}
              />
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

function PasswordStrength({ password, colors }: { password: string; colors: any }) {
  if (!password) return null;

  const checks = [
    { label: "8+ characters", pass: password.length >= 8 },
    { label: "Contains a letter", pass: /[a-zA-Z]/.test(password) },
    { label: "Contains a number", pass: /[0-9]/.test(password) },
    { label: "16+ characters (strong)", pass: password.length >= 16 },
  ];

  const passed = checks.filter((c) => c.pass).length;
  const strength = passed <= 1 ? "Weak" : passed === 2 ? "Fair" : passed === 3 ? "Good" : "Strong";
  const strengthColor = passed <= 1 ? "#D32F2F" : passed === 2 ? "#F57C00" : passed === 3 ? "#388E3C" : "#1B5E20";

  return (
    <View style={styles.strengthWrap}>
      <View style={styles.strengthHeader}>
        <Text style={[styles.strengthLabel, { color: colors.mutedForeground }]}>Password strength</Text>
        <Text style={[styles.strengthValue, { color: strengthColor }]}>{strength}</Text>
      </View>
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
            <Feather name={c.pass ? "check" : "circle"} size={12} color={c.pass ? colors.success : colors.border} />
            <Text style={[styles.checkText, { color: c.pass ? colors.foreground : colors.mutedForeground }]}>
              {c.label}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  gradient: { position: "absolute", left: 0, right: 0, top: 0, height: 280 },
  kav: { flex: 1 },
  scroll: { flexGrow: 1, paddingHorizontal: 20 },
  backBtn: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 24 },
  backText: { fontSize: 15, fontWeight: "600" },
  header: { alignItems: "center", gap: 8, marginBottom: 28 },
  iconWrap: { width: 70, height: 70, borderRadius: 20, alignItems: "center", justifyContent: "center", marginBottom: 8 },
  title: { fontSize: 26, fontWeight: "800", letterSpacing: -0.5 },
  subtitle: { fontSize: 14, textAlign: "center", lineHeight: 20 },
  stepRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", marginBottom: 24, gap: 0 },
  stepDot: { width: 28, height: 28, borderRadius: 14, borderWidth: 2, alignItems: "center", justifyContent: "center" },
  stepNum: { fontSize: 12, fontWeight: "700" },
  stepLine: { flex: 1, height: 2, maxWidth: 60 },
  card: { borderRadius: 20, borderWidth: 1, padding: 22, gap: 0 },
  cardHeader: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 18 },
  stepBadge: { width: 26, height: 26, borderRadius: 13, alignItems: "center", justifyContent: "center" },
  stepBadgeText: { color: "#fff", fontSize: 13, fontWeight: "700" },
  cardTitle: { fontSize: 17, fontWeight: "700" },
  infoBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    marginTop: 4,
    marginBottom: 16,
  },
  infoText: { flex: 1, fontSize: 12, lineHeight: 18 },
  accountBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 16,
  },
  accountBadgeText: { fontSize: 13, fontWeight: "600" },
  backStepBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, marginTop: 14 },
  backStepText: { fontSize: 13 },
  strengthWrap: { marginTop: 2, marginBottom: 14, gap: 6 },
  strengthHeader: { flexDirection: "row", justifyContent: "space-between" },
  strengthLabel: { fontSize: 12 },
  strengthValue: { fontSize: 12, fontWeight: "700" },
  strengthBar: { flexDirection: "row", gap: 4 },
  strengthSegment: { flex: 1, height: 4, borderRadius: 2 },
  checkList: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 4 },
  checkItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  checkText: { fontSize: 11 },
  successContent: { alignItems: "center", gap: 12, marginBottom: 24 },
  successIcon: { width: 80, height: 80, borderRadius: 40, alignItems: "center", justifyContent: "center" },
  successTitle: { fontSize: 22, fontWeight: "800" },
  successText: { fontSize: 14, textAlign: "center", lineHeight: 20 },
  successBadge: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20 },
  successBadgeText: { fontSize: 13, fontWeight: "600" },
});
