'use client';

import { useState, useEffect, useCallback, useRef, use } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { supabase } from '@/lib/supabase';
import type { PlayerToken, BallPath } from '@/lib/types';

const TacticCanvas = dynamic(() => import('@/components/TacticCanvas'), { ssr: false });

interface Props {
  params: Promise<{ id: string }>;
}

export default function PlayPage({ params }: Props) {
  const { id } = use(params);
  const [players, setPlayers] = useState<PlayerToken[]>([]);
  const [ball, setBall] = useState<BallPath>({ points: [] });
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const animRef = useRef<number | null>(null);
  const startTimeRef = useRef(0);

  useEffect(() => {
    async function load() {
      const { data, error: fetchError } = await supabase
        .from('tactics')
        .select('*')
        .eq('share_id', id)
        .single();

      if (fetchError || !data) {
        setError('Tactic not found');
        setLoading(false);
        return;
      }

      setPlayers(JSON.parse(data.players));
      setBall(JSON.parse(data.ball));
      setName(data.name);
      setLoading(false);
    }
    load();
  }, [id]);

  const playAnimation = useCallback(() => {
    setIsPlaying(true);
    setProgress(0);
    startTimeRef.current = performance.now();

    function animate(time: number) {
      const elapsed = time - startTimeRef.current;
      const t = Math.min(elapsed / 3000, 1);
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

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center">
        <div className="font-mono text-mid animate-pulse">Loading tactic...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="h-screen flex items-center justify-center flex-col gap-4">
        <p className="text-red">{error}</p>
        <Link href="/" className="text-teal hover:underline text-sm">Create your own tactic</Link>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col">
      <div className="h-14 border-b border-line flex items-center justify-between px-6 shrink-0 bg-dark-2">
        <div className="flex items-center gap-4">
          <Link href="/" className="font-display font-bold text-lg">
            Kitchen<span className="text-teal">Sink</span>
          </Link>
          <span className="text-mid text-sm">{name}</span>
        </div>
        <Link
          href="/"
          className="text-sm bg-teal text-dark px-4 py-2 rounded-lg font-semibold hover:shadow-[0_0_20px_rgba(100,255,218,0.2)] transition-all"
        >
          Create Your Own
        </Link>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center bg-dark-3 p-4">
        <div className="w-full max-w-[900px]">
          <TacticCanvas
            players={players}
            ball={ball}
            onPlayersChange={() => {}}
            onBallChange={() => {}}
            isPlaying={isPlaying}
            animationProgress={progress}
            mode="move"
            selectedPlayerId={null}
            onSelectPlayer={() => {}}
          />
        </div>

        <div className="h-14 flex items-center justify-center gap-4">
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
                Play
              </>
            )}
          </button>
          <div className="w-48 h-1.5 bg-line rounded-full overflow-hidden">
            <div className="h-full bg-teal rounded-full transition-[width] duration-75" style={{ width: `${progress * 100}%` }} />
          </div>
        </div>
      </div>
    </div>
  );
}
