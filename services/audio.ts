import { ALARM_SOUNDS, type AlarmSound } from '@/types/alarm';
import { Audio, InterruptionModeAndroid, InterruptionModeIOS } from 'expo-av';

let currentSound: Audio.Sound | null = null;
let volumeEnforceInterval: ReturnType<typeof setInterval> | null = null;

export async function configureAudio() {
  try {
    await Audio.setAudioModeAsync({
      allowsRecordingIOS: false,
      staysActiveInBackground: true,
      playsInSilentModeIOS: true,
      // Force audio to play at max volume, ignore silent mode
      interruptionModeIOS: InterruptionModeIOS.DuckOthers,
      interruptionModeAndroid: InterruptionModeAndroid.DuckOthers,
      shouldDuckAndroid: false,
      playThroughEarpieceAndroid: false,
    });
  } catch (error) {
    console.error('Failed to configure audio:', error);
  }
}

export async function playAlarmSound(soundType: AlarmSound): Promise<void> {
  try {
    // Stop any currently playing sound
    await stopAlarmSound();

    // Configure audio for alarm playback
    await configureAudio();

    const soundUrl = ALARM_SOUNDS[soundType]?.url || ALARM_SOUNDS.emergency.url;
    
    const { sound } = await Audio.Sound.createAsync(
      { uri: soundUrl },
      { 
        shouldPlay: true, 
        isLooping: true,
        volume: 1.0,
        isMuted: false,
      }
    );

    currentSound = sound;
    
    // Enforce maximum volume - keep resetting to 1.0 every 500ms
    // This prevents user from reducing volume while alarm is playing
    volumeEnforceInterval = setInterval(async () => {
      if (currentSound) {
        try {
          await currentSound.setVolumeAsync(1.0);
          await currentSound.setIsMutedAsync(false);
        } catch {
          // Sound might be unloaded, ignore
        }
      }
    }, 500);
    
    // Add playback status update listener
    sound.setOnPlaybackStatusUpdate((status) => {
      if (status.isLoaded) {
        // If sound stopped unexpectedly, try to replay
        if (!status.isPlaying && !status.didJustFinish) {
          sound.playAsync().catch(console.error);
        }
        // If volume was changed, reset it to max
        if (status.volume < 1.0) {
          sound.setVolumeAsync(1.0).catch(console.error);
        }
      }
    });
  } catch (error) {
    console.error('Failed to play alarm sound:', error);
  }
}

export async function stopAlarmSound(): Promise<void> {
  try {
    // Clear the volume enforce interval
    if (volumeEnforceInterval) {
      clearInterval(volumeEnforceInterval);
      volumeEnforceInterval = null;
    }
    
    if (currentSound) {
      await currentSound.stopAsync();
      await currentSound.unloadAsync();
      currentSound = null;
    }
  } catch (error) {
    console.error('Failed to stop alarm sound:', error);
  }
}

export async function setVolume(volume: number): Promise<void> {
  try {
    if (currentSound) {
      await currentSound.setVolumeAsync(Math.max(0, Math.min(1, volume)));
    }
  } catch (error) {
    console.error('Failed to set volume:', error);
  }
}

export function isPlaying(): boolean {
  return currentSound !== null;
}
