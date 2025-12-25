import type { Alarm } from '@/types/alarm';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';

const ALARMS_STORAGE_KEY = '@alarms';

export function useAlarms() {
  const [alarms, setAlarms] = useState<Alarm[]>([]);
  const [loading, setLoading] = useState(true);

  // Load alarms from storage
  const loadAlarms = useCallback(async () => {
    try {
      const stored = await AsyncStorage.getItem(ALARMS_STORAGE_KEY);
      if (stored) {
        setAlarms(JSON.parse(stored));
      }
    } catch (error) {
      console.error('Failed to load alarms:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  // Save alarms to storage
  const saveAlarms = useCallback(async (newAlarms: Alarm[]) => {
    try {
      await AsyncStorage.setItem(ALARMS_STORAGE_KEY, JSON.stringify(newAlarms));
      setAlarms(newAlarms);
    } catch (error) {
      console.error('Failed to save alarms:', error);
    }
  }, []);

  // Create a new alarm
  const createAlarm = useCallback(async (alarmData: Partial<Alarm>): Promise<Alarm> => {
    const now = new Date().toISOString();
    const newAlarm: Alarm = {
      id: Date.now().toString(),
      time: alarmData.time || '07:00',
      label: alarmData.label || 'Alarm',
      enabled: alarmData.enabled ?? true,
      sound: alarmData.sound || 'rooster',
      challengeType: alarmData.challengeType || 'math',
      challengeDifficulty: alarmData.challengeDifficulty || 'easy',
      daysOfWeek: alarmData.daysOfWeek || [],
      snoozeCount: 0,
      maxSnoozes: alarmData.maxSnoozes ?? 3,
      createdAt: now,
      updatedAt: now,
    };
    
    const newAlarms = [...alarms, newAlarm];
    await saveAlarms(newAlarms);
    return newAlarm;
  }, [alarms, saveAlarms]);

  // Update an existing alarm
  const updateAlarm = useCallback(async (id: string, updates: Partial<Alarm>): Promise<Alarm | null> => {
    const index = alarms.findIndex(a => a.id === id);
    if (index === -1) return null;

    const updatedAlarm: Alarm = {
      ...alarms[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    const newAlarms = [...alarms];
    newAlarms[index] = updatedAlarm;
    await saveAlarms(newAlarms);
    return updatedAlarm;
  }, [alarms, saveAlarms]);

  // Delete an alarm
  const deleteAlarm = useCallback(async (id: string): Promise<boolean> => {
    const newAlarms = alarms.filter(a => a.id !== id);
    if (newAlarms.length === alarms.length) return false;
    
    await saveAlarms(newAlarms);
    return true;
  }, [alarms, saveAlarms]);

  // Toggle alarm enabled state
  const toggleAlarm = useCallback(async (id: string): Promise<Alarm | null> => {
    const alarm = alarms.find(a => a.id === id);
    if (!alarm) return null;
    
    return updateAlarm(id, { enabled: !alarm.enabled });
  }, [alarms, updateAlarm]);

  // Get a single alarm by ID
  const getAlarm = useCallback((id: string): Alarm | undefined => {
    return alarms.find(a => a.id === id);
  }, [alarms]);

  // Reset snooze count for an alarm
  const resetSnooze = useCallback(async (id: string): Promise<void> => {
    await updateAlarm(id, { snoozeCount: 0 });
  }, [updateAlarm]);

  // Increment snooze count
  const incrementSnooze = useCallback(async (id: string): Promise<boolean> => {
    const alarm = alarms.find(a => a.id === id);
    if (!alarm) return false;
    
    if (alarm.snoozeCount >= alarm.maxSnoozes) {
      return false; // No more snoozes allowed
    }
    
    await updateAlarm(id, { snoozeCount: alarm.snoozeCount + 1 });
    return true;
  }, [alarms, updateAlarm]);

  // Load alarms on mount
  useEffect(() => {
    loadAlarms();
  }, [loadAlarms]);

  return {
    alarms,
    loading,
    createAlarm,
    updateAlarm,
    deleteAlarm,
    toggleAlarm,
    getAlarm,
    resetSnooze,
    incrementSnooze,
    refreshAlarms: loadAlarms,
  };
}
