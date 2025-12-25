import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useAlarms } from '@/hooks/use-alarms';
import { useSettings } from '@/hooks/use-settings';
import { useThemeColor } from '@/hooks/use-theme-color';
import { cancelAllAlarmNotifications } from '@/services/notifications';
import type { AlarmSound, ChallengeType } from '@/types/alarm';
import { ALARM_SOUNDS, CHALLENGE_TYPES } from '@/types/alarm';
import { Alert, ScrollView, StyleSheet, Switch, TouchableOpacity, View } from 'react-native';

export default function SettingsScreen() {
  const { settings, updateSetting, resetSettings } = useSettings();
  const { alarms, deleteAlarm } = useAlarms();
  const textColor = useThemeColor({}, 'text');
  const borderColor = `${textColor}10`;

  const handleResetAllAlarms = () => {
    Alert.alert(
      'Delete All Alarms',
      'Are you sure you want to delete all alarms? This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete All',
          style: 'destructive',
          onPress: async () => {
            await cancelAllAlarmNotifications();
            for (const alarm of alarms) {
              await deleteAlarm(alarm.id);
            }
          },
        },
      ]
    );
  };

  const handleResetSettings = () => {
    Alert.alert(
      'Reset Settings',
      'Reset all settings to defaults?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          onPress: resetSettings,
        },
      ]
    );
  };

  const renderSectionHeader = (title: string) => (
    <ThemedText style={styles.sectionHeader}>{title}</ThemedText>
  );

  const renderSettingRow = (
    icon: string,
    label: string,
    value: React.ReactNode,
    onPress?: () => void
  ) => (
    <TouchableOpacity
      style={[styles.row, { borderBottomColor: borderColor }]}
      onPress={onPress}
      disabled={!onPress}
      activeOpacity={onPress ? 0.6 : 1}
    >
      <View style={styles.rowLeft}>
        <View style={styles.iconContainer}>
          <IconSymbol name={icon as any} size={20} color={textColor} />
        </View>
        <ThemedText style={styles.rowLabel}>{label}</ThemedText>
      </View>
      <View style={styles.rowRight}>
        {value}
      </View>
    </TouchableOpacity>
  );

  const renderPicker = (
    currentValue: string,
    options: { value: string; label: string }[],
    onSelect: (value: string) => void
  ) => {
    const currentLabel = options.find(o => o.value === currentValue)?.label || currentValue;
    
    const showPicker = () => {
      Alert.alert(
        'Select Option',
        undefined,
        [
          ...options.map(option => ({
            text: option.label,
            onPress: () => onSelect(option.value),
          })),
          { text: 'Cancel', style: 'cancel' as const },
        ]
      );
    };

    return (
      <TouchableOpacity onPress={showPicker} style={styles.pickerButton}>
        <ThemedText style={styles.pickerText}>{currentLabel}</ThemedText>
        <IconSymbol name="chevron.right" size={16} color={`${textColor}40`} />
      </TouchableOpacity>
    );
  };

  const soundOptions = Object.entries(ALARM_SOUNDS).map(([key, val]) => ({
    value: key,
    label: val.name,
  }));

  const challengeOptions = Object.entries(CHALLENGE_TYPES).map(([key, val]) => ({
    value: key,
    label: val.name,
  }));

  const difficultyOptions = [
    { value: 'easy', label: 'Easy' },
    { value: 'medium', label: 'Medium' },
    { value: 'hard', label: 'Hard' },
  ];

  const snoozeOptions = [
    { value: '1', label: '1 minute' },
    { value: '5', label: '5 minutes' },
    { value: '10', label: '10 minutes' },
    { value: '15', label: '15 minutes' },
  ];

  const maxSnoozeOptions = [
    { value: '1', label: '1 snooze' },
    { value: '2', label: '2 snoozes' },
    { value: '3', label: '3 snoozes' },
    { value: '5', label: '5 snoozes' },
    { value: '0', label: 'No snoozing' },
  ];

  return (
    <ThemedView style={styles.container}>
      <View style={styles.header}>
        <ThemedText style={styles.headerTitle}>Settings</ThemedText>
      </View>

      <ScrollView 
        style={styles.content} 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Defaults Section */}
        {renderSectionHeader('DEFAULTS')}
        <View style={[styles.section, { borderColor }]}>
          {renderSettingRow(
            'speaker.wave.2.fill',
            'Default Sound',
            renderPicker(
              settings.defaultSound,
              soundOptions,
              (val) => updateSetting('defaultSound', val as AlarmSound)
            )
          )}
          {renderSettingRow(
            'slider.horizontal.3',
            'Default Challenge',
            renderPicker(
              settings.defaultChallengeType,
              challengeOptions,
              (val) => updateSetting('defaultChallengeType', val as ChallengeType)
            )
          )}
          {renderSettingRow(
            'chart.bar.fill',
            'Difficulty',
            renderPicker(
              settings.defaultDifficulty,
              difficultyOptions,
              (val) => updateSetting('defaultDifficulty', val as 'easy' | 'medium' | 'hard')
            )
          )}
        </View>

        {/* Snooze Section */}
        {renderSectionHeader('SNOOZE')}
        <View style={[styles.section, { borderColor }]}>
          {renderSettingRow(
            'clock',
            'Snooze Duration',
            renderPicker(
              settings.defaultSnoozeDuration.toString(),
              snoozeOptions,
              (val) => updateSetting('defaultSnoozeDuration', parseInt(val))
            )
          )}
          {renderSettingRow(
            'arrow.clockwise',
            'Max Snoozes',
            renderPicker(
              settings.defaultMaxSnoozes.toString(),
              maxSnoozeOptions,
              (val) => updateSetting('defaultMaxSnoozes', parseInt(val))
            )
          )}
        </View>

        {/* Behavior Section */}
        {renderSectionHeader('BEHAVIOR')}
        <View style={[styles.section, { borderColor }]}>
          {renderSettingRow(
            'vibration',
            'Vibration',
            <Switch
              value={settings.vibrationEnabled}
              onValueChange={(val) => updateSetting('vibrationEnabled', val)}
              trackColor={{ false: 'rgba(120,120,128,0.16)', true: 'rgba(52,199,89,0.4)' }}
              thumbColor={settings.vibrationEnabled ? '#34C759' : '#f4f3f4'}
            />
          )}
          {renderSettingRow(
            'clock',
            '24-Hour Time',
            <Switch
              value={settings.use24HourFormat}
              onValueChange={(val) => updateSetting('use24HourFormat', val)}
              trackColor={{ false: 'rgba(120,120,128,0.16)', true: 'rgba(52,199,89,0.4)' }}
              thumbColor={settings.use24HourFormat ? '#34C759' : '#f4f3f4'}
            />
          )}
        </View>

        {/* Danger Zone */}
        {renderSectionHeader('DATA')}
        <View style={[styles.section, { borderColor }]}>
          <TouchableOpacity
            style={[styles.row, { borderBottomColor: borderColor }]}
            onPress={handleResetSettings}
          >
            <View style={styles.rowLeft}>
              <View style={styles.iconContainer}>
                <IconSymbol name="arrow.clockwise" size={20} color={textColor} />
              </View>
              <ThemedText style={styles.rowLabel}>Reset Settings</ThemedText>
            </View>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.row, styles.lastRow]}
            onPress={handleResetAllAlarms}
          >
            <View style={styles.rowLeft}>
              <View style={styles.iconContainer}>
                <IconSymbol name="trash" size={20} color="#FF3B30" />
              </View>
              <ThemedText style={[styles.rowLabel, { color: '#FF3B30' }]}>
                Delete All Alarms
              </ThemedText>
            </View>
          </TouchableOpacity>
        </View>

        {/* App Info */}
        <View style={styles.appInfo}>
          <ThemedText style={styles.appName}>Wake Up Challenge</ThemedText>
          <ThemedText style={styles.appVersion}>Version 1.0.0</ThemedText>
        </View>
      </ScrollView>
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
  content: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  sectionHeader: {
    fontSize: 13,
    fontWeight: '500',
    opacity: 0.4,
    marginTop: 24,
    marginBottom: 8,
    marginLeft: 24,
    letterSpacing: 0.5,
  },
  section: {
    marginHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
  },
  lastRow: {
    borderBottomWidth: 0,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconContainer: {
    width: 28,
    height: 28,
    borderRadius: 6,
    backgroundColor: 'rgba(128,128,128,0.08)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  rowLabel: {
    fontSize: 16,
  },
  rowRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  pickerButton: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  pickerText: {
    fontSize: 15,
    opacity: 0.5,
    marginRight: 4,
  },
  appInfo: {
    alignItems: 'center',
    marginTop: 40,
    paddingBottom: 20,
  },
  appName: {
    fontSize: 15,
    fontWeight: '600',
    opacity: 0.3,
  },
  appVersion: {
    fontSize: 13,
    opacity: 0.2,
    marginTop: 2,
  },
});
