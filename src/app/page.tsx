'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { formations } from '@/lib/formations';
import { supabase } from '@/lib/supabase';
import { nanoid } from 'nanoid';
import type { PlayerToken, BallPath } from '@/lib/types';

const TacticCanvas = dynamic(() => import('@/components/TacticCanvas'), { ssr: false });

type Mode = 'move' | 'draw-player' | 'draw-ball';

function createPlayersFromFormation(formationIdx: number): PlayerToken[] {
  const f = formations[formationIdx];
  const homePlayers = f.home.map((p, i) => ({
    id: `home-${i}`,
    x: p.x,
    y: p.y,
    team: 'home' as const,
    label: p.label,
    path: [],
  }));
  const awayPlayers = f.away.map((p, i) => ({
    id: `away-${i}`,
    x: p.x,
    y: p.y,
    team: 'away' as const,
    label: p.label,
    path: [],
  }));
  return [...homePlayers, ...awayPlayers];
}

export default function Home() {
  const [players, setPlayers] = useState<PlayerToken[]>(() => createPlayersFromFormation(0));
  const [ball, setBall] = useState<BallPath>({ points: [] });
  const [mode, setMode] = useState<Mode>('move');
  const [selectedPlayerId, setSelectedPlayerId] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [formationIdx, setFormationIdx] = useState(0);
  const [saving, setSaving] = useState(false);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [tacticName, setTacticName] = useState('My Tactic');
  const animRef = useRef<number | null>(null);
  const startTimeRef = useRef(0);

  const ANIM_DURATION = 3000; // 3 seconds

  const playAnimation = useCallback(() => {
    setIsPlaying(true);
    setProgress(0);
    startTimeRef.current = performance.now();

    function animate(time: number) {
      const elapsed = time - startTimeRef.current;
      const t = Math.min(elapsed / ANIM_DURATION, 1);
      setProgress(t);
      if (t < 1) {
        animRef.current = requestAnimationFrame(animate);
      } else {
        setIsPlaying(false);
      }
    }
    animRef.current = requestAnimationFrame(animate);
  }, []);

  const stopAnimation = useCallback(() => {
    if (animRef.current) cancelAnimationFrame(animRef.current);
    setIsPlaying(false);
    setProgress(0);
  }, []);

  function loadFormation(idx: number) {
    setFormationIdx(idx);
    setPlayers(createPlayersFromFormation(idx));
    setBall({ points: [] });
    setSelectedPlayerId(null);
    stopAnimation();
  }

  function clearPaths() {
    setPlayers(players.map((p) => ({ ...p, path: [] })));
    setBall({ points: [] });
    stopAnimation();
  }

  function clearSelectedPath() {
    if (!selectedPlayerId) return;
    setPlayers(players.map((p) => p.id === selectedPlayerId ? { ...p, path: [] } : p));
  }

  async function handleSave() {
    setSaving(true);
    setShareUrl(null);
    const shareId = nanoid(10);

    const { error } = await supabase.from('tactics').insert({
      share_id: shareId,
      name: tacticName,
      players: JSON.stringify(players),
      ball: JSON.stringify(ball),
    });

    if (error) {
      console.error('Save error:', error);
      setSaving(false);
      return;
    }

    const url = `${window.location.origin}/play/${shareId}`;
    setShareUrl(url);
    navigator.clipboard.writeText(url);
    setSaving(false);
  }

  // Keyboard shortcuts
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === '1') setMode('move');
      if (e.key === '2') setMode('draw-player');
      if (e.key === '3') setMode('draw-ball');
      if (e.key === ' ') { e.preventDefault(); isPlaying ? stopAnimation() : playAnimation(); }
      if (e.key === 'Escape') { setSelectedPlayerId(null); setMode('move'); }
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isPlaying, playAnimation, stopAnimation]);

  const selectedPlayer = players.find((p) => p.id === selectedPlayerId);

  return (
    <div className="h-screen flex flex-col">
      {/* Top bar */}
      <div className="h-14 border-b border-line flex items-center justify-between px-4 shrink-0 bg-dark-2">
        <div className="flex items-center gap-4">
          <Link href="/" className="font-display font-bold text-lg">
            Kitchen<span className="text-teal">Sink</span>
          </Link>
          <input
            type="text"
            value={tacticName}
            onChange={(e) => setTacticName(e.target.value)}
            className="bg-transparent border-b border-transparent hover:border-line focus:border-teal text-sm text-mid focus:text-light outline-none px-1 py-0.5 w-40 transition-colors"
          />
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-2 bg-teal text-dark px-4 py-2 rounded-lg text-sm font-semibold hover:shadow-[0_0_20px_rgba(100,255,218,0.2)] transition-all disabled:opacity-50"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 12v8a2 2 0 002 2h12a2 2 0 002-2v-8M16 6l-4-4-4 4M12 2v13"/></svg>
            {saving ? 'Saving...' : 'Save & Share'}
          </button>
        </div>
      </div>

      {shareUrl && (
        <div className="bg-teal/10 border-b border-teal/20 px-4 py-2 flex items-center justify-between text-sm">
          <span className="text-teal">Link copied to clipboard!</span>
          <span className="font-mono text-xs text-mid truncate ml-4">{shareUrl}</span>
        </div>
      )}

      <div className="flex-1 flex overflow-hidden">
        {/* Left toolbar */}
        <div className="w-56 shrink-0 border-r border-line bg-panel p-4 overflow-y-auto">
          {/* Mode selector */}
          <div className="mb-6">
            <div className="text-xs text-dim font-mono mb-2">TOOL</div>
            <div className="space-y-1">
              {([
                { key: 'move' as Mode, label: 'Move Players', shortcut: '1', icon: '✋' },
                { key: 'draw-player' as Mode, label: 'Draw Path', shortcut: '2', icon: '✏️' },
                { key: 'draw-ball' as Mode, label: 'Ball Path', shortcut: '3', icon: '⚽' },
              ]).map((tool) => (
                <button
                  key={tool.key}
                  onClick={() => setMode(tool.key)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm transition-colors ${
                    mode === tool.key
                      ? 'bg-teal/10 text-teal border border-teal/30'
                      : 'text-mid hover:bg-dark-3 border border-transparent'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span>{tool.icon}</span>
                    <span>{tool.label}</span>
                  </span>
                  <span className="font-mono text-xs text-dim">{tool.shortcut}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Formation presets */}
          <div className="mb-6">
            <div className="text-xs text-dim font-mono mb-2">FORMATION</div>
            <div className="space-y-1">
              {formations.map((f, i) => (
                <button
                  key={f.name}
                  onClick={() => loadFormation(i)}
                  className={`w-full px-3 py-2 rounded-lg text-sm text-left transition-colors ${
                    formationIdx === i
                      ? 'bg-dark-3 text-light border border-line'
                      : 'text-dim hover:text-mid hover:bg-dark-3 border border-transparent'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {/* Selected player info */}
          {selectedPlayer && (
            <div className="mb-6">
              <div className="text-xs text-dim font-mono mb-2">SELECTED</div>
              <div className="bg-dark-3 border border-line rounded-lg p-3 text-sm">
                <div className="flex items-center gap-2 mb-2">
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[8px] font-bold ${
                    selectedPlayer.team === 'home' ? 'bg-white text-dark' : 'bg-red text-white'
                  }`}>
                    {selectedPlayer.label.slice(0, 2)}
                  </div>
                  <span className="font-medium">{selectedPlayer.label}</span>
                  <span className="text-dim text-xs">({selectedPlayer.team})</span>
                </div>
                <div className="text-xs text-dim mb-2">
                  Path: {selectedPlayer.path.length} points
                </div>
                <button
                  onClick={clearSelectedPath}
                  className="text-xs text-red hover:underline"
                >
                  Clear path
                </button>
              </div>
            </div>
          )}

          {/* Actions */}
          <div>
            <div className="text-xs text-dim font-mono mb-2">ACTIONS</div>
            <div className="space-y-1">
              <button
                onClick={clearPaths}
                className="w-full px-3 py-2 rounded-lg text-sm text-mid hover:bg-dark-3 text-left transition-colors"
              >
                Clear All Paths
              </button>
              <button
                onClick={() => loadFormation(formationIdx)}
                className="w-full px-3 py-2 rounded-lg text-sm text-mid hover:bg-dark-3 text-left transition-colors"
              >
                Reset Positions
              </button>
            </div>
          </div>

          {/* Keyboard shortcuts */}
          <div className="mt-6 pt-4 border-t border-line">
            <div className="text-xs text-dim font-mono mb-2">SHORTCUTS</div>
            <div className="space-y-1 text-xs text-dim">
              <div className="flex justify-between"><span>Space</span><span>Play/Stop</span></div>
              <div className="flex justify-between"><span>1 / 2 / 3</span><span>Switch tool</span></div>
              <div className="flex justify-between"><span>Esc</span><span>Deselect</span></div>
            </div>
          </div>
        </div>

        {/* Canvas area */}
        <div className="flex-1 flex flex-col bg-dark-3 p-4">
          <div className="flex-1 flex items-center justify-center">
            <div className="w-full max-w-[1000px]">
              <TacticCanvas
                players={players}
                ball={ball}
                onPlayersChange={setPlayers}
                onBallChange={setBall}
                isPlaying={isPlaying}
                animationProgress={progress}
                mode={mode}
                selectedPlayerId={selectedPlayerId}
                onSelectPlayer={setSelectedPlayerId}
              />
            </div>
          </div>

          {/* Playback controls */}
          <div className="h-14 flex items-center justify-center gap-4 shrink-0">
            <button
              onClick={isPlaying ? stopAnimation : playAnimation}
              className="flex items-center gap-2 bg-teal text-dark px-6 py-2.5 rounded-xl font-display font-semibold text-sm hover:shadow-[0_0_20px_rgba(100,255,218,0.2)] transition-all"
            >
              {isPlaying ? (
                <>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>
                  Stop
                </>
              ) : (
                <>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
                  Play Animation
                </>
              )}
            </button>

            {/* Progress bar */}
            <div className="w-48 h-1.5 bg-line rounded-full overflow-hidden">
              <div
                className="h-full bg-teal rounded-full transition-[width] duration-75"
                style={{ width: `${progress * 100}%` }}
              />
            </div>

            <span className="font-mono text-xs text-dim w-8">{Math.round(progress * 100)}%</span>
          </div>
        </div>
      </div>
    </div>
  );
}
