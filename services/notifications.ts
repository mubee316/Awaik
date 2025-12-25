import type { Alarm } from '@/types/alarm';
import * as Notifications from 'expo-notifications';

// Configure notification handler
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function requestNotificationPermissions(): Promise<boolean> {
  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  return finalStatus === 'granted';
}

export async function scheduleAlarmNotification(alarm: Alarm): Promise<string | null> {
  try {
    const hasPermission = await requestNotificationPermissions();
    if (!hasPermission) {
      console.warn('Notification permissions not granted');
      return null;
    }

    // Cancel any existing notification for this alarm
    await cancelAlarmNotification(alarm.id);

    const [hours, minutes] = alarm.time.split(':').map(Number);

    // Create trigger based on alarm configuration
    let trigger: Notifications.NotificationTriggerInput;

    if (alarm.daysOfWeek.length > 0) {
      // Repeating alarm - schedule for each day
      // For simplicity, schedule the next occurrence
      const now = new Date();
      const alarmDate = new Date();
      alarmDate.setHours(hours, minutes, 0, 0);

      // Find the next day this alarm should ring
      let daysUntilAlarm = 0;
      const currentDay = now.getDay();
      
      for (let i = 0; i <= 7; i++) {
        const checkDay = (currentDay + i) % 7;
        if (alarm.daysOfWeek.includes(checkDay)) {
          if (i === 0 && alarmDate <= now) {
            continue; // Skip today if time has passed
          }
          daysUntilAlarm = i;
          break;
        }
      }

      alarmDate.setDate(alarmDate.getDate() + daysUntilAlarm);
      
      trigger = {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: alarmDate,
      };
    } else {
      // One-time alarm
      const alarmDate = new Date();
      alarmDate.setHours(hours, minutes, 0, 0);

      // If time has passed today, schedule for tomorrow
      if (alarmDate <= new Date()) {
        alarmDate.setDate(alarmDate.getDate() + 1);
      }

      trigger = {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: alarmDate,
      };
    }

    const notificationId = await Notifications.scheduleNotificationAsync({
      content: {
        title: '⏰ ' + (alarm.label || 'Alarm'),
        body: 'Time to wake up! Complete the challenge to dismiss.',
        data: { alarmId: alarm.id },
        sound: true,
        priority: 'max',
        categoryIdentifier: 'alarm',
      },
      trigger,
      identifier: alarm.id,
    });

    return notificationId;
  } catch (error) {
    console.error('Failed to schedule alarm notification:', error);
    return null;
  }
}

export async function scheduleSnoozeNotification(
  alarmId: string, 
  label: string,
  snoozeDurationMinutes: number
): Promise<string | null> {
  try {
    const snoozeDate = new Date();
    snoozeDate.setMinutes(snoozeDate.getMinutes() + snoozeDurationMinutes);

    const notificationId = await Notifications.scheduleNotificationAsync({
      content: {
        title: '⏰ ' + (label || 'Alarm') + ' (Snoozed)',
        body: 'Time to wake up! Complete the challenge to dismiss.',
        data: { alarmId },
        sound: true,
        priority: 'max',
        categoryIdentifier: 'alarm',
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: snoozeDate,
      },
      identifier: `${alarmId}-snooze`,
    });

    return notificationId;
  } catch (error) {
    console.error('Failed to schedule snooze notification:', error);
    return null;
  }
}

export async function cancelAlarmNotification(alarmId: string): Promise<void> {
  try {
    await Notifications.cancelScheduledNotificationAsync(alarmId);
  } catch (error) {
    console.error('Failed to cancel alarm notification:', error);
  }
}

export async function cancelAllAlarmNotifications(): Promise<void> {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch (error) {
    console.error('Failed to cancel all notifications:', error);
  }
}

export async function getScheduledNotifications() {
  return Notifications.getAllScheduledNotificationsAsync();
}

// Add notification response listener
export function addNotificationResponseListener(
  callback: (response: Notifications.NotificationResponse) => void
) {
  return Notifications.addNotificationResponseReceivedListener(callback);
}

// Add notification received listener (when app is in foreground)
export function addNotificationReceivedListener(
  callback: (notification: Notifications.Notification) => void
) {
  return Notifications.addNotificationReceivedListener(callback);
}
