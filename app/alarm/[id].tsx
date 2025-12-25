import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useAlarms } from '@/hooks/use-alarms';
import { useThemeColor } from '@/hooks/use-theme-color';
import { scheduleAlarmNotification } from '@/services/notifications';
import {
  ALARM_SOUNDS,
  CHALLENGE_TYPES,
  DAYS_OF_WEEK,
  type AlarmSound,
  type ChallengeType,
} from '@/types/alarm';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Audio } from 'expo-av';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  Platform,
  ScrollView,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

export default function AlarmEditScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { getAlarm, createAlarm, updateAlarm } = useAlarms();
  const isNew = id === 'new';

  const textColor = useThemeColor({}, 'text');
  const borderColor = `${textColor}10`;

  // Form state
  const [time, setTime] = useState(new Date());
  const [label, setLabel] = useState('Alarm');
  const [sound, setSound] = useState<AlarmSound>('rooster');
  const [challengeType, setChallengeType] = useState<ChallengeType>('math');
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('easy');
  const [daysOfWeek, setDaysOfWeek] = useState<number[]>([]);
  const [showTimePicker, setShowTimePicker] = useState(Platform.OS === 'ios');
  const [playingSound, setPlayingSound] = useState<AlarmSound | null>(null);
  
  const soundRef = useRef<Audio.Sound | null>(null);

  // Cleanup sound on unmount
  useEffect(() => {
    return () => {
      if (soundRef.current) {
        soundRef.current.unloadAsync();
      }
    };
  }, []);

  // Load existing alarm data
  useEffect(() => {
    if (!isNew && id) {
      const alarm = getAlarm(id);
      if (alarm) {
        const [hours, minutes] = alarm.time.split(':').map(Number);
        const date = new Date();
        date.setHours(hours, minutes, 0, 0);
        setTime(date);
        setLabel(alarm.label);
        setSound(alarm.sound);
        setChallengeType(alarm.challengeType);
        setDifficulty(alarm.challengeDifficulty);
        setDaysOfWeek(alarm.daysOfWeek);
      }
    }
  }, [id, isNew, getAlarm]);

  const previewSound = async (soundKey: AlarmSound) => {
    try {
      // Stop current sound if playing
      if (soundRef.current) {
        await soundRef.current.stopAsync();
        await soundRef.current.unloadAsync();
        soundRef.current = null;
      }

      // If clicking the same sound that's playing, just stop it
      if (playingSound === soundKey) {
        setPlayingSound(null);
        return;
      }

      setPlayingSound(soundKey);
      setSound(soundKey);

      const soundUrl = ALARM_SOUNDS[soundKey].url;
      const { sound: audioSound } = await Audio.Sound.createAsync({ uri: soundUrl });
      soundRef.current = audioSound;

      // Stop after 3 seconds preview
      await audioSound.playAsync();
      setTimeout(async () => {
        if (soundRef.current) {
          await soundRef.current.stopAsync();
          setPlayingSound(null);
        }
      }, 3000);

    } catch (error) {
      console.error('Error playing sound:', error);
      setPlayingSound(null);
    }
  };

  const handleTimeChange = (_: any, selectedDate?: Date) => {
    if (Platform.OS === 'android') {
      setShowTimePicker(false);
    }
    if (selectedDate) {
      setTime(selectedDate);
    }
  };

  const toggleDay = (day: number) => {
    if (daysOfWeek.includes(day)) {
      setDaysOfWeek(daysOfWeek.filter(d => d !== day));
    } else {
      setDaysOfWeek([...daysOfWeek, day].sort());
    }
  };

  const handleSave = async () => {
    // Stop any playing sound before saving
    if (soundRef.current) {
      await soundRef.current.stopAsync();
      await soundRef.current.unloadAsync();
    }
    
    const timeString = `${time.getHours().toString().padStart(2, '0')}:${time.getMinutes().toString().padStart(2, '0')}`;
    
    const alarmData = {
      time: timeString,
      label,
      sound,
      challengeType,
      challengeDifficulty: difficulty,
      daysOfWeek,
      enabled: true,
    };

    let savedAlarm;
    if (isNew) {
      savedAlarm = await createAlarm(alarmData);
    } else {
      savedAlarm = await updateAlarm(id, alarmData);
    }

    if (savedAlarm) {
      await scheduleAlarmNotification(savedAlarm);
    }

    router.back();
  };

  const formatTimeDisplay = () => {
    const hours = time.getHours();
    const minutes = time.getMinutes();
    const period = hours >= 12 ? 'PM' : 'AM';
    const displayHours = hours % 12 || 12;
    return `${displayHours}:${minutes.toString().padStart(2, '0')} ${period}`;
  };

  return (
    <ThemedView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.headerBtn}>
          <ThemedText style={styles.cancelText}>Cancel</ThemedText>
        </TouchableOpacity>
        <TouchableOpacity onPress={handleSave} style={styles.headerBtn}>
          <ThemedText style={styles.saveText}>Save</ThemedText>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Large Time Display */}
        <View style={styles.timeSection}>
          {Platform.OS === 'android' && !showTimePicker ? (
            <TouchableOpacity onPress={() => setShowTimePicker(true)}>
              <ThemedText style={styles.timeDisplay}>
                {formatTimeDisplay()}
              </ThemedText>
            </TouchableOpacity>
          ) : (
            <DateTimePicker
              value={time}
              mode="time"
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              onChange={handleTimeChange}
              style={styles.timePicker}
            />
          )}
        </View>

        {/* Label Input */}
        <View style={[styles.section, { borderColor }]}>
          <View style={styles.row}>
            <ThemedText style={styles.rowLabel}>Label</ThemedText>
            <TextInput
              style={[styles.rowInput, { color: textColor }]}
              value={label}
              onChangeText={setLabel}
              placeholder="Alarm"
              placeholderTextColor={`${textColor}30`}
              textAlign="right"
            />
          </View>
        </View>

        {/* Repeat Days */}
        <ThemedText style={styles.sectionHeader}>REPEAT</ThemedText>
        <View style={[styles.section, { borderColor }]}>
          <View style={styles.daysRow}>
            {DAYS_OF_WEEK.map((day, index) => (
              <TouchableOpacity
                key={day}
                style={[
                  styles.dayBtn,
                  daysOfWeek.includes(index) && styles.dayBtnActive,
                ]}
                onPress={() => toggleDay(index)}
              >
                <ThemedText
                  style={[
                    styles.dayText,
                    daysOfWeek.includes(index) && styles.dayTextActive,
                  ]}
                >
                  {day.charAt(0)}
                </ThemedText>
              </TouchableOpacity>
            ))}
          </View>
          <ThemedText style={styles.repeatLabel}>
            {daysOfWeek.length === 0
              ? 'Once'
              : daysOfWeek.length === 7
              ? 'Every day'
              : daysOfWeek.length === 5 && !daysOfWeek.includes(0) && !daysOfWeek.includes(6)
              ? 'Weekdays'
              : daysOfWeek.map((d) => DAYS_OF_WEEK[d]).join(', ')}
          </ThemedText>
        </View>

        {/* Sound Selection - Updated with preview */}
        <ThemedText style={styles.sectionHeader}>SOUND (tap to preview)</ThemedText>
        <View style={[styles.section, { borderColor }]}>
          {(Object.keys(ALARM_SOUNDS) as AlarmSound[]).map((soundKey, index, arr) => (
            <TouchableOpacity
              key={soundKey}
              style={[
                styles.optionRow,
                index < arr.length - 1 && { borderBottomWidth: 1, borderBottomColor: borderColor },
              ]}
              onPress={() => previewSound(soundKey)}
            >
              <View style={styles.optionLeft}>
                <ThemedText style={styles.optionEmoji}>
                  {soundKey === 'rooster' ? '🐓' :
                   soundKey === 'submarine' ? '🚢' :
                   soundKey === 'alien' ? '👽' :
                   soundKey === 'foghorn' ? '📯' :
                   soundKey === 'cartoon' ? '🎪' : '🚨'}
                </ThemedText>
                <View style={styles.soundInfo}>
                  <ThemedText style={styles.optionLabel}>{ALARM_SOUNDS[soundKey].name}</ThemedText>
                  {playingSound === soundKey && (
                    <ThemedText style={styles.playingText}>Playing...</ThemedText>
                  )}
                </View>
              </View>
              {sound === soundKey && (
                <IconSymbol name="checkmark" size={20} color="#34C759" />
              )}
            </TouchableOpacity>
          ))}
        </View>

        {/* Challenge Selection */}
        <ThemedText style={styles.sectionHeader}>WAKE-UP CHALLENGE</ThemedText>
        <View style={[styles.section, { borderColor }]}>
          {(Object.keys(CHALLENGE_TYPES) as ChallengeType[]).map((challengeKey, index, arr) => (
            <TouchableOpacity
              key={challengeKey}
              style={[
                styles.optionRow,
                index < arr.length - 1 && { borderBottomWidth: 1, borderBottomColor: borderColor },
              ]}
              onPress={() => setChallengeType(challengeKey)}
            >
              <View style={styles.optionLeft}>
                <ThemedText style={styles.optionEmoji}>
                  {challengeKey === 'math' ? '🧮' :
                   challengeKey === 'memory' ? '🧠' :
                   challengeKey === 'shake' ? '📱' : '⌨️'}
                </ThemedText>
                <View>
                  <ThemedText style={styles.optionLabel}>
                    {CHALLENGE_TYPES[challengeKey].name}
                  </ThemedText>
                  <ThemedText style={styles.optionDesc}>
                    {CHALLENGE_TYPES[challengeKey].description}
                  </ThemedText>
                </View>
              </View>
              {challengeType === challengeKey && (
                <IconSymbol name="checkmark" size={20} color="#34C759" />
              )}
            </TouchableOpacity>
          ))}
        </View>

        {/* Difficulty */}
        <ThemedText style={styles.sectionHeader}>DIFFICULTY</ThemedText>
        <View style={[styles.section, { borderColor }]}>
          <View style={styles.difficultyRow}>
            {(['easy', 'medium', 'hard'] as const).map((level) => (
              <TouchableOpacity
                key={level}
                style={[
                  styles.difficultyBtn,
                  difficulty === level && styles.difficultyBtnActive,
                ]}
                onPress={() => setDifficulty(level)}
              >
                <ThemedText
                  style={[
                    styles.difficultyText,
                    difficulty === level && styles.difficultyTextActive,
                  ]}
                >
                  {level.charAt(0).toUpperCase() + level.slice(1)}
                </ThemedText>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.bottomPadding} />
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 12,
  },
  headerBtn: {
    padding: 8,
  },
  cancelText: {
    fontSize: 17,
    opacity: 0.6,
  },
  saveText: {
    fontSize: 17,
    fontWeight: '600',
    color: '#007AFF',
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
  },
  timeSection: {
    alignItems: 'center',
    paddingVertical: 30,
    minHeight: 200,
  },
  timeDisplay: {
    fontSize: 72,
    fontWeight: '200',
    letterSpacing: -3,
    lineHeight: 85,
  },
  timePicker: {
    height: 200,
    width: '100%',
  },
  sectionHeader: {
    fontSize: 13,
    fontWeight: '500',
    opacity: 0.4,
    marginTop: 24,
    marginBottom: 8,
    marginLeft: 8,
    letterSpacing: 0.5,
  },
  section: {
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  rowLabel: {
    fontSize: 16,
  },
  rowInput: {
    fontSize: 16,
    flex: 1,
    marginLeft: 16,
    opacity: 0.6,
  },
  daysRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 16,
    paddingHorizontal: 8,
  },
  dayBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(128,128,128,0.1)',
  },
  dayBtnActive: {
    backgroundColor: '#007AFF',
  },
  dayText: {
    fontSize: 14,
    fontWeight: '600',
    opacity: 0.6,
  },
  dayTextActive: {
    color: '#fff',
    opacity: 1,
  },
  repeatLabel: {
    fontSize: 13,
    opacity: 0.4,
    textAlign: 'center',
    paddingBottom: 12,
  },
  optionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  optionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  optionEmoji: {
    fontSize: 24,
    marginRight: 14,
  },
  optionLabel: {
    fontSize: 16,
  },
  optionDesc: {
    fontSize: 12,
    opacity: 0.4,
    marginTop: 2,
  },
  soundInfo: {
    flexDirection: 'column',
  },
  playingText: {
    fontSize: 12,
    color: '#007AFF',
    marginTop: 2,
  },
  difficultyRow: {
    flexDirection: 'row',
    padding: 8,
    gap: 8,
  },
  difficultyBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    backgroundColor: 'rgba(128,128,128,0.1)',
  },
  difficultyBtnActive: {
    backgroundColor: '#007AFF',
  },
  difficultyText: {
    fontSize: 15,
    fontWeight: '600',
    opacity: 0.6,
  },
  difficultyTextActive: {
    color: '#fff',
    opacity: 1,
  },
  bottomPadding: {
    height: 40,
  },
});
