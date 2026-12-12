import { useEffect } from 'react';
import { unlockAudio } from '../utils/soundEffects';

/**
 * useAudioUnlock
 * يفك قفل Web Audio API تلقائياً عند أول تفاعل للمستخدم مع الصفحة (نقر / لوحة مفاتيح / لمس)
 */
export function useAudioUnlock() {
  useEffect(() => {
    const handleInteraction = () => {
      unlockAudio();
      window.removeEventListener('click', handleInteraction);
      window.removeEventListener('keydown', handleInteraction);
      window.removeEventListener('touchstart', handleInteraction);
    };

    window.addEventListener('click', handleInteraction);
    window.addEventListener('keydown', handleInteraction);
    window.addEventListener('touchstart', handleInteraction);

    return () => {
      window.removeEventListener('click', handleInteraction);
      window.removeEventListener('keydown', handleInteraction);
      window.removeEventListener('touchstart', handleInteraction);
    };
  }, []);
}
