import { useCallback, useEffect, useRef, useState } from 'react';
import { TimerStatus } from '../types/schedule';

function createSilentWavUrl(): string {
  const buffer = new ArrayBuffer(44 + 8000);
  const view = new DataView(buffer);
  const writeStr = (off: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(off + i, str.charCodeAt(i));
    }
  };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + 8000, true);
  writeStr(8, 'WAVEfmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, 8000, true);
  view.setUint32(28, 8000, true);
  view.setUint16(32, 1, true);
  view.setUint16(34, 8, true);
  writeStr(36, 'data');
  view.setUint32(40, 8000, true);
  new Uint8Array(buffer, 44).fill(128);
  return URL.createObjectURL(new Blob([buffer], { type: 'audio/wav' }));
}

export function useLockScreenWidget(status: TimerStatus) {
  const [isActive, setIsActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const wavUrlRef = useRef<string | null>(null);

  const stop = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
    }
    setIsActive(false);
    if ('mediaSession' in navigator) {
      try {
        navigator.mediaSession.playbackState = 'paused';
      } catch {
        // Ignore
      }
    }
  }, []);

  const start = useCallback(async () => {
    setError(null);
    if (!wavUrlRef.current) {
      wavUrlRef.current = createSilentWavUrl();
    }
    if (!audioRef.current) {
      const audio = new Audio(wavUrlRef.current);
      audio.loop = true;
      audioRef.current = audio;
    }
    try {
      await audioRef.current.play();
      setIsActive(true);
      if ('mediaSession' in navigator) {
        navigator.mediaSession.playbackState = 'playing';
        navigator.mediaSession.setActionHandler('play', () => {
          void audioRef.current?.play();
          setIsActive(true);
        });
        navigator.mediaSession.setActionHandler('pause', () => {
          stop();
        });
        navigator.mediaSession.setActionHandler('stop', () => {
          stop();
        });
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to activate lock screen media widget.';
      setError(message);
      setIsActive(false);
    }
  }, [stop]);

  const toggle = useCallback(async () => {
    if (isActive) {
      stop();
    } else {
      await start();
    }
  }, [isActive, start, stop]);

  useEffect(() => {
    if (!isActive || !('mediaSession' in navigator)) return;

    navigator.mediaSession.metadata = new MediaMetadata({
      title: `${status.timeStr} — ${status.title}`,
      artist: status.badge,
      album: status.range || 'Class Timer DTV',
      artwork: [
        { src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
        { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png' },
      ],
    });

    if (
      typeof navigator.mediaSession.setPositionState === 'function' &&
      status.totalSeconds > 0 &&
      status.phase !== 'off_duty'
    ) {
      const elapsed = Math.max(
        0,
        Math.min(status.totalSeconds, status.totalSeconds - status.remainingSeconds),
      );
      try {
        navigator.mediaSession.setPositionState({
          duration: status.totalSeconds,
          playbackRate: 1,
          position: elapsed,
        });
      } catch {
        // Some browsers reject position state updates without active media duration
      }
    }
  }, [isActive, status]);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      if (wavUrlRef.current) {
        URL.revokeObjectURL(wavUrlRef.current);
        wavUrlRef.current = null;
      }
    };
  }, []);

  return {
    isActive,
    isSupported: typeof navigator !== 'undefined' && 'mediaSession' in navigator,
    error,
    start,
    stop,
    toggle,
  };
}
