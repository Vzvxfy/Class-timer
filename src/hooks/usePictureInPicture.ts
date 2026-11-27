import { useCallback, useEffect, useRef, useState } from 'react';
import { TimerStatus } from '../types/schedule';

interface DocumentPictureInPictureApi {
  requestWindow: (options?: { width?: number; height?: number }) => Promise<Window>;
}

export function usePictureInPicture(status: TimerStatus) {
  const [isOpen, setIsOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pipWindowRef = useRef<Window | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const drawFallbackCanvas = useCallback((current: TimerStatus) => {
    if (!canvasRef.current) {
      const canvas = document.createElement('canvas');
      canvas.width = 280;
      canvas.height = 120;
      canvasRef.current = canvas;
    }
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#09090b';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#a1a1aa';
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(current.title, canvas.width / 2, 32);

    ctx.fillStyle = current.color;
    ctx.font = 'bold 48px ui-monospace, monospace';
    ctx.fillText(current.timeStr, canvas.width / 2, 84);

    ctx.fillStyle = '#27272a';
    ctx.fillRect(0, canvas.height - 5, canvas.width, 5);
    ctx.fillStyle = current.color;
    ctx.fillRect(
      0,
      canvas.height - 5,
      Math.round((canvas.width * current.progressPercent) / 100),
      5,
    );
  }, []);

  useEffect(() => {
    const pipWin = pipWindowRef.current;
    if (pipWin && !pipWin.closed && pipWin.document) {
      const titleEl = pipWin.document.getElementById('pipTitle');
      const timeEl = pipWin.document.getElementById('pipTime');
      const badgeEl = pipWin.document.getElementById('pipBadge');
      const barEl = pipWin.document.getElementById('pipBar');
      if (titleEl) titleEl.textContent = status.title;
      if (badgeEl) {
        badgeEl.textContent = status.badge;
        badgeEl.style.color = status.color;
      }
      if (timeEl) {
        timeEl.textContent = status.timeStr;
        timeEl.style.color = status.color;
      }
      if (barEl) {
        barEl.style.backgroundColor = status.color;
        barEl.style.width = `${status.progressPercent}%`;
      }
    } else if (document.pictureInPictureElement) {
      drawFallbackCanvas(status);
    }
  }, [status, drawFallbackCanvas]);

  const toggle = useCallback(async () => {
    setError(null);

    if ('documentPictureInPicture' in window) {
      if (pipWindowRef.current && !pipWindowRef.current.closed) {
        pipWindowRef.current.close();
        pipWindowRef.current = null;
        setIsOpen(false);
        return;
      }
      try {
        const docPip = (window as unknown as {
          documentPictureInPicture: DocumentPictureInPictureApi;
        }).documentPictureInPicture;
        const win = await docPip.requestWindow({ width: 240, height: 108 });
        pipWindowRef.current = win;
        setIsOpen(true);

        win.document.body.style.cssText = `
          margin: 0; padding: 10px 14px; background: #09090b; color: #f4f4f5;
          font-family: system-ui, -apple-system, sans-serif; display: flex; flex-direction: column;
          justify-content: center; align-items: center; height: 100vh;
          box-sizing: border-box; overflow: hidden; user-select: none; position: relative;
        `;
        win.document.body.innerHTML = `
          <div id="pipBadge" style="font-size: 10px; font-weight: 700; letter-spacing: 0.08em; color: ${status.color}; margin-bottom: 2px;">${status.badge}</div>
          <div id="pipTitle" style="font-size: 13px; font-weight: 600; white-space: nowrap; max-width: 100%; overflow: hidden; text-overflow: ellipsis; color: #e4e4e7;">${status.title}</div>
          <div id="pipTime" style="font-size: 36px; font-weight: 700; font-family: ui-monospace, monospace; font-variant-numeric: tabular-nums; color: ${status.color}; line-height: 1.1; margin-top: 2px;">${status.timeStr}</div>
          <div style="position: absolute; bottom: 0; left: 0; right: 0; height: 4px; background: #27272a;">
            <div id="pipBar" style="height: 100%; width: ${status.progressPercent}%; background-color: ${status.color}; transition: width 0.4s ease;"></div>
          </div>
        `;
        win.addEventListener('pagehide', () => {
          pipWindowRef.current = null;
          setIsOpen(false);
        });
        return;
      } catch {
        // Fallback to video Picture-in-Picture below
      }
    }

    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
        setIsOpen(false);
        return;
      }
      drawFallbackCanvas(status);
      if (!videoRef.current) {
        const video = document.createElement('video');
        video.muted = true;
        video.playsInline = true;
        video.style.display = 'none';
        document.body.appendChild(video);
        videoRef.current = video;
      }
      const video = videoRef.current;
      const canvas = canvasRef.current!;
      video.srcObject = canvas.captureStream(15);
      await video.play();
      await video.requestPictureInPicture();
      setIsOpen(true);
      video.addEventListener(
        'leavepictureinpicture',
        () => {
          setIsOpen(false);
        },
        { once: true },
      );
    } catch {
      setError('Floating overlay is not supported on this browser.');
      setIsOpen(false);
    }
  }, [drawFallbackCanvas, status]);

  useEffect(() => {
    return () => {
      if (pipWindowRef.current && !pipWindowRef.current.closed) {
        pipWindowRef.current.close();
      }
      if (videoRef.current) {
        videoRef.current.remove();
        videoRef.current = null;
      }
    };
  }, []);

  return {
    isOpen,
    error,
    toggle,
  };
}
