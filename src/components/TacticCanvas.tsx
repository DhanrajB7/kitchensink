'use client';

import { useRef, useState, useEffect, useCallback } from 'react';
import { drawPitch, toPixel, toPct } from '@/lib/pitch';
import type { PlayerToken, BallPath, Point } from '@/lib/types';

interface Props {
  players: PlayerToken[];
  ball: BallPath;
  onPlayersChange: (players: PlayerToken[]) => void;
  onBallChange: (ball: BallPath) => void;
  isPlaying: boolean;
  animationProgress: number;
  mode: 'move' | 'draw-player' | 'draw-ball';
  selectedPlayerId: string | null;
  onSelectPlayer: (id: string | null) => void;
}

const PLAYER_RADIUS = 16;

export default function TacticCanvas({
  players, ball, onPlayersChange, onBallChange,
  isPlaying, animationProgress, mode, selectedPlayerId, onSelectPlayer,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 900, h: 600 });
  const [dragging, setDragging] = useState<string | null>(null);
  const [drawing, setDrawing] = useState(false);

  // Resize handler
  useEffect(() => {
    function handleResize() {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const w = Math.floor(rect.width);
      const h = Math.floor(w * 0.667); // 3:2 aspect ratio
      setSize({ w, h });
    }
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Interpolate position along a path
  const interpolatePath = useCallback((start: Point, path: Point[], t: number): Point => {
    if (path.length === 0) return start;
    const allPoints = [start, ...path];
    const totalSegments = allPoints.length - 1;
    if (totalSegments === 0) return start;

    const segIdx = Math.min(Math.floor(t * totalSegments), totalSegments - 1);
    const segT = (t * totalSegments) - segIdx;

    const from = allPoints[segIdx];
    const to = allPoints[segIdx + 1];
    return {
      x: from.x + (to.x - from.x) * segT,
      y: from.y + (to.y - from.y) * segT,
    };
  }, []);

  // Draw everything
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = size.w;
    canvas.height = size.h;

    // Draw pitch
    drawPitch(ctx, size.w, size.h);

    const px = (pct: number) => toPixel(pct, size.w);
    const py = (pct: number) => toPixel(pct, size.h);

    // Draw paths
    if (!isPlaying) {
      // Player paths
      players.forEach((player) => {
        if (player.path.length === 0) return;
        ctx.beginPath();
        ctx.moveTo(px(player.x), py(player.y));
        player.path.forEach((pt) => {
          ctx.lineTo(px(pt.x), py(pt.y));
        });
        ctx.strokeStyle = player.team === 'home'
          ? 'rgba(255, 255, 255, 0.4)'
          : 'rgba(255, 100, 100, 0.4)';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        ctx.stroke();
        ctx.setLineDash([]);

        // Arrow at end
        if (player.path.length >= 1) {
          const last = player.path[player.path.length - 1];
          const prev = player.path.length >= 2 ? player.path[player.path.length - 2] : { x: player.x, y: player.y };
          const angle = Math.atan2(py(last.y) - py(prev.y), px(last.x) - px(prev.x));
          const arrowLen = 10;
          ctx.beginPath();
          ctx.moveTo(px(last.x), py(last.y));
          ctx.lineTo(px(last.x) - arrowLen * Math.cos(angle - 0.4), py(last.y) - arrowLen * Math.sin(angle - 0.4));
          ctx.moveTo(px(last.x), py(last.y));
          ctx.lineTo(px(last.x) - arrowLen * Math.cos(angle + 0.4), py(last.y) - arrowLen * Math.sin(angle + 0.4));
          ctx.strokeStyle = player.team === 'home' ? 'rgba(255,255,255,0.5)' : 'rgba(255,100,100,0.5)';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      });

      // Ball path
      if (ball.points.length >= 2) {
        ctx.beginPath();
        ctx.moveTo(px(ball.points[0].x), py(ball.points[0].y));
        ball.points.slice(1).forEach((pt) => ctx.lineTo(px(pt.x), py(pt.y)));
        ctx.strokeStyle = 'rgba(255, 200, 50, 0.5)';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([4, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    // Draw players
    players.forEach((player) => {
      let drawX = player.x;
      let drawY = player.y;

      if (isPlaying && player.path.length > 0) {
        const pos = interpolatePath({ x: player.x, y: player.y }, player.path, animationProgress);
        drawX = pos.x;
        drawY = pos.y;
      }

      const cx = px(drawX);
      const cy = py(drawY);
      const r = PLAYER_RADIUS;

      // Glow for selected
      if (selectedPlayerId === player.id && !isPlaying) {
        ctx.beginPath();
        ctx.arc(cx, cy, r + 4, 0, Math.PI * 2);
        ctx.strokeStyle = '#64ffda';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Circle
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = player.team === 'home' ? '#ffffff' : '#e74c3c';
      ctx.fill();
      ctx.strokeStyle = player.team === 'home' ? 'rgba(0,0,0,0.3)' : 'rgba(0,0,0,0.3)';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Label
      ctx.fillStyle = player.team === 'home' ? '#1a1a1a' : '#ffffff';
      ctx.font = 'bold 9px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(player.label, cx, cy);
    });

    // Draw ball during animation
    if (isPlaying && ball.points.length >= 2) {
      const ballPos = interpolatePath(ball.points[0], ball.points.slice(1), animationProgress);
      const bx = px(ballPos.x);
      const by = py(ballPos.y);

      ctx.beginPath();
      ctx.arc(bx, by, 7, 0, Math.PI * 2);
      ctx.fillStyle = '#ffd700';
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.4)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }, [players, ball, size, isPlaying, animationProgress, selectedPlayerId, interpolatePath]);

  function getCanvasPos(e: React.MouseEvent): Point {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: toPct(e.clientX - rect.left, size.w),
      y: toPct(e.clientY - rect.top, size.h),
    };
  }

  function findPlayerAt(pos: Point): PlayerToken | null {
    const threshold = toPct(PLAYER_RADIUS + 5, Math.min(size.w, size.h));
    return players.find((p) => {
      const dist = Math.sqrt((p.x - pos.x) ** 2 + (p.y - pos.y) ** 2);
      return dist < threshold;
    }) || null;
  }

  function handleMouseDown(e: React.MouseEvent) {
    if (isPlaying) return;
    const pos = getCanvasPos(e);

    if (mode === 'move') {
      const player = findPlayerAt(pos);
      if (player) {
        setDragging(player.id);
        onSelectPlayer(player.id);
      } else {
        onSelectPlayer(null);
      }
    } else if (mode === 'draw-player' && selectedPlayerId) {
      setDrawing(true);
      const updated = players.map((p) =>
        p.id === selectedPlayerId ? { ...p, path: [pos] } : p
      );
      onPlayersChange(updated);
    } else if (mode === 'draw-ball') {
      setDrawing(true);
      onBallChange({ points: [pos] });
    }
  }

  function handleMouseMove(e: React.MouseEvent) {
    if (isPlaying) return;
    const pos = getCanvasPos(e);

    if (mode === 'move' && dragging) {
      const updated = players.map((p) =>
        p.id === dragging ? { ...p, x: pos.x, y: pos.y } : p
      );
      onPlayersChange(updated);
    } else if (mode === 'draw-player' && drawing && selectedPlayerId) {
      const updated = players.map((p) =>
        p.id === selectedPlayerId ? { ...p, path: [...p.path, pos] } : p
      );
      onPlayersChange(updated);
    } else if (mode === 'draw-ball' && drawing) {
      onBallChange({ points: [...ball.points, pos] });
    }
  }

  function handleMouseUp() {
    setDragging(null);
    setDrawing(false);
    // Simplify paths by sampling every Nth point
    if (mode === 'draw-player' && selectedPlayerId) {
      const updated = players.map((p) => {
        if (p.id !== selectedPlayerId) return p;
        return { ...p, path: simplifyPath(p.path, 8) };
      });
      onPlayersChange(updated);
    } else if (mode === 'draw-ball') {
      onBallChange({ points: simplifyPath(ball.points, 8) });
    }
  }

  return (
    <div ref={containerRef} className="w-full">
      <canvas
        ref={canvasRef}
        width={size.w}
        height={size.h}
        className="rounded-xl cursor-crosshair w-full"
        style={{ height: size.h }}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      />
    </div>
  );
}

function simplifyPath(path: Point[], every: number): Point[] {
  if (path.length <= 2) return path;
  const result: Point[] = [];
  for (let i = 0; i < path.length; i += every) {
    result.push(path[i]);
  }
  if (result[result.length - 1] !== path[path.length - 1]) {
    result.push(path[path.length - 1]);
  }
  return result;
}
