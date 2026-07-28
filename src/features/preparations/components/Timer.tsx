import { useEffect, useState } from 'react';

import { Icon } from '@/shared/components/Icon';
import styles from './Timer.module.css';

interface TimerProps {
  durationMinutes: number;
}

export function Timer({ durationMinutes }: TimerProps) {
  const [targetTime, setTargetTime] = useState<number | null>(null);
  const [timeLeft, setTimeLeft] = useState<number>(0);
  const [isRunning, setIsRunning] = useState(false);
  const [isFinished, setIsFinished] = useState(false);

  useEffect(() => {
    if (!isRunning || targetTime === null) return;

    const interval = setInterval(() => {
      const remaining = Math.max(0, targetTime - Date.now());
      setTimeLeft(remaining);

      if (remaining === 0) {
        setIsRunning(false);
        setIsFinished(true);
        clearInterval(interval);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [isRunning, targetTime]);

  const start = () => {
    const target = Date.now() + durationMinutes * 60 * 1000;
    setTargetTime(target);
    setTimeLeft(target - Date.now());
    setIsRunning(true);
    setIsFinished(false);
  };

  const stop = () => {
    setIsRunning(false);
    setTargetTime(null);
    setTimeLeft(0);
    setIsFinished(false);
  };

  const formatTime = (ms: number) => {
    const totalSeconds = Math.ceil(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  };

  return (
    <div className={styles.timerContainer}>
      {!isRunning && !isFinished && (
        <button
          type="button"
          onClick={start}
          className={styles.startButton}
          aria-label={`Iniciar cronômetro de ${durationMinutes} minutos`}
        >
          <Icon name="play_arrow" /> {durationMinutes} min
        </button>
      )}

      {isRunning && (
        <div className={styles.runningContainer}>
          <span className={styles.timeLeft} aria-live="polite">
            {formatTime(timeLeft)}
          </span>
          <button
            type="button"
            onClick={stop}
            className={styles.stopButton}
            aria-label="Parar cronômetro"
          >
            <Icon name="stop" />
          </button>
        </div>
      )}

      {isFinished && (
        <div className={styles.finishedContainer}>
          <span className={styles.finishedText} aria-live="assertive">
            Tempo esgotado!
          </span>
          <button
            type="button"
            onClick={stop}
            className={styles.stopButton}
            aria-label="Resetar cronômetro"
          >
            <Icon name="refresh" />
          </button>
        </div>
      )}
    </div>
  );
}
