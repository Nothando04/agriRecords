import { Feather } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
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
import { useApi } from "@/hooks/useApi";
import { useColors } from "@/hooks/useColors";

type RecordType = "planting" | "fertilizer" | "pesticide" | "harvest";

export default function AddRecordScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { type } = useLocalSearchParams<{ type: RecordType }>();
  const { request } = useApi();
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({
    crop_type: "",
    planting_date: new Date().toISOString().split("T")[0],
    field_location: "",
    fertilizer_type: "",
    quantity_kg: "",
    application_date: new Date().toISOString().split("T")[0],
    crop_applied_to: "",
    pesticide_type: "",
    target_pest: "",
    quantity_used: "",
    harvest_date: new Date().toISOString().split("T")[0],
    quality_rating: "",
    notes: "",
  });

  const set = (k: keyof typeof form) => (v: string) => setForm((p) => ({ ...p, [k]: v }));

  const validate = () => {
    if (type === "planting" && (!form.crop_type || !form.planting_date)) {
      Alert.alert("Validation", "Crop type and planting date are required");
      return false;
    }
    if (type === "fertilizer" && (!form.fertilizer_type || !form.quantity_kg || !form.application_date)) {
      Alert.alert("Validation", "Fertilizer type, quantity, and date are required");
      return false;
    }
    if (type === "pesticide" && (!form.pesticide_type || !form.application_date)) {
      Alert.alert("Validation", "Pesticide type and date are required");
      return false;
    }
    if (type === "harvest" && (!form.crop_type || !form.quantity_kg || !form.harvest_date)) {
      Alert.alert("Validation", "Crop type, quantity, and harvest date are required");
      return false;
    }
    return true;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setLoading(true);
    try {
      let body: Record<string, unknown> = {};
      if (type === "planting") {
        body = { crop_type: form.crop_type, planting_date: form.planting_date, field_location: form.field_location || undefined, notes: form.notes || undefined };
      } else if (type === "fertilizer") {
        body = { fertilizer_type: form.fertilizer_type, quantity_kg: parseFloat(form.quantity_kg), application_date: form.application_date, crop_applied_to: form.crop_applied_to || undefined, notes: form.notes || undefined };
      } else if (type === "pesticide") {
        body = { pesticide_type: form.pesticide_type, application_date: form.application_date, target_pest: form.target_pest || undefined, quantity_used: form.quantity_used ? parseFloat(form.quantity_used) : undefined, notes: form.notes || undefined };
      } else if (type === "harvest") {
        body = { crop_type: form.crop_type, harvest_date: form.harvest_date, quantity_kg: parseFloat(form.quantity_kg), quality_rating: form.quality_rating ? parseInt(form.quality_rating) : undefined, notes: form.notes || undefined };
      }
      await request(`/farmers/${type}`, { method: "POST", body: JSON.stringify(body) });
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.back();
    } catch (err: unknown) {
      Alert.alert("Error", err instanceof Error ? err.message : "Failed to save record");
    } finally {
      setLoading(false);
    }
  };

  const typeLabel: Record<string, string> = { planting: "Planting", fertilizer: "Fertilizer", pesticide: "Pesticide", harvest: "Harvest" };
  const typeColor: Record<string, string> = { planting: colors.success, fertilizer: colors.info, pesticide: colors.warning, harvest: colors.primary };
  const typeIcon: Record<string, keyof typeof Feather.glyphMap> = { planting: "sun", fertilizer: "droplet", pesticide: "shield", harvest: "package" };

  const color = typeColor[type] || colors.primary;
  const topPad = insets.top + (Platform.OS === "web" ? 67 : 0);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 16, backgroundColor: colors.background, borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => router.back()}>
          <Feather name="arrow-left" size={24} color={colors.foreground} />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <View style={[styles.iconWrap, { backgroundColor: color + "18" }]}>
            <Feather name={typeIcon[type] || "file-text"} size={18} color={color} />
          </View>
          <Text style={[styles.headerTitle, { color: colors.foreground }]}>
            Add {typeLabel[type] || "Record"}
          </Text>
        </View>
        <View style={{ width: 24 }} />
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
        <ScrollView
          contentContainerStyle={[
            styles.scroll,
            { paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 40) },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
            {type === "planting" && (
              <>
                <FormInput label="Crop Type *" icon="sun" placeholder="e.g. Maize, Tomato" value={form.crop_type} onChangeText={set("crop_type")} />
                <FormInput label="Planting Date *" icon="calendar" placeholder="YYYY-MM-DD" value={form.planting_date} onChangeText={set("planting_date")} />
                <FormInput label="Field Location" icon="map-pin" placeholder="e.g. North Field" value={form.field_location} onChangeText={set("field_location")} />
              </>
            )}
            {type === "fertilizer" && (
              <>
                <FormInput label="Fertilizer Type *" icon="droplet" placeholder="e.g. NPK 3:2:1" value={form.fertilizer_type} onChangeText={set("fertilizer_type")} />
                <FormInput label="Quantity (kg) *" icon="package" placeholder="e.g. 25.5" value={form.quantity_kg} onChangeText={set("quantity_kg")} keyboardType="decimal-pad" />
                <FormInput label="Application Date *" icon="calendar" placeholder="YYYY-MM-DD" value={form.application_date} onChangeText={set("application_date")} />
                <FormInput label="Applied to Crop" icon="sun" placeholder="e.g. Maize" value={form.crop_applied_to} onChangeText={set("crop_applied_to")} />
              </>
            )}
            {type === "pesticide" && (
              <>
                <FormInput label="Pesticide Type *" icon="shield" placeholder="e.g. Chlorpyrifos" value={form.pesticide_type} onChangeText={set("pesticide_type")} />
                <FormInput label="Application Date *" icon="calendar" placeholder="YYYY-MM-DD" value={form.application_date} onChangeText={set("application_date")} />
                <FormInput label="Target Pest" icon="alert-triangle" placeholder="e.g. Aphids" value={form.target_pest} onChangeText={set("target_pest")} />
                <FormInput label="Quantity Used (kg/L)" icon="package" placeholder="e.g. 5.0" value={form.quantity_used} onChangeText={set("quantity_used")} keyboardType="decimal-pad" />
              </>
            )}
            {type === "harvest" && (
              <>
                <FormInput label="Crop Type *" icon="sun" placeholder="e.g. Maize" value={form.crop_type} onChangeText={set("crop_type")} />
                <FormInput label="Harvest Date *" icon="calendar" placeholder="YYYY-MM-DD" value={form.harvest_date} onChangeText={set("harvest_date")} />
                <FormInput label="Quantity (kg) *" icon="package" placeholder="e.g. 500" value={form.quantity_kg} onChangeText={set("quantity_kg")} keyboardType="decimal-pad" />
                <FormInput label="Quality Rating (1-5)" icon="star" placeholder="e.g. 4" value={form.quality_rating} onChangeText={set("quality_rating")} keyboardType="number-pad" maxLength={1} />
              </>
            )}
            <FormInput label="Notes" icon="file-text" placeholder="Additional notes..." value={form.notes} onChangeText={set("notes")} multiline numberOfLines={3} />

            <PrimaryButton label={`Save ${typeLabel[type] || "Record"}`} loading={loading} onPress={handleSubmit} />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, paddingBottom: 16, borderBottomWidth: 1 },
  headerCenter: { flexDirection: "row", alignItems: "center", gap: 10 },
  headerTitle: { fontSize: 18, fontWeight: "700" },
  iconWrap: { width: 32, height: 32, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  scroll: { padding: 20 },
  card: { borderRadius: 20, borderWidth: 1, padding: 20 },
});
