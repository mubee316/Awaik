export type ChallengeType = 'math' | 'memory' | 'shake' | 'typing';

export type AlarmSound = 
  | 'rooster'
  | 'submarine'
  | 'alien'
  | 'foghorn'
  | 'cartoon'
  | 'emergency';

export interface Alarm {
  id: string;
  time: string; // HH:mm format
  label: string;
  enabled: boolean;
  sound: AlarmSound;
  challengeType: ChallengeType;
  challengeDifficulty: 'easy' | 'medium' | 'hard';
  daysOfWeek: number[]; // 0 = Sunday, 1 = Monday, etc. Empty = one-time
  snoozeCount: number; // How many times snoozed today
  maxSnoozes: number; // Max allowed snoozes
  createdAt: string;
  updatedAt: string;
}

export interface AlarmChallenge {
  type: ChallengeType;
  difficulty: 'easy' | 'medium' | 'hard';
  question?: string;
  answer?: string | number;
  sequence?: number[]; // For memory game
}

export const ALARM_SOUNDS: Record<AlarmSound, { name: string; description: string; url: string }> = {
  rooster: { name: 'Rooster', description: 'Loud morning rooster crow', url: 'https://assets.mixkit.co/active_storage/sfx/2462/2462-preview.mp3' },
  submarine: { name: 'Submarine', description: 'Diving submarine alarm', url: 'https://assets.mixkit.co/active_storage/sfx/209/209-preview.mp3' },
  alien: { name: 'Alien', description: 'Weird alien communication sounds', url: 'https://assets.mixkit.co/active_storage/sfx/146/146-preview.mp3' },
  foghorn: { name: 'Foghorn', description: 'Deep foghorn blast', url: 'https://assets.mixkit.co/active_storage/sfx/2568/2568-preview.mp3' },
  cartoon: { name: 'Cartoon', description: 'Wacky cartoon sound effects', url: 'https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3' },
  emergency: { name: 'Emergency', description: 'Urgent emergency siren', url: 'https://assets.mixkit.co/active_storage/sfx/1082/1082-preview.mp3' },
};

export const DAYS_OF_WEEK = [
  'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'
] as const;

export const CHALLENGE_TYPES: Record<ChallengeType, { name: string; description: string }> = {
  math: { name: 'Math Problem', description: 'Solve arithmetic problems' },
  memory: { name: 'Memory Game', description: 'Remember and repeat a sequence' },
  shake: { name: 'Shake Phone', description: 'Shake your phone vigorously' },
  typing: { name: 'Type Phrase', description: 'Type a random phrase correctly' },
};
