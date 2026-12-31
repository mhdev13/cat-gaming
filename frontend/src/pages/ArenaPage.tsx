import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Button from '../components/ui/Button';
import { evaluateTiming, generateTimingZone, type TimingZone } from '../game/core/timingEngine';
import {
  applyTimingAction,
  calculateRankings,
  isMatchOver,
  MATCH_DURATION_BY_DIFFICULTY,
  type ParticipantState,
} from '../game/core/scoreEngine';
import {
  simulateBotTiming,
  getBotActionInterval,
  getBotLineup,
  createBotPerformance,
  recordBotPerformance,
  toPerformanceData,
  type BotProfile,
  type BotPerformance,
} from '../game/ai/botSimulator';
import { createArenaRenderer, type ArenaRendererAPI } from '../game/scenes/arenaRenderer';
import { buildArenaAppearance, type ArenaCatAppearance } from '../features/cat-customizer/catCustomizer';
import { matchesApi, catsApi } from '../services/api';
import type { Difficulty, MatchResult, TimingResult } from '../types';

const DIFFICULTY_OPTIONS: Array<{ value: Difficulty; label: string; hint: string }> = [
  { value: 'easy',   label: 'Santai',  hint: 'Zona lebar, lawan lambat' },
  { value: 'normal', label: 'Normal',  hint: 'Zona sedang, lawan sigap' },
  { value: 'hard',   label: 'Sulit',   hint: 'Zona sempit, lawan ganas' },
];

const RESULT_LABELS: Record<TimingResult, { label: string; color: string }> = {
  perfect: { label: 'PERFECT!', color: 'text-yellow-400' },
  great:   { label: 'GREAT!',   color: 'text-green-400' },
  good:    { label: 'GOOD',     color: 'text-blue-400' },
  miss:    { label: 'MISS',     color: 'text-zinc-500' },
};

/** Skor & progres yang dikirim ke backend harus dibulatkan */
const pct  = (v: number) => Math.round(v * 10) / 10;
const intg = (v: number) => Math.round(v);

