import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function requestNotificationPermission(): Promise<boolean> {
  if (Platform.OS === "web") return false;

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  if (existingStatus === "granted") return true;

  const { status } = await Notifications.requestPermissionsAsync();
  return status === "granted";
}

export async function scheduleAllReminders() {
  if (Platform.OS === "web") return;

  await Notifications.cancelAllScheduledNotificationsAsync();

  // Morning log reminder — every day at 8 AM
  await Notifications.scheduleNotificationAsync({
    content: {
      title: "Good morning, Farmer!",
      body: "Start your day right — log today's planting or farm activities.",
      data: { screen: "records" },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.CALENDAR,
      hour: 8,
      minute: 0,
      repeats: true,
    },
  });

  // Harvest reminder — every Friday at 3 PM
  await Notifications.scheduleNotificationAsync({
    content: {
      title: "Harvest check-in",
      body: "Don't forget to log any harvests from this week before the weekend.",
      data: { screen: "records" },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.CALENDAR,
      weekday: 6, // Friday (1=Sunday, 7=Saturday)
      hour: 15,
      minute: 0,
      repeats: true,
    },
  });

  // Fertilizer/pesticide reminder — every Monday at 9 AM
  await Notifications.scheduleNotificationAsync({
    content: {
      title: "Weekly farm check",
      body: "Have you applied fertilizer or pesticide this week? Log it now to stay on track.",
      data: { screen: "records" },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.CALENDAR,
      weekday: 2, // Monday
      hour: 9,
      minute: 0,
      repeats: true,
    },
  });

  // AI tip — every Wednesday at noon
  await Notifications.scheduleNotificationAsync({
    content: {
      title: "AgriRecords Tip",
      body: "Ask your AI assistant about optimal crop conditions for this season.",
      data: { screen: "ai" },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.CALENDAR,
      weekday: 4, // Wednesday
      hour: 12,
      minute: 0,
      repeats: true,
    },
  });
}

export async function cancelAllReminders() {
  if (Platform.OS === "web") return;
  await Notifications.cancelAllScheduledNotificationsAsync();
}

export async function sendTestNotification() {
  if (Platform.OS === "web") return;
  await Notifications.scheduleNotificationAsync({
    content: {
      title: "AgriRecords",
      body: "Notifications are working! You will now receive farming reminders.",
      data: { screen: "dashboard" },
    },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 2 },
  });
}

export async function getScheduledCount(): Promise<number> {
  if (Platform.OS === "web") return 0;
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  return scheduled.length;
}
