import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useCallback, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApi } from "@/hooks/useApi";
import { useColors } from "@/hooks/useColors";

interface Message {
  id: string;
  role: "user" | "assistant";
  text: string;
  timestamp: Date;
}

const SUGGESTIONS = [
  "What fertilizer is best for maize?",
  "How do I control aphids organically?",
  "When should I plant tomatoes?",
  "What is a good crop rotation strategy?",
];

export default function AIScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { request } = useApi();
  const flatRef = useRef<FlatList>(null);

  const [messages, setMessages] = useState<Message[]>([
    {
      id: "0",
      role: "assistant",
      text: "Hello! I'm your AgriRecords AI assistant. Ask me anything about farming, crop management, pest control, or your farm data.",
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);

  const genId = () => Date.now().toString() + Math.random().toString(36).substr(2, 9);

  const sendMessage = useCallback(
    async (text: string) => {
      if (!text.trim() || sending) return;
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

      const userMsg: Message = { id: genId(), role: "user", text: text.trim(), timestamp: new Date() };
      setMessages((prev) => [userMsg, ...prev]);
      setInput("");
      setSending(true);

      try {
        const data = await request("/farmers/ai-query", {
          method: "POST",
          body: JSON.stringify({ question: text.trim() }),
        });
        const assistantMsg: Message = {
          id: genId(),
          role: "assistant",
          text: data.response,
          timestamp: new Date(),
        };
        setMessages((prev) => [assistantMsg, ...prev]);
      } catch {
        const errorMsg: Message = {
          id: genId(),
          role: "assistant",
          text: "Sorry, I couldn't process your question. Please try again.",
          timestamp: new Date(),
        };
        setMessages((prev) => [errorMsg, ...prev]);
      } finally {
        setSending(false);
      }
    },
    [request, sending]
  );

  const topPad = insets.top + (Platform.OS === "web" ? 67 : 0);
  const botPad = insets.bottom + (Platform.OS === "web" ? 34 : 0);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 16, backgroundColor: colors.background, borderBottomColor: colors.border }]}>
        <View style={[styles.aiIcon, { backgroundColor: colors.primary }]}>
          <Feather name="cpu" size={20} color="#fff" />
        </View>
        <View>
          <Text style={[styles.headerTitle, { color: colors.foreground }]}>AI Assistant</Text>
          <Text style={[styles.headerSub, { color: colors.mutedForeground }]}>Agricultural expert</Text>
        </View>
      </View>

      <FlatList
        ref={flatRef}
        data={messages}
        inverted
        keyExtractor={(m) => m.id}
        contentContainerStyle={[styles.listContent, { paddingBottom: 12 }]}
        showsVerticalScrollIndicator={false}
        ListFooterComponent={
          messages.length === 1 ? (
            <View style={styles.suggestions}>
              <Text style={[styles.suggestLabel, { color: colors.mutedForeground }]}>Try asking:</Text>
              {SUGGESTIONS.map((s, i) => (
                <TouchableOpacity
                  key={i}
                  style={[styles.suggestion, { backgroundColor: colors.card, borderColor: colors.border }]}
                  onPress={() => sendMessage(s)}
                >
                  <Text style={[styles.suggestionText, { color: colors.primary }]}>{s}</Text>
                </TouchableOpacity>
              ))}
            </View>
          ) : null
        }
        renderItem={({ item }) => (
          <View style={[styles.msgRow, item.role === "user" ? styles.userRow : styles.assistantRow]}>
            {item.role === "assistant" && (
              <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
                <Feather name="cpu" size={12} color="#fff" />
              </View>
            )}
            <View
              style={[
                styles.bubble,
                item.role === "user"
                  ? { backgroundColor: colors.primary }
                  : { backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1 },
              ]}
            >
              <Text style={[styles.bubbleText, { color: item.role === "user" ? "#fff" : colors.foreground }]}>
                {item.text}
              </Text>
              <Text style={[styles.time, { color: item.role === "user" ? "rgba(255,255,255,0.6)" : colors.mutedForeground }]}>
                {item.timestamp.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
              </Text>
            </View>
          </View>
        )}
      />

      {sending && (
        <View style={[styles.typingRow, { borderTopColor: colors.border }]}>
          <ActivityIndicator size="small" color={colors.primary} />
          <Text style={[styles.typingText, { color: colors.mutedForeground }]}>AI is thinking...</Text>
        </View>
      )}

      <View
        style={[
          styles.inputBar,
          { backgroundColor: colors.card, borderTopColor: colors.border, paddingBottom: botPad + 12 },
        ]}
      >
        <TextInput
          style={[styles.textInput, { backgroundColor: colors.background, color: colors.foreground, borderColor: colors.border }]}
          placeholder="Ask anything about farming..."
          placeholderTextColor={colors.mutedForeground}
          value={input}
          onChangeText={setInput}
          multiline
          maxLength={500}
        />
        <TouchableOpacity
          style={[styles.sendBtn, { backgroundColor: input.trim() && !sending ? colors.primary : colors.muted }]}
          onPress={() => sendMessage(input)}
          disabled={!input.trim() || sending}
        >
          <Feather name="send" size={18} color={input.trim() && !sending ? "#fff" : colors.mutedForeground} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 20, paddingBottom: 16, borderBottomWidth: 1 },
  aiIcon: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  headerTitle: { fontSize: 18, fontWeight: "700" },
  headerSub: { fontSize: 12 },
  listContent: { padding: 16, gap: 12 },
  msgRow: { flexDirection: "row", alignItems: "flex-end", gap: 8 },
  userRow: { justifyContent: "flex-end" },
  assistantRow: { justifyContent: "flex-start" },
  avatar: { width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  bubble: { maxWidth: "78%", borderRadius: 16, padding: 12, gap: 4 },
  bubbleText: { fontSize: 14, lineHeight: 20 },
  time: { fontSize: 11, alignSelf: "flex-end" },
  typingRow: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 16, paddingVertical: 8, borderTopWidth: 1 },
  typingText: { fontSize: 13 },
  inputBar: { flexDirection: "row", alignItems: "flex-end", gap: 10, paddingHorizontal: 16, paddingTop: 12, borderTopWidth: 1 },
  textInput: { flex: 1, borderRadius: 20, borderWidth: 1.5, paddingHorizontal: 16, paddingVertical: 10, fontSize: 14, maxHeight: 100 },
  sendBtn: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  suggestions: { gap: 8, marginBottom: 8 },
  suggestLabel: { fontSize: 13, fontWeight: "500", marginBottom: 4 },
  suggestion: { borderRadius: 10, borderWidth: 1, padding: 12 },
  suggestionText: { fontSize: 13, fontWeight: "500" },
});
