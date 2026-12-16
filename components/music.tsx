'use client';

import { Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { createSoundtrack, scoreUrl } from '@/lib/soundtrack';
import { GlassButton } from './glass-controls';
import { SiteCard } from './site-card';

const preference = 'lucian-music';

function supported() {
  return ['127.0.0.1', 'localhost', '[::1]'].includes(location.hostname)
    && !!window.AudioContext && !!window.DecompressionStream;
}

export function useMusic(reading: boolean, opening: boolean) {
  const player = useRef<ReturnType<typeof createSoundtrack> | null>(null);
  const [available, setAvailable] = useState(false);
  const [enabled, setEnabled] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [volume, setVolume] = useState(.26);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!supported()) return;
    try {
      const saved = JSON.parse(localStorage.getItem(preference) || '{}');
      setEnabled(saved.onEntry !== false);
      if (saved.volume >= 0 && saved.volume <= 1 && Number.isFinite(saved.volume)) setVolume(saved.volume);
    } catch {}
    const controller = new AbortController();
    void fetch(scoreUrl, { method: 'HEAD', signal: controller.signal }).then(response => {
      setAvailable(response.ok && response.headers.get('content-type') === 'application/octet-stream');
    }).catch(() => {});
    return () => {
      controller.abort();
      player.current?.dispose();
      player.current = null;
    };
  }, []);

  useEffect(() => {
    if (!available) return;
    try { localStorage.setItem(preference, JSON.stringify({ onEntry: enabled, volume })); } catch {}
  }, [available, enabled, volume]);

  useEffect(() => {
    const sync = () => player.current?.update(playing && !document.hidden, volume, reading);
    sync();
    document.addEventListener('visibilitychange', sync);
    return () => document.removeEventListener('visibilitychange', sync);
  }, [playing, volume, reading]);

  const fail = useCallback(() => {
    player.current?.dispose();
    player.current = null;
    setFailed(true);
    setPlaying(false);
  }, []);

  useEffect(() => {
    if (!opening || !available || !enabled || failed) return;
    // Decode behind the title screen. The source waits for the entry gesture.
    try { player.current ??= createSoundtrack(fail); } catch { fail(); }
  }, [opening, available, enabled, failed, fail]);

  function play() {
    // A fast click can arrive before the local HEAD check finishes.
    if (!supported() || playing) return;
    try {
      // Unlock Web Audio in the click handler, before awaiting the track.
      player.current ??= createSoundtrack(fail);
      player.current.update(true, volume, reading);
      setFailed(false);
      setEnabled(true);
      setPlaying(true);
    } catch { fail(); }
  }

  function toggle() {
    if (!playing) return play();
    setPlaying(false);
    setEnabled(false);
  }

  return { available, enabled, setEnabled, playing, play, toggle, volume, setVolume, failed };
}

export function MusicControl({ music }: { music: ReturnType<typeof useMusic> }) {
  const [open, setOpen] = useState(false);
  const host = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    function close(event: Event) {
      if (!host.current?.contains(event.target as Node)) setOpen(false);
    }
    function escape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false);
        trigger.current?.focus();
      }
    }
    document.addEventListener('pointerdown', close);
    document.addEventListener('focusin', close);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('focusin', close);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);

  const label = music.playing || open ? 'Music settings' : 'Play background music';
  return (
    <div ref={host} className="music">
      <GlassButton ref={trigger} aria-expanded={open} className="music-trigger glass-icon" title={label}
        aria-label={label} onClick={() => {
          if (!open) music.play();
          setOpen(!open);
        }}>
        {music.playing && music.volume > 0 ? <Volume2 size={18} /> : <VolumeX size={18} />}
      </GlassButton>
      {open && (
        <div role="group" aria-label="Background music" className="music-panel">
          <SiteCard className="music-card" surface="journal">
            <button type="button" aria-label={music.playing ? 'Pause music' : 'Play music'} onClick={music.toggle}>
              {music.playing ? <Pause size={15} /> : <Play size={15} />}
            </button>
            <span className="music-title">Just a Little</span>
            <input type="range" aria-label="Music volume" min={0} max={100} value={Math.round(music.volume * 100)}
              onChange={event => music.setVolume(event.currentTarget.valueAsNumber / 100)} />
            {music.failed && <small role="alert">Couldn’t load music. Press play to retry.</small>}
          </SiteCard>
        </div>
      )}
    </div>
  );
}
