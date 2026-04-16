import React from "react";
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableOpacityProps,
  View,
} from "react-native";
import { useColors } from "@/hooks/useColors";

interface PrimaryButtonProps extends TouchableOpacityProps {
  label: string;
  loading?: boolean;
  variant?: "primary" | "secondary" | "destructive" | "ghost";
}

export function PrimaryButton({
  label,
  loading,
  variant = "primary",
  disabled,
  style,
  ...props
}: PrimaryButtonProps) {
  const colors = useColors();

  const bgMap = {
    primary: colors.primary,
    secondary: colors.secondary,
    destructive: colors.destructive,
    ghost: "transparent",
  };
  const fgMap = {
    primary: colors.primaryForeground,
    secondary: colors.secondaryForeground,
    destructive: colors.destructiveForeground,
    ghost: colors.foreground,
  };

  return (
    <TouchableOpacity
      style={[
        styles.button,
        { backgroundColor: bgMap[variant] },
        variant === "ghost" && { borderWidth: 1.5, borderColor: colors.border },
        (disabled || loading) && { opacity: 0.6 },
        style,
      ]}
      disabled={disabled || loading}
      activeOpacity={0.8}
      {...props}
    >
      {loading ? (
        <ActivityIndicator size="small" color={fgMap[variant]} />
      ) : (
        <Text style={[styles.label, { color: fgMap[variant] }]}>{label}</Text>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 52,
  },
  label: {
    fontSize: 15,
    fontWeight: "700",
    letterSpacing: 0.3,
  },
});
