import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useAlarms } from '@/hooks/use-alarms';
import { useThemeColor } from '@/hooks/use-theme-color';
import { cancelAlarmNotification, scheduleAlarmNotification } from '@/services/notifications';
import type { Alarm } from '@/types/alarm';
import { DAYS_OF_WEEK } from '@/types/alarm';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
    Alert,
    FlatList,
    StyleSheet,
    Switch,
    TouchableOpacity,
    View,
} from 'react-native';

export default function AlarmsScreen() {
  const router = useRouter();
  const { alarms, loading, toggleAlarm, deleteAlarm, refreshAlarms } = useAlarms();
  const textColor = useThemeColor({}, 'text');
  const [nextAlarmText, setNextAlarmText] = useState<string | null>(null);

  // Refresh alarms when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      refreshAlarms();
    }, [refreshAlarms])
  );

  // Calculate time until next alarm
  const getNextAlarmTime = useCallback(() => {
    const enabledAlarms = alarms.filter(a => a.enabled);
    if (enabledAlarms.length === 0) return null;

    const now = new Date();
    let nearestTime: Date | null = null;

    for (const alarm of enabledAlarms) {
      const [hours, minutes] = alarm.time.split(':').map(Number);
      
      if (alarm.daysOfWeek.length === 0) {
        // One-time alarm
        const alarmDate = new Date();
        alarmDate.setHours(hours, minutes, 0, 0);
        if (alarmDate <= now) {
          alarmDate.setDate(alarmDate.getDate() + 1);
        }
        if (!nearestTime || alarmDate < nearestTime) {
          nearestTime = alarmDate;
        }
      } else {
        // Repeating alarm - find next occurrence
        for (let i = 0; i <= 7; i++) {
          const checkDate = new Date(now);
          checkDate.setDate(checkDate.getDate() + i);
          const dayOfWeek = checkDate.getDay();
          
          if (alarm.daysOfWeek.includes(dayOfWeek)) {
            checkDate.setHours(hours, minutes, 0, 0);
            if (checkDate > now) {
              if (!nearestTime || checkDate < nearestTime) {
                nearestTime = checkDate;
              }
              break;
            }
          }
        }
      }
    }

    return nearestTime;
  }, [alarms]);

  const formatTimeUntil = (targetDate: Date): string => {
    const now = new Date();
    const diffMs = targetDate.getTime() - now.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const remainingMins = diffMins % 60;

    if (diffHours === 0) {
      return `${remainingMins}m`;
    } else if (diffHours < 24) {
      return `${diffHours}h ${remainingMins}m`;
    } else {
      const days = Math.floor(diffHours / 24);
      const remainingHours = diffHours % 24;
      return `${days}d ${remainingHours}h`;
    }
  };

  // Update next alarm text every minute
  useEffect(() => {
    const updateNextAlarm = () => {
      const nextTime = getNextAlarmTime();
      if (nextTime) {
        setNextAlarmText(`Alarm in ${formatTimeUntil(nextTime)}`);
      } else {
        setNextAlarmText(null);
      }
    };

    updateNextAlarm();
    const interval = setInterval(updateNextAlarm, 60000); // Update every minute

    return () => clearInterval(interval);
  }, [getNextAlarmTime]);

  const handleToggleAlarm = async (alarm: Alarm) => {
    const updated = await toggleAlarm(alarm.id);
    if (updated) {
      if (updated.enabled) {
        await scheduleAlarmNotification(updated);
      } else {
        await cancelAlarmNotification(alarm.id);
      }
    }
  };

  const handleDeleteAlarm = (alarm: Alarm) => {
    Alert.alert(
      'Delete Alarm',
      `Are you sure you want to delete "${alarm.label}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await cancelAlarmNotification(alarm.id);
            await deleteAlarm(alarm.id);
          },
        },
      ]
    );
  };

  const formatTime = (time: string) => {
    const [hours, minutes] = time.split(':').map(Number);
    const period = hours >= 12 ? 'PM' : 'AM';
    const displayHours = hours % 12 || 12;
    return { time: `${displayHours}:${minutes.toString().padStart(2, '0')}`, period };
  };

  const getDaysDisplay = (days: number[]) => {
    if (days.length === 0) return 'Once';
    if (days.length === 7) return 'Every day';
    if (days.length === 5 && !days.includes(0) && !days.includes(6)) return 'Weekdays';
    if (days.length === 2 && days.includes(0) && days.includes(6)) return 'Weekends';
    return days.map(d => DAYS_OF_WEEK[d]).join(', ');
  };

  const renderAlarmItem = ({ item }: { item: Alarm }) => {
    const { time, period } = formatTime(item.time);
    
    return (
      <TouchableOpacity
        style={styles.alarmItem}
        onPress={() => router.push({ pathname: '/alarm/[id]', params: { id: item.id } } as any)}
        onLongPress={() => handleDeleteAlarm(item)}
        activeOpacity={0.7}
      >
        <View style={styles.alarmContent}>
          <View style={styles.timeRow}>
            <ThemedText style={[styles.time, !item.enabled && styles.dimmed]}>
              {time}
            </ThemedText>
            <ThemedText style={[styles.period, !item.enabled && styles.dimmed]}>
              {period}
            </ThemedText>
          </View>
          <View style={styles.infoRow}>
            <ThemedText style={[styles.label, !item.enabled && styles.dimmed]}>
              {item.label}
            </ThemedText>
            <View style={styles.tagContainer}>
              <ThemedText style={[styles.tag, !item.enabled && styles.dimmed]}>
                {getDaysDisplay(item.daysOfWeek)}
              </ThemedText>
            </View>
          </View>
        </View>
        <Switch
          value={item.enabled}
          onValueChange={() => handleToggleAlarm(item)}
          trackColor={{ false: 'rgba(120,120,128,0.16)', true: 'rgba(52,199,89,0.4)' }}
          thumbColor={item.enabled ? '#34C759' : '#f4f3f4'}
          ios_backgroundColor="rgba(120,120,128,0.16)"
        />
      </TouchableOpacity>
    );
  };

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <View style={styles.emptyIconContainer}>
        <IconSymbol name="alarm" size={48} color={`${textColor}30`} />
      </View>
      <ThemedText style={styles.emptyTitle}>No alarms</ThemedText>
      <ThemedText style={styles.emptySubtitle}>
        Add an alarm to get started
      </ThemedText>
    </View>
  );

  return (
    <ThemedView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <ThemedText style={styles.headerTitle}>Alarm</ThemedText>
        {nextAlarmText && (
          <ThemedText style={styles.nextAlarmText}>{nextAlarmText}</ThemedText>
        )}
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ThemedText style={styles.loadingText}>Loading...</ThemedText>
        </View>
      ) : (
        <FlatList
          data={alarms.sort((a, b) => a.time.localeCompare(b.time))}
          renderItem={renderAlarmItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={[
            styles.listContent,
            alarms.length === 0 && styles.emptyListContent,
          ]}
          ListEmptyComponent={renderEmptyState}
          showsVerticalScrollIndicator={false}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
        />
      )}

      {/* Floating Add Button */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => router.push({ pathname: '/alarm/[id]', params: { id: 'new' } } as any)}
        activeOpacity={0.8}
      >
        <IconSymbol name="plus" size={28} color="#fff" />
      </TouchableOpacity>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingTop: 60,
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  headerTitle: {
    fontSize: 34,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  nextAlarmText: {
    fontSize: 15,
    fontWeight: '400',
    opacity: 0.5,
    marginTop: 4,
  },
  listContent: {
    paddingHorizontal: 24,
    paddingBottom: 100,
  },
  emptyListContent: {
    flex: 1,
    justifyContent: 'center',
  },
  alarmItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 20,
    minHeight: 90,
  },
  alarmContent: {
    flex: 1,
    marginRight: 16,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  time: {
    fontSize: 48,
    fontWeight: '300',
    letterSpacing: -1,
    lineHeight: 56,
  },
  period: {
    fontSize: 20,
    fontWeight: '400',
    marginLeft: 4,
    opacity: 0.6,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  label: {
    fontSize: 15,
    opacity: 0.6,
  },
  tagContainer: {
    marginLeft: 8,
  },
  tag: {
    fontSize: 13,
    opacity: 0.4,
  },
  separator: {
    height: 1,
    backgroundColor: 'rgba(128,128,128,0.1)',
    marginVertical: 8,
  },
  dimmed: {
    opacity: 0.3,
  },
  emptyState: {
    alignItems: 'center',
    paddingHorizontal: 48,
  },
  emptyIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(128,128,128,0.08)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    opacity: 0.8,
  },
  emptySubtitle: {
    fontSize: 15,
    textAlign: 'center',
    opacity: 0.4,
    marginTop: 4,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    opacity: 0.5,
  },
  fab: {
    position: 'absolute',
    bottom: 100,
    right: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#007AFF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
});