export default function ArenaPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // ── Difficulty (bisa diprakira dari ?difficulty=) ──────────
  const initialDifficulty = ((): Difficulty => {
    const q = searchParams.get('difficulty');
    return q === 'easy' || q === 'hard' ? q : 'normal';
  })();
  const [difficulty, setDifficulty] = useState<Difficulty>(initialDifficulty);

  const bots = useMemo<BotProfile[]>(
    () => getBotLineup(difficulty),
    [difficulty],
  );

  const matchDuration = MATCH_DURATION_BY_DIFFICULTY[difficulty];

  // ── Timing indicator & zona dinamis ───────────────────────
  const [indicatorPos, setIndicatorPos] = useState(0);
  const [zone,         setZone]         = useState<TimingZone>(() => generateTimingZone(difficulty));
  const [lastResult,   setLastResult]   = useState<TimingResult | null>(null);

  // ── Participants ───────────────────────────────────────────
  const [participants, setParticipants] = useState<ParticipantState[]>(() => [
    { id: 'player', score: 0, foodProgress: 0 },
    ...bots.map((b) => ({ id: b.botKey, score: 0, foodProgress: 0 })),
  ]);
  // Reset peserta & zona saat difficulty berubah (sebelum mulai)
  useEffect(() => {
    if (started) return;
    setParticipants([{ id: 'player', score: 0, foodProgress: 0 },
      ...getBotLineup(difficulty).map((b) => ({ id: b.botKey, score: 0, foodProgress: 0 }))]);
    setZone(generateTimingZone(difficulty));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [difficulty]);

  // ── Match state ────────────────────────────────────────────
  const [timeLeft, setTimeLeft] = useState(matchDuration);
  const [started,  setStarted]  = useState(false);
  const [finished, setFinished] = useState(false);
  const [saving,   setSaving]   = useState(false);
  const [saveError, setSaveError] = useState(false);

  // ── Three.js refs ──────────────────────────────────────────
  const canvasRef    = useRef<HTMLCanvasElement>(null);
  const rendererRef  = useRef<ArenaRendererAPI | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // ── Game refs ─────────────────────────────────────────────
  const rafRef          = useRef<number>(0);
  const botTimers       = useRef<ReturnType<typeof setTimeout>[]>([]);
  const matchIdRef      = useRef<number | null>(null);
  const difficultyRef   = useRef(difficulty);
  const participantsRef = useRef(participants);
  const zoneRef         = useRef(zone);
  const perfRef         = useRef<Record<string, BotPerformance>>({});
  const elapsedRef      = useRef(0);

  participantsRef.current = participants;
  zoneRef.current         = zone;
  difficultyRef.current   = difficulty;

  // ── Kucing aktif pemain → appearance arena ─────────────────
  const pendingAppearance = useRef<ArenaCatAppearance | null>(null);
  const [activeCatName, setActiveCatName] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    catsApi.list()
      .then((r) => {
        if (cancelled) return;
        const active = r.data.find((c) => c.is_active) ?? r.data[0] ?? null;
        if (!active) return;
        setActiveCatName(active.cat_name);
        const appearance = buildArenaAppearance(active);
        pendingAppearance.current = appearance;
        rendererRef.current?.applyPlayerAppearance(appearance);
      })
      .catch(() => { /* arena tetap memakai preset default */ });
    return () => { cancelled = true; };
  }, []);

  // ── Init Three.js renderer ────────────────────────────────
  useEffect(() => {
    const canvas    = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const { width, height } = container.getBoundingClientRect();
    const api = createArenaRenderer(canvas, width || 640, height || 320);
    rendererRef.current = api;
    if (pendingAppearance.current) {
      api.applyPlayerAppearance(pendingAppearance.current);
    }

    return () => {
      api.dispose();
      rendererRef.current = null;
    };
  }, []);

  // ── Mulai pertandingan (button) ────────────────────────────
  const handleStart = useCallback(async () => {
    // Catat match ke backend; jika gagal tetap main lokal.
    setSaving(true);
    try {
      const res = await matchesApi.start(difficultyRef.current);
      matchIdRef.current = res.data.id ?? null;
      setSaveError(false);
    } catch {
      matchIdRef.current = null;
      setSaveError(true);
    } finally {
      setSaving(false);
    }

    perfRef.current = {};
    bots.forEach((b) => { perfRef.current[b.botKey] = createBotPerformance(); });
    elapsedRef.current = 0;
    setTimeLeft(matchDuration);
    setIndicatorPos(0);
    setZone(generateTimingZone(difficultyRef.current));
    setStarted(true);
  }, [bots, matchDuration]);

  // ── Timing indicator + timer + zona per sweep ─────────────
  useEffect(() => {
    if (!started || finished) return;

    const SPEED = 60;
    let pos = 0;
    let dir = 1;
    let remaining = matchDuration;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      elapsedRef.current += dt;

      pos += dir * SPEED * dt;
      if (pos >= 100) { pos = 100; dir = -1; }
      if (pos <= 0)   { pos = 0;   dir =  1; }
      // Sweep baru → zona target baru
      if (pos === 0 || pos === 100) {
        const nextZone = generateTimingZone(difficultyRef.current);
        zoneRef.current = nextZone;
        setZone(nextZone);
      }

      remaining -= dt;

      const parts = participantsRef.current;
      setIndicatorPos(pos);
      setTimeLeft(Math.max(0, remaining));
      rendererRef.current?.updateParticipants(parts.map((p) => p.foodProgress));

      if (isMatchOver(parts, remaining)) {
        setFinished(true);
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [started, finished]);

  // ── Bot timers ────────────────────────────────────────────
  useEffect(() => {
    if (!started || finished) return;
    const timers: ReturnType<typeof setTimeout>[] = [];

    bots.forEach((bot, i) => {
      const slot = i + 1;
      const schedule = () => {
        const interval = getBotActionInterval(difficultyRef.current, bot);
        const t = setTimeout(() => {
          if (finished) return;
          const result = simulateBotTiming(difficultyRef.current, bot);
          perfRef.current[bot.botKey] = recordBotPerformance(perfRef.current[bot.botKey], result);
          setParticipants((prev) =>
            prev.map((p) =>
              p.id === bot.botKey ? applyTimingAction(p, result, interval / 1000) : p,
            ),
          );
          rendererRef.current?.onBotAction(slot, result);
          schedule();
        }, interval);
        timers.push(t);
      };
      schedule();
    });

    botTimers.current = timers;
    return () => timers.forEach(clearTimeout);
  }, [started, finished, bots]);

  // ── Renderer: mulai ───────────────────────────────────────
  useEffect(() => {
    if (started) rendererRef.current?.startMatch();
  }, [started]);

  // ── Selesai: kirim hasil + navigasi ────────────────────────
  useEffect(() => {
    if (!finished) return;
    botTimers.current.forEach(clearTimeout);

    const rankings = calculateRankings(participantsRef.current);
    const player   = rankings.find((r) => r.id === 'player')!;
    const duration = Math.max(1, Math.round(elapsedRef.current));

    // opponents payload dari state bot terakhir
    const opponents: MatchResult['opponents'] = bots.map((bot) => {
      const state = rankings.find((r) => r.id === bot.botKey)!;
      return {
        bot_key:         bot.botKey,
        bot_name:        bot.name,
        difficulty:      difficultyRef.current,
        final_score:     intg(state.score),
        food_progress:   pct(state.foodProgress),
        final_rank:      state.rank,
        performance_data: toPerformanceData(perfRef.current[bot.botKey] ?? createBotPerformance()),
      };
    });

    const result: MatchResult = {
      playerScore:    intg(player.score),
      playerProgress: pct(player.foodProgress),
      playerRank:     player.rank,
      durationSeconds: duration,
      opponents,
    };

    // Fallback tampilan lokal (juga dipakai bila matchId tak tersedia)
    sessionStorage.setItem(
      'lastMatchResult',
      JSON.stringify({
        rankings,
        player,
        duration,
        difficulty: difficultyRef.current,
        names: Object.fromEntries(bots.map((b) => [b.botKey, b.name])),
      }),
    );

    const winnerSlot = rankings[0].id === 'player' ? 0 : bots.findIndex((b) => b.botKey === rankings[0].id) + 1;
    rendererRef.current?.endMatch(winnerSlot);

    const matchId = matchIdRef.current;
    const finish = () => navigate(`/result/${matchId ?? 'local'}`);

    if (matchId) {
      matchesApi
        .complete(matchId, result)
        .then(finish)
        .catch(() => { setSaveError(true); setTimeout(finish, 1200); });
    } else {
      setSaveError(true);
      const timer = setTimeout(finish, 2500);
      return () => clearTimeout(timer);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finished]);

  // ── Overlay FPS (preferensi dari Settings, kunci localStorage) ──
  const [showFps, setShowFps] = useState(() => localStorage.getItem('pref_showFps') === '1');
  const [fps,      setFps]    = useState(0);

  useEffect(() => {
    if (!showFps) return;
    const timer = setInterval(() => {
      setFps(rendererRef.current?.getFps() ?? 0);
    }, 1000);
    return () => clearInterval(timer);
  }, [showFps]);

  // Ikuti perubahan preferensi (mis. dari tab lain / halaman Settings).
  useEffect(() => {
    const onStorage = () => setShowFps(localStorage.getItem('pref_showFps') === '1');
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  // ── Aksi pemain ───────────────────────────────────────────
  const handleAction = useCallback(() => {
    if (!started || finished) return;
    const result = evaluateTiming(indicatorPos, zoneRef.current);
    setLastResult(result);
    setParticipants((prev) =>
      prev.map((p) => p.id === 'player' ? applyTimingAction(p, result, 0.1) : p),
    );
    rendererRef.current?.onPlayerAction(result);
    setTimeout(() => setLastResult(null), 600);
  }, [started, finished, indicatorPos]);

  // Keyboard shortcut (Space)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space') { e.preventDefault(); handleAction(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleAction]);

  const rankings = calculateRankings(participants);

  return (
    <div className="min-h-screen bg-zinc-950 text-white flex flex-col select-none">
      {/* Header */}
      <div className="flex items-center justify-between px-4 pt-4 pb-2">
        <div className="flex items-center gap-2">
          <span className="font-black text-orange-500">🐱 Arena</span>
          <button
            onClick={() => navigate('/dashboard')}
            className="text-xs px-2.5 py-1 rounded-full border border-zinc-700 text-zinc-300 hover:text-white hover:border-orange-500/50 transition"
          >
            🏠 Menu
          </button>
        </div>
        <span
          className={`font-mono text-lg font-bold ${
            started && timeLeft < 10 ? 'text-red-400 animate-pulse' : 'text-white'
          }`}
        >
          {Math.ceil(timeLeft)}s
        </span>
      </div>

      {/* Scoreboard */}
      <div className="px-4 pb-3 grid grid-cols-4 gap-2">
        {rankings.map((p, i) => {
          const bot  = bots.find((b) => b.botKey === p.id);
          const name = p.id === 'player'
            ? (activeCatName ? `Kamu · ${activeCatName}` : 'Kamu')
            : (bot?.name ?? p.id);
          return (
            <div
              key={p.id}
              className={`rounded-xl p-2 text-center ${
                p.id === 'player'
                  ? 'bg-orange-500/20 border border-orange-500/40'
                  : 'bg-zinc-900'
              }`}
            >
              <p className="text-xs text-zinc-400 truncate">{name}</p>
              <p className="text-xs text-zinc-500">#{i + 1}</p>
              <div className="mt-1 h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    p.id === 'player' ? 'bg-orange-500' : 'bg-zinc-500'
                  }`}
                  style={{ width: `${p.foodProgress}%` }}
                />
              </div>
              <p className="text-xs text-zinc-300 mt-1">{Math.round(p.foodProgress)}%</p>
            </div>
          );
        })}
      </div>

      {/* ── 3D Canvas ─────────────────────────────────────── */}
      <div
        ref={containerRef}
        className="relative mx-4 rounded-2xl overflow-hidden bg-zinc-900"
        style={{ height: '340px' }}
      >
        <canvas ref={canvasRef} className="w-full h-full block" style={{ display: 'block' }} />

        {showFps && (
          <div className="absolute top-2 left-2 rounded-lg bg-black/60 px-2 py-1 font-mono text-xs text-lime-300 pointer-events-none">
            {fps} FPS
          </div>
        )}

        {lastResult && (
          <div
            className={`absolute top-4 left-1/2 -translate-x-1/2 text-2xl font-black animate-bounce pointer-events-none ${RESULT_LABELS[lastResult].color}`}
          >
            {RESULT_LABELS[lastResult].label}
          </div>
        )}

        {finished && (
          <div className="absolute inset-0 bg-black/70 flex items-center justify-center pointer-events-none">
            <div className="text-center">
              <p className="text-3xl font-black text-orange-400 mb-1">Selesai!</p>
              <p className="text-zinc-400 text-sm">Menghitung hasil…</p>
            </div>
          </div>
        )}
      </div>

      {/* ── Difficulty + timing + aksi ───────────────────── */}
      <div className="px-4 py-5">
        {!started ? (
          <>
            {/* Difficulty selector */}
            <p className="text-xs font-semibold text-zinc-500 uppercase tracking-widest mb-2">
              Tingkat kesulitan
            </p>
            <div className="grid grid-cols-3 gap-2 mb-4">
              {DIFFICULTY_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => setDifficulty(opt.value)}
                  className={`rounded-2xl px-3 py-3 text-left border-2 transition-all ${
                    difficulty === opt.value
                      ? 'border-orange-500 bg-orange-500/15'
                      : 'border-zinc-800 bg-zinc-900 hover:border-zinc-600'
                  }`}
                >
                  <p className={`font-bold text-sm ${difficulty === opt.value ? 'text-orange-300' : 'text-white'}`}>
                    {opt.label}
                  </p>
                  <p className="text-[11px] text-zinc-500 leading-tight mt-0.5">{opt.hint}</p>
                  <p className="text-[11px] text-zinc-600 mt-1">
                    {MATCH_DURATION_BY_DIFFICULTY[opt.value]} detik
                  </p>
                </button>
              ))}
            </div>

            {saveError && (
              <p className="mb-3 text-xs text-amber-400 bg-amber-500/10 border border-amber-500/20 rounded-lg px-3 py-2">
                Tidak bisa mencatat pertandingan ke server — hasil tidak akan tersimpan.
              </p>
            )}

            <Button
              size="lg"
              className="w-full"
              loading={saving}
              onClick={() => { void handleStart(); }}
            >
              🚀 Mulai!
            </Button>
          </>
        ) : (
          <>
            {/* Track dengan zona dinamis */}
            <div className="relative h-6 bg-zinc-800 rounded-full overflow-hidden mb-4">
              <div
                className="absolute inset-y-0 bg-blue-500/20"
                style={{
                  left:  `${zone.good[0]}%`,
                  width: `${zone.good[1] - zone.good[0]}%`,
                }}
              />
              <div
                className="absolute inset-y-0 bg-green-500/30"
                style={{
                  left:  `${zone.great[0]}%`,
                  width: `${zone.great[1] - zone.great[0]}%`,
                }}
              />
              <div
                className="absolute inset-y-0 bg-yellow-500/40"
                style={{
                  left:  `${zone.perfect[0]}%`,
                  width: `${zone.perfect[1] - zone.perfect[0]}%`,
                }}
              />
              <div
                className="absolute top-1/2 w-5 h-5 rounded-full bg-white shadow-lg shadow-white/50"
                style={{ left: `${indicatorPos}%`, transform: 'translate(-50%, -50%)' }}
              />
            </div>

            <button
              onClick={handleAction}
              className="w-full h-16 rounded-2xl bg-orange-500 hover:bg-orange-400 active:scale-95 text-white font-black text-xl transition-all shadow-lg shadow-orange-500/40"
            >
              🍴 MAKAN!
            </button>
            <p className="text-center text-xs text-zinc-600 mt-2">
              Tekan tombol atau Spasi
            </p>
          </>
        )}
      </div>
    </div>
  );
}
