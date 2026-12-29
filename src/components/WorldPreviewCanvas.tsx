import React, { useEffect, useRef } from 'react';
import { INITIAL_TASKS, TRACKS, type PixelPetId, type WorldId } from '../types';
import { renderNawahScreen } from '../canvas/screenRenderer';

interface WorldPreviewCanvasProps {
  world: WorldId;
  pixelPet?: PixelPetId;
  className?: string;
}

export const WorldPreviewCanvas: React.FC<WorldPreviewCanvasProps> = ({
  world,
  pixelPet = 'fox',
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastDraw = 0;

    const tick = (now: number) => {
      if (now - lastDraw >= 45) {
        lastDraw = now;
        renderNawahScreen(ctx, {
          screenMode: 'buddy',
          world,
          pixelPet,
          mood: 'happy',
          xp: 68,
          level: 30,
          deckApp: 'vscode',
          deckPage: 0,
          deckFlashIndex: null,
          tasks: INITIAL_TASKS,
          media: {
            title: TRACKS[0].title,
            artist: TRACKS[0].artist,
            playing: true,
            volume: 72,
            muted: false,
            silentMode: false,
            progress: 0.42,
            trackIndex: 0,
          },
          pomo: {
            running: true,
            secondsLeft: 24 * 60 + 18,
            totalSeconds: 25 * 60,
            phase: 'focus',
          },
          feedProgress: 0,
          timeMs: now,
        });
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [world, pixelPet]);

  return (
    <canvas
      ref={canvasRef}
      width={640}
      height={480}
      className={`block h-full w-full object-cover ${className}`}
    />
  );
};
