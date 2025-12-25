import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useAlarms } from '@/hooks/use-alarms';
import { useThemeColor } from '@/hooks/use-theme-color';
import { playAlarmSound, stopAlarmSound } from '@/services/audio';
import {
  generateChallenge,
  SAVAGE_WAKE_MESSAGES,
  SAVAGE_WRONG_MESSAGES,
  SUCCESS_MESSAGES,
  verifyChallenge,
} from '@/services/challenges';
import { scheduleAlarmNotification, scheduleSnoozeNotification } from '@/services/notifications';
import type { AlarmChallenge } from '@/types/alarm';
import * as Haptics from 'expo-haptics';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Accelerometer } from 'expo-sensors';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BackHandler,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Vibration,
  View,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

export default function ChallengeScreen() {
  const router = useRouter();
  const { alarmId } = useLocalSearchParams<{ alarmId: string }>();
  const { getAlarm, resetSnooze, incrementSnooze, loading: alarmsLoading } = useAlarms();
  const tintColor = useThemeColor({}, 'tint');
  const textColor = useThemeColor({}, 'text');
  const errorColor = '#FF3B30';
  const successColor = '#34C759';

  const [challenge, setChallenge] = useState<AlarmChallenge | null>(null);
  const [userAnswer, setUserAnswer] = useState('');
  const [isWrong, setIsWrong] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [solved, setSolved] = useState(false);
  const [alarmNotFound, setAlarmNotFound] = useState(false);
  const [wakeMessage] = useState(() => 
    SAVAGE_WAKE_MESSAGES[Math.floor(Math.random() * SAVAGE_WAKE_MESSAGES.length)]
  );
  const [wrongMessage, setWrongMessage] = useState('');
  const [successData] = useState(() =>
    SUCCESS_MESSAGES[Math.floor(Math.random() * SUCCESS_MESSAGES.length)]
  );

  // Memory game state
  const [memoryPhase, setMemoryPhase] = useState<'showing' | 'input'>('showing');
  const [memoryInput, setMemoryInput] = useState<number[]>([]);
  const [showingIndex, setShowingIndex] = useState(0);
  const [highlightedNumber, setHighlightedNumber] = useState<number | null>(null);

  // Shake challenge state
  const [shakeCount, setShakeCount] = useState(0);
  const [shakeTarget, setShakeTarget] = useState(0);
  const lastShakeTime = useRef(0);
  const lastAcceleration = useRef({ x: 0, y: 0, z: 0 });

  // Animation values
  const shakeX = useSharedValue(0);
  const pulseScale = useSharedValue(1);
  const progressWidth = useSharedValue(0);

  // Pulse animation for the alarm indicator
  useEffect(() => {
    pulseScale.value = withRepeat(
      withSequence(
        withTiming(1.2, { duration: 500 }),
        withTiming(1, { duration: 500 })
      ),
      -1,
      true
    );
  }, [pulseScale]);

  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulseScale.value }],
  }));

  const shakeStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shakeX.value }],
  }));

  const progressStyle = useAnimatedStyle(() => ({
    width: `${progressWidth.value}%`,
  }));

  // Initialize challenge and start alarm
  useEffect(() => {
    if (alarmsLoading) return;
    
    if (alarmId) {
      const alarm = getAlarm(alarmId);
      if (alarm) {
        const newChallenge = generateChallenge(alarm.challengeType, alarm.challengeDifficulty);
        setChallenge(newChallenge);
        
        // Set shake target if it's a shake challenge
        if (newChallenge.type === 'shake' && typeof newChallenge.answer === 'number') {
          setShakeTarget(newChallenge.answer);
        }
        
        playAlarmSound(alarm.sound);
        
        const pattern = [0, 500, 200, 500];
        Vibration.vibrate(pattern, true);
      } else {
        setAlarmNotFound(true);
      }
    }

    return () => {
      stopAlarmSound();
      Vibration.cancel();
    };
  }, [alarmId, getAlarm, alarmsLoading]);

  // Memory game sequence display
  useEffect(() => {
    if (challenge?.type !== 'memory' || !challenge.sequence) return;
    if (memoryPhase !== 'showing') return;

    const sequence = challenge.sequence;
    let index = 0;

    const showNext = () => {
      if (index < sequence.length) {
        setHighlightedNumber(sequence[index]);
        setShowingIndex(index + 1);
        
        setTimeout(() => {
          setHighlightedNumber(null);
          index++;
          setTimeout(showNext, 300);
        }, 800);
      } else {
        setMemoryPhase('input');
        setShowingIndex(0);
      }
    };

    // Start showing after 1 second
    const timer = setTimeout(showNext, 1000);
    return () => clearTimeout(timer);
  }, [challenge, memoryPhase]);

  // Trigger shake animation
  const triggerShake = useCallback(() => {
    shakeX.value = withSequence(
      withTiming(-10, { duration: 50 }),
      withTiming(10, { duration: 50 }),
      withTiming(-10, { duration: 50 }),
      withTiming(10, { duration: 50 }),
      withTiming(0, { duration: 50 })
    );
  }, [shakeX]);

  // Handle successful challenge completion
  const handleSuccess = useCallback(async () => {
    setSolved(true);
    stopAlarmSound();
    Vibration.cancel();
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    
    if (alarmId) {
      resetSnooze(alarmId);
      const alarm = getAlarm(alarmId);
      if (alarm && alarm.daysOfWeek.length > 0) {
        await scheduleAlarmNotification(alarm);
      }
    }

    setTimeout(() => {
      router.replace('/');
    }, 1500);
  }, [alarmId, getAlarm, resetSnooze, router]);

  // Handle shake complete
  const handleShakeComplete = useCallback(() => {
    handleSuccess();
  }, [handleSuccess]);

  // Shake detection with accelerometer
  useEffect(() => {
    if (challenge?.type !== 'shake' || solved) return;

    Accelerometer.setUpdateInterval(100);
    
    const subscription = Accelerometer.addListener((data) => {
      const { x, y, z } = data;
      const last = lastAcceleration.current;
      
      // Calculate acceleration change
      const deltaX = Math.abs(x - last.x);
      const deltaY = Math.abs(y - last.y);
      const deltaZ = Math.abs(z - last.z);
      const totalDelta = deltaX + deltaY + deltaZ;
      
      lastAcceleration.current = { x, y, z };
      
      // Detect shake (threshold for significant movement)
      const now = Date.now();
      if (totalDelta > 1.5 && now - lastShakeTime.current > 150) {
        lastShakeTime.current = now;
        setShakeCount(prev => {
          const newCount = prev + 1;
          progressWidth.value = withTiming((newCount / shakeTarget) * 100, { duration: 100 });
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          
          if (newCount >= shakeTarget) {
            handleShakeComplete();
          }
          return newCount;
        });
      }
    });

    return () => subscription.remove();
  }, [challenge, shakeTarget, solved, progressWidth, handleShakeComplete]);

  // Block back button
  useEffect(() => {
    const backHandler = BackHandler.addEventListener('hardwareBackPress', () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      triggerShake();
      return true;
    });

    return () => backHandler.remove();
  }, [triggerShake]);

  // Handle submit for math/typing challenges
  const handleSubmit = useCallback(async () => {
    if (!challenge) return;

    const isCorrect = verifyChallenge(challenge, userAnswer);

    if (isCorrect) {
      handleSuccess();
    } else {
      setIsWrong(true);
      setAttempts(prev => prev + 1);
      setWrongMessage(SAVAGE_WRONG_MESSAGES[Math.floor(Math.random() * SAVAGE_WRONG_MESSAGES.length)]);
      triggerShake();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      
      setTimeout(() => {
        setIsWrong(false);
        setUserAnswer('');
      }, 500);

      if (attempts >= 2 && alarmId) {
        const alarm = getAlarm(alarmId);
        if (alarm) {
          const newChallenge = generateChallenge(alarm.challengeType, alarm.challengeDifficulty);
          setChallenge(newChallenge);
          setAttempts(0);
        }
      }
    }
  }, [challenge, userAnswer, alarmId, attempts, getAlarm, handleSuccess, triggerShake]);

  // Memory game: handle number tap
  const handleMemoryTap = useCallback((num: number) => {
    if (memoryPhase !== 'input' || !challenge?.sequence) return;

    const newInput = [...memoryInput, num];
    setMemoryInput(newInput);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    if (newInput.length === challenge.sequence.length) {
      const isCorrect = verifyChallenge(challenge, newInput);
      
      if (isCorrect) {
        handleSuccess();
      } else {
        setIsWrong(true);
        setWrongMessage(SAVAGE_WRONG_MESSAGES[Math.floor(Math.random() * SAVAGE_WRONG_MESSAGES.length)]);
        triggerShake();
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        
        setTimeout(() => {
          setIsWrong(false);
          setMemoryInput([]);
          setMemoryPhase('showing');
          setAttempts(prev => prev + 1);
          
          if (attempts >= 2 && alarmId) {
            const alarm = getAlarm(alarmId);
            if (alarm) {
              const newChallenge = generateChallenge(alarm.challengeType, alarm.challengeDifficulty);
              setChallenge(newChallenge);
              setAttempts(0);
            }
          }
        }, 1000);
      }
    }
  }, [memoryPhase, memoryInput, challenge, alarmId, attempts, getAlarm, handleSuccess, triggerShake]);

  // Handle snooze
  const handleSnooze = async () => {
    if (!alarmId) return;
    
    const canSnooze = await incrementSnooze(alarmId);
    if (canSnooze) {
      stopAlarmSound();
      Vibration.cancel();
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      
      const alarm = getAlarm(alarmId);
      if (alarm) {
        await scheduleSnoozeNotification(alarmId, alarm.label, 5);
      }
      
      router.replace('/');
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      triggerShake();
    }
  };

  // Loading states
  if (alarmsLoading) {
    return (
      <ThemedView style={styles.container}>
        <ThemedText>Loading...</ThemedText>
      </ThemedView>
    );
  }

  if (alarmNotFound) {
    return (
      <ThemedView style={styles.container}>
        <View style={styles.successContainer}>
          <ThemedText style={styles.successEmoji}>❓</ThemedText>
          <ThemedText style={styles.successText}>Alarm not found</ThemedText>
          <ThemedText style={styles.successSubtext}>This alarm may have been deleted</ThemedText>
          <TouchableOpacity
            style={[styles.submitButton, { backgroundColor: tintColor, marginTop: 24 }]}
            onPress={() => router.replace('/')}
          >
            <ThemedText style={styles.submitButtonText}>Go Back</ThemedText>
          </TouchableOpacity>
        </View>
      </ThemedView>
    );
  }

  if (!challenge) {
    return (
      <ThemedView style={styles.container}>
        <ThemedText>Loading challenge...</ThemedText>
      </ThemedView>
    );
  }

  if (solved) {
    return (
      <ThemedView style={styles.container}>
        <View style={styles.successContainer}>
          <ThemedText style={styles.successEmoji}>{successData.emoji}</ThemedText>
          <ThemedText style={styles.successText}>{successData.text}</ThemedText>
          <ThemedText style={styles.successSubtext}>{successData.subtext}</ThemedText>
        </View>
      </ThemedView>
    );
  }

  // Render Memory Challenge
  if (challenge.type === 'memory') {
    const gridSize = (challenge.sequence?.length || 5) <= 5 ? 9 : 12; // 3x3 or 4x3 grid
    const gridNumbers = Array.from({ length: gridSize }, (_, i) => i + 1);
    const columns = gridSize === 9 ? 3 : 4;
    
    return (
      <ThemedView style={styles.container}>
        <Animated.View style={[styles.alarmIndicator, pulseStyle]}>
          <ThemedText style={styles.alarmEmoji}>🧠</ThemedText>
        </Animated.View>

        <ThemedText style={styles.title}>{wakeMessage}</ThemedText>
        
        {memoryPhase === 'showing' ? (
          <View style={styles.memoryContainer}>
            <ThemedText style={styles.memoryInstruction}>
              Watch the sequence! 👀
            </ThemedText>
            <ThemedText style={styles.memoryProgress}>
              {showingIndex} / {challenge.sequence?.length}
            </ThemedText>
            <View style={styles.memoryDisplay}>
              <ThemedText style={[styles.memoryNumber, highlightedNumber !== null && styles.memoryNumberHighlight]}>
                {highlightedNumber ?? '?'}
              </ThemedText>
            </View>
          </View>
        ) : (
          <Animated.View style={[styles.memoryContainer, shakeStyle]}>
            <ThemedText style={styles.memoryInstruction}>
              Now tap the numbers in order! 🎯
            </ThemedText>
            <ThemedText style={styles.memoryProgress}>
              {memoryInput.length} / {challenge.sequence?.length}
            </ThemedText>
            
            {/* Number grid */}
            <View style={[styles.numberGrid, { width: columns * 76 }]}>
              {gridNumbers.map((num) => {
                const isSelected = memoryInput.includes(num);
                const selectionIndex = memoryInput.indexOf(num);
                
                return (
                  <TouchableOpacity
                    key={num}
                    style={[
                      styles.numberButton,
                      isSelected && { backgroundColor: tintColor, opacity: 0.6 },
                      isWrong && { backgroundColor: errorColor },
                    ]}
                    onPress={() => !isSelected && handleMemoryTap(num)}
                    disabled={isSelected}
                  >
                    <ThemedText style={[styles.numberButtonText, isSelected && { color: '#fff' }]}>
                      {num}
                    </ThemedText>
                    {isSelected && (
                      <View style={styles.selectionBadge}>
                        <ThemedText style={styles.selectionBadgeText}>{selectionIndex + 1}</ThemedText>
                      </View>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>

            {isWrong && (
              <ThemedText style={[styles.errorText, { color: errorColor }]}>
                {wrongMessage}
              </ThemedText>
            )}
          </Animated.View>
        )}
        
        <TouchableOpacity
          style={[styles.snoozeButton, { borderColor: textColor }]}
          onPress={handleSnooze}
        >
          <ThemedText style={styles.snoozeButtonText}>😴 Snooze (5 min)</ThemedText>
        </TouchableOpacity>
      </ThemedView>
    );
  }

  // Render Shake Challenge
  if (challenge.type === 'shake') {
    return (
      <ThemedView style={styles.container}>
        <Animated.View style={[styles.alarmIndicator, pulseStyle]}>
          <ThemedText style={styles.alarmEmoji}>📱</ThemedText>
        </Animated.View>

        <ThemedText style={styles.title}>{wakeMessage}</ThemedText>
        
        <View style={styles.shakeContainer}>
          <ThemedText style={styles.shakeInstruction}>
            SHAKE YOUR PHONE! 💪
          </ThemedText>
          
          <View style={styles.shakeCountContainer}>
            <ThemedText style={styles.shakeCount}>{shakeCount}</ThemedText>
            <ThemedText style={styles.shakeTarget}>/ {shakeTarget}</ThemedText>
          </View>
          
          {/* Progress bar */}
          <View style={styles.progressBarContainer}>
            <Animated.View 
              style={[
                styles.progressBar, 
                progressStyle,
                { backgroundColor: shakeCount >= shakeTarget ? successColor : tintColor }
              ]} 
            />
          </View>
          
          <ThemedText style={styles.shakeHint}>
            {shakeCount < shakeTarget * 0.25 && "Come on, shake it! 🏃"}
            {shakeCount >= shakeTarget * 0.25 && shakeCount < shakeTarget * 0.5 && "Keep going! 💨"}
            {shakeCount >= shakeTarget * 0.5 && shakeCount < shakeTarget * 0.75 && "Halfway there! 🔥"}
            {shakeCount >= shakeTarget * 0.75 && shakeCount < shakeTarget && "Almost done! 😤"}
            {shakeCount >= shakeTarget && "Done! 🎉"}
          </ThemedText>
        </View>
        
        <TouchableOpacity
          style={[styles.snoozeButton, { borderColor: textColor }]}
          onPress={handleSnooze}
        >
          <ThemedText style={styles.snoozeButtonText}>😴 Snooze (5 min)</ThemedText>
        </TouchableOpacity>
      </ThemedView>
    );
  }

  // Render Math/Typing Challenge
  return (
    <ThemedView style={styles.container}>
      <Animated.View style={[styles.alarmIndicator, pulseStyle]}>
        <ThemedText style={styles.alarmEmoji}>
          {challenge.type === 'math' ? '🧮' : '⌨️'}
        </ThemedText>
      </Animated.View>

      <ThemedText style={styles.title}>{wakeMessage}</ThemedText>
      
      <Animated.View style={[styles.challengeContainer, shakeStyle]}>
        <ThemedText style={styles.challengeLabel}>
          {challenge.type === 'math' ? 'Solve this:' : 'Type this phrase:'}
        </ThemedText>
        
        <ThemedText style={styles.challengeText}>
          {challenge.question}
        </ThemedText>

        <TextInput
          style={[
            styles.input,
            { color: textColor, borderColor: isWrong ? errorColor : textColor },
            isWrong && styles.inputError,
          ]}
          value={userAnswer}
          onChangeText={setUserAnswer}
          placeholder={challenge.type === 'math' ? 'Enter answer' : 'Type the phrase'}
          placeholderTextColor="#888"
          keyboardType={challenge.type === 'math' ? 'numeric' : 'default'}
          autoFocus
          autoCapitalize="none"
          autoCorrect={false}
        />

        {isWrong && (
          <ThemedText style={[styles.errorText, { color: errorColor }]}>
            {wrongMessage}
          </ThemedText>
        )}

        <TouchableOpacity
          style={[styles.submitButton, { backgroundColor: tintColor }]}
          onPress={handleSubmit}
        >
          <ThemedText style={styles.submitButtonText}>Submit ✓</ThemedText>
        </TouchableOpacity>
      </Animated.View>

      <TouchableOpacity
        style={[styles.snoozeButton, { borderColor: textColor }]}
        onPress={handleSnooze}
      >
        <ThemedText style={styles.snoozeButtonText}>😴 Snooze (5 min)</ThemedText>
      </TouchableOpacity>

      <ThemedText style={styles.attemptsText}>
        Attempts: {attempts}/3 (new challenge after 3 wrong)
      </ThemedText>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  alarmIndicator: {
    marginBottom: 24,
  },
  alarmEmoji: {
    fontSize: 72,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 32,
  },
  challengeContainer: {
    width: '100%',
    alignItems: 'center',
  },
  challengeLabel: {
    fontSize: 18,
    opacity: 0.7,
    marginBottom: 8,
  },
  challengeText: {
    fontSize: 32,
    fontWeight: 'bold',
    marginBottom: 24,
    textAlign: 'center',
  },
  input: {
    width: '100%',
    height: 56,
    borderWidth: 2,
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: 20,
    marginBottom: 16,
    textAlign: 'center',
  },
  inputError: {
    borderWidth: 3,
  },
  errorText: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 16,
    textAlign: 'center',
  },
  submitButton: {
    width: '100%',
    height: 56,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  snoozeButton: {
    marginTop: 24,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderWidth: 1,
    borderRadius: 8,
  },
  snoozeButtonText: {
    fontSize: 16,
    opacity: 0.7,
  },
  attemptsText: {
    marginTop: 16,
    fontSize: 14,
    opacity: 0.5,
  },
  successContainer: {
    alignItems: 'center',
  },
  successEmoji: {
    fontSize: 80,
    marginBottom: 16,
  },
  successText: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 8,
    textAlign: 'center',
  },
  successSubtext: {
    fontSize: 18,
    opacity: 0.7,
    textAlign: 'center',
  },
  // Memory game styles
  memoryContainer: {
    width: '100%',
    alignItems: 'center',
  },
  memoryInstruction: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 16,
    textAlign: 'center',
  },
  memoryProgress: {
    fontSize: 16,
    opacity: 0.7,
    marginBottom: 16,
  },
  memoryDisplay: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(150, 150, 150, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  memoryNumber: {
    fontSize: 48,
    fontWeight: 'bold',
    opacity: 0.3,
  },
  memoryNumberHighlight: {
    opacity: 1,
  },
  numberGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 24,
  },
  numberButton: {
    width: 68,
    height: 68,
    borderRadius: 12,
    backgroundColor: 'rgba(150, 150, 150, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  numberButtonText: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  selectionBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  selectionBadgeText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#000',
  },
  // Shake challenge styles
  shakeContainer: {
    width: '100%',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  shakeInstruction: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 24,
    textAlign: 'center',
  },
  shakeCountContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 16,
  },
  shakeCount: {
    fontSize: 72,
    fontWeight: 'bold',
  },
  shakeTarget: {
    fontSize: 32,
    opacity: 0.5,
    marginLeft: 8,
  },
  progressBarContainer: {
    width: '100%',
    height: 12,
    backgroundColor: 'rgba(150, 150, 150, 0.2)',
    borderRadius: 6,
    overflow: 'hidden',
    marginBottom: 16,
  },
  progressBar: {
    height: '100%',
    borderRadius: 6,
  },
  shakeHint: {
    fontSize: 18,
    textAlign: 'center',
    marginTop: 8,
  },
});
