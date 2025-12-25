import type { AlarmSound, ChallengeType } from './alarm';

export interface AppSettings {
  // Alarm defaults
  defaultSound: AlarmSound;
  defaultChallengeType: ChallengeType;
  defaultDifficulty: 'easy' | 'medium' | 'hard';
  defaultSnoozeDuration: number; // minutes
  defaultMaxSnoozes: number;
  
  // Sound & vibration
  vibrationEnabled: boolean;
  
  // Appearance
  use24HourFormat: boolean;
}

export const DEFAULT_SETTINGS: AppSettings = {
  defaultSound: 'rooster',
  defaultChallengeType: 'math',
  defaultDifficulty: 'easy',
  defaultSnoozeDuration: 5,
  defaultMaxSnoozes: 3,
  vibrationEnabled: true,
  use24HourFormat: false,
};
