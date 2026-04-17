import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { Link, useRouter } from "expo-router";
import * as Haptics from "expo-haptics";
import * as LocalAuthentication from "expo-local-authentication";
import React, { useEffect, useState } from "react";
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
import { secureGet } from "@/services/secureStorage";

export default function LoginScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { login } = useAuth();
  const router = useRouter();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const [biometricType, setBiometricType] = useState<"face" | "fingerprint" | null>(null);
  const [errors, setErrors] = useState<{ username?: string; password?: string }>({});

  useEffect(() => {
    if (Platform.OS === "web") return;
    (async () => {
      const hasHW = await LocalAuthentication.hasHardwareAsync();
      const enrolled = await LocalAuthentication.isEnrolledAsync();
      if (hasHW && enrolled) {
        setBiometricAvailable(true);
        const types = await LocalAuthentication.supportedAuthenticationTypesAsync();
        if (types.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION)) {
          setBiometricType("face");
        } else {
          setBiometricType("fingerprint");
        }
      }
    })();
  }, []);

  const validate = () => {
    const e: typeof errors = {};
    if (!username.trim()) e.username = "Username is required";
    if (!password) e.password = "Password is required";
    if (password && password.length < 8) e.password = "Password must be at least 8 characters";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleLogin = async () => {
    if (!validate()) return;
    setLoading(true);
    try {
      await login(username.trim(), password);
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.replace("/(tabs)/dashboard");
    } catch (err: unknown) {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert("Login Failed", err instanceof Error ? err.message : "Please try again");
    } finally {
      setLoading(false);
    }
  };

  const handleBiometricLogin = async () => {
    const storedToken = await secureGet("auth_token");
    const storedUser = await secureGet("auth_user");
    if (!storedToken || !storedUser) {
      Alert.alert("No saved session", "Please sign in with your username and password first.");
      return;
    }

    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: "Verify your identity to access AgriRecords",
      fallbackLabel: "Use password",
      cancelLabel: "Cancel",
      disableDeviceFallback: false,
    });

    if (result.success) {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.replace("/(tabs)/dashboard");
    } else if (result.error !== "user_cancel" && result.error !== "system_cancel") {
      Alert.alert("Authentication Failed", "Could not verify your identity. Please sign in manually.");
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <LinearGradient
        colors={[colors.primary + "40", colors.background]}
        style={styles.gradient}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 0.5 }}
      />
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.kav}
      >
        <ScrollView
          contentContainerStyle={[
            styles.scroll,
            {
              paddingTop: insets.top + (Platform.OS === "web" ? 67 : 20),
              paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 20),
            },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <View style={[styles.logoWrap, { backgroundColor: colors.primary }]}>
              <Feather name="activity" size={32} color="#fff" />
            </View>
            <Text style={[styles.appName, { color: colors.foreground }]}>AgriRecords</Text>
            <Text style={[styles.tagline, { color: colors.mutedForeground }]}>
              Farm management made simple
            </Text>
          </View>

          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.title, { color: colors.foreground }]}>Welcome back</Text>
            <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
              Sign in to your farm account
            </Text>

            <FormInput
              label="Username"
              icon="user"
              placeholder="Enter your username"
              value={username}
              onChangeText={(t) => { setUsername(t); setErrors((e) => ({ ...e, username: undefined })); }}
              autoCapitalize="none"
              autoCorrect={false}
              error={errors.username}
            />
            <FormInput
              label="Password"
              icon="lock"
              placeholder="Enter your password (8+ chars)"
              value={password}
              onChangeText={(t) => { setPassword(t); setErrors((e) => ({ ...e, password: undefined })); }}
              isPassword
              error={errors.password}
            />

            <PrimaryButton label="Sign In" loading={loading} onPress={handleLogin} />

            {biometricAvailable && (
              <TouchableOpacity
                style={[styles.biometricBtn, { borderColor: colors.border, backgroundColor: colors.muted }]}
                onPress={handleBiometricLogin}
                activeOpacity={0.75}
              >
                <Feather
                  name={biometricType === "face" ? "camera" : "hexagon"}
                  size={20}
                  color={colors.primary}
                />
                <Text style={[styles.biometricText, { color: colors.foreground }]}>
                  Sign in with {biometricType === "face" ? "Face ID" : "Fingerprint"}
                </Text>
              </TouchableOpacity>
            )}

            <Link href="/auth/forgot-password" asChild>
              <TouchableOpacity style={styles.forgotRow}>
                <Feather name="unlock" size={13} color={colors.primary} />
                <Text style={[styles.forgotText, { color: colors.primary }]}>Forgot your password?</Text>
              </TouchableOpacity>
            </Link>

            <View style={[styles.divider, { backgroundColor: colors.border }]} />

            <Link href="/auth/register" asChild>
              <TouchableOpacity style={styles.linkRow}>
                <Text style={[styles.linkText, { color: colors.mutedForeground }]}>
                  Don't have an account?{" "}
                  <Text style={{ color: colors.primary, fontWeight: "700" }}>Register</Text>
                </Text>
              </TouchableOpacity>
            </Link>
          </View>

          {/* Security badge */}
          <View style={styles.securityRow}>
            <Feather name="shield" size={12} color={colors.mutedForeground} />
            <Text style={[styles.securityText, { color: colors.mutedForeground }]}>
              256-bit encrypted · Auto-locks after 30 min
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  gradient: { position: "absolute", left: 0, right: 0, top: 0, height: 300 },
  kav: { flex: 1 },
  scroll: { flexGrow: 1, justifyContent: "center", paddingHorizontal: 20 },
  header: { alignItems: "center", marginBottom: 32, gap: 8 },
  logoWrap: {
    width: 72,
    height: 72,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  appName: { fontSize: 28, fontWeight: "800", letterSpacing: -0.5 },
  tagline: { fontSize: 14 },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 24,
    gap: 0,
  },
  title: { fontSize: 22, fontWeight: "700", marginBottom: 4 },
  subtitle: { fontSize: 14, marginBottom: 20 },
  biometricBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    marginTop: 12,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
  },
  biometricText: { fontSize: 15, fontWeight: "600" },
  forgotRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, marginTop: 16 },
  forgotText: { fontSize: 14, fontWeight: "600" },
  divider: { height: 1, marginVertical: 16 },
  linkRow: { alignItems: "center" },
  linkText: { fontSize: 14 },
  securityRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    marginTop: 16,
  },
  securityText: { fontSize: 11 },
});
