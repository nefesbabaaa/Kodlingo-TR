import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Car,
  CheckCircle2,
  Coins,
  Flame,
  HelpCircle,
  Pause,
  Play,
  Radio,
  Volume2,
  VolumeX,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import { COURSE_MAP, COURSES } from '../data/curriculum';
import type { CheckResult, CourseId, LessonUnit, ProgressState } from '../types/curriculum';
import { checkUnitCode } from '../utils/codeChecker';
import { CityAudio } from '../game/cityAudio';
import {
  computeMissionReward,
  getLearnedCourseIds,
  loadCitySave,
  pickMissionUnit,
  saveCitySave,
  type CityGameSave,
} from '../game/cityMissions';
import {
  CAR_SPECS,
  H_ROADS,
  ROAD_WIDTH,
  SIDEWALK,
  V_ROADS,
  WATER_TOP,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  buildCityLayout,
  getDistrictName,
  isPointBlocked,
  type CarSpec,
  type CityLayout,
  type MissionSpot,
} from '../game/cityWorld';

type GameMode = 'TITLE_MENU' | 'PLAYING' | 'MISSION' | 'GARAGE' | 'PAUSED';

interface CityGameViewProps {
  progress: ProgressState;
  onAwardXp: (xpAmount: number) => void;
  onBackToHub: () => void;
}

interface ActiveMissionState {
  unit: LessonUnit;
  spot: MissionSpot;
  code: string;
  showHint: boolean;
  result: CheckResult | null;
  wonReward: { cash: number; xp: number; multiplier: number } | null;
}

interface RuntimeState {
  playerX: number;
  playerY: number;
  playerAngle: number;
  carX: number;
  carY: number;
  carAngle: number;
  carSpeed: number;
  inCar: boolean;
  nitro: number;
  camX: number;
  camY: number;
  walkPhase: number;
  nextRadioSec: number;
  toast: { text: string; color: string; until: number } | null;
  sparks: { x: number; y: number; vx: number; vy: number; life: number; color: string }[];
  keys: Set<string>;
}

const DISPATCH_INTERVAL_SEC = 34;

export function CityGameView({ progress, onAwardXp, onBackToHub }: CityGameViewProps) {
  const [save, setSave] = useState<CityGameSave>(() => loadCitySave());
  const [mode, setMode] = useState<GameMode>('TITLE_MENU');
  const [soundOn, setSoundOn] = useState(true);
  const [combo, setCombo] = useState(0);
  const [nitroPct, setNitroPct] = useState(100);
  const [speedKmh, setSpeedKmh] = useState(0);
  const [inCarHud, setInCarHud] = useState(true);
  const [districtHud, setDistrictHud] = useState('Merkez Park');
  const [nextCallSec, setNextCallSec] = useState(DISPATCH_INTERVAL_SEC);
  const [nearbyPrompt, setNearbyPrompt] = useState<{ kind: 'car' | 'mission'; label: string } | null>(null);
  const [mission, setMission] = useState<ActiveMissionState | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const layoutRef = useRef<CityLayout>(buildCityLayout());
  const audioRef = useRef<CityAudio | null>(null);
  const recentUnitsRef = useRef<string[]>([]);
  const modeRef = useRef<GameMode>(mode);
  const saveRef = useRef<CityGameSave>(save);
  const progressRef = useRef<ProgressState>(progress);
  const activeMissionSpotRef = useRef<MissionSpot | null>(null);
  const runtimeRef = useRef<RuntimeState | null>(null);
  const lastHudSyncRef = useRef(0);

  modeRef.current = mode;
  saveRef.current = save;
  progressRef.current = progress;

  useEffect(() => {
    saveCitySave(save);
  }, [save]);

  useEffect(() => {
    const audio = new CityAudio();
    audioRef.current = audio;
    return () => {
      audio.dispose();
      audioRef.current = null;
    };
  }, []);

  useEffect(() => {
    audioRef.current?.setEnabled(soundOn);
  }, [soundOn]);

  const learnedCourses = useMemo(() => getLearnedCourseIds(progress), [progress]);
  const primaryCourse = COURSE_MAP[learnedCourses[0] ?? 'python'];
  const activeCarSpec = useMemo<CarSpec>(
    () => CAR_SPECS.find((c) => c.id === save.selectedCar) ?? CAR_SPECS[0],
    [save.selectedCar],
  );

  const activeCarSpecRef = useRef(activeCarSpec);
  activeCarSpecRef.current = activeCarSpec;

  const initRuntime = useCallback((): RuntimeState => {
    const layout = layoutRef.current;
    return {
      playerX: layout.carSpawn.x,
      playerY: layout.carSpawn.y,
      playerAngle: layout.carSpawn.angle,
      carX: layout.carSpawn.x,
      carY: layout.carSpawn.y,
      carAngle: layout.carSpawn.angle,
      carSpeed: 0,
      inCar: true,
      nitro: 100,
      camX: layout.carSpawn.x,
      camY: layout.carSpawn.y,
      walkPhase: 0,
      nextRadioSec: DISPATCH_INTERVAL_SEC,
      toast: null,
      sparks: [],
      keys: new Set<string>(),
    };
  }, []);

  if (!runtimeRef.current) {
    runtimeRef.current = initRuntime();
  }

  const triggerMission = useCallback((spot?: MissionSpot) => {
    const layout = layoutRef.current;
    const chosenSpot =
      spot ?? layout.missionSpots[Math.floor(Math.random() * layout.missionSpots.length)];
    const unit = pickMissionUnit(
      progressRef.current,
      saveRef.current.preferredCourseId,
      recentUnitsRef.current,
    );
    recentUnitsRef.current = [...recentUnitsRef.current.slice(-10), unit.id];
    activeMissionSpotRef.current = chosenSpot;
    if (runtimeRef.current) {
      runtimeRef.current.keys.clear();
      runtimeRef.current.carSpeed = 0;
      runtimeRef.current.nextRadioSec = DISPATCH_INTERVAL_SEC;
    }
    audioRef.current?.stopEngine();
    audioRef.current?.playMissionAlert();
    setMission({
      unit,
      spot: chosenSpot,
      code: unit.starterCode,
      showHint: false,
      result: null,
      wonReward: null,
    });
    setMode('MISSION');
  }, []);

  const toggleCar = useCallback(() => {
    const rt = runtimeRef.current;
    if (!rt || modeRef.current !== 'PLAYING') return;
    if (rt.inCar) {
      const sideAngle = rt.carAngle - Math.PI / 2;
      const exitX = rt.carX + Math.cos(sideAngle) * 34;
      const exitY = rt.carY + Math.sin(sideAngle) * 34;
      const blocked = isPointBlocked(exitX, exitY, 12, layoutRef.current.buildings);
      rt.playerX = blocked ? rt.carX - Math.cos(sideAngle) * 34 : exitX;
      rt.playerY = blocked ? rt.carY - Math.sin(sideAngle) * 34 : exitY;
      rt.playerAngle = rt.carAngle;
      rt.inCar = false;
      rt.carSpeed = 0;
      audioRef.current?.playDoor();
      audioRef.current?.stopEngine();
      setInCarHud(false);
    } else if (Math.hypot(rt.playerX - rt.carX, rt.playerY - rt.carY) < 62) {
      rt.inCar = true;
      audioRef.current?.playDoor();
      setInCarHud(true);
    }
  }, []);

  const resetCarPosition = useCallback(() => {
    const rt = runtimeRef.current;
    const layout = layoutRef.current;
    if (!rt) return;
    rt.carX = layout.carSpawn.x;
    rt.carY = layout.carSpawn.y;
    rt.carAngle = layout.carSpawn.angle;
    rt.carSpeed = 0;
    rt.playerX = layout.carSpawn.x;
    rt.playerY = layout.carSpawn.y;
    rt.inCar = true;
    rt.nitro = 100;
    setInCarHud(true);
    setMode('PLAYING');
  }, []);

  const startGame = useCallback(() => {
    layoutRef.current = buildCityLayout();
    runtimeRef.current = initRuntime();
    setInCarHud(true);
    setNitroPct(100);
    setSpeedKmh(0);
    setNextCallSec(DISPATCH_INTERVAL_SEC);
    setMode('PLAYING');
  }, [initRuntime]);

  // Keyboard listener
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (modeRef.current === 'MISSION') {
        if (e.key === 'Escape') {
          setMission(null);
          setMode('PLAYING');
        }
        return;
      }
      if (modeRef.current === 'GARAGE') {
        if (e.key === 'Escape' || e.key.toLowerCase() === 'g') {
          setMode('PLAYING');
        }
        return;
      }
      if (modeRef.current === 'PAUSED') {
        if (e.key === 'Escape' || e.key.toLowerCase() === 'p') {
          setMode('PLAYING');
        }
        return;
      }
      if (modeRef.current !== 'PLAYING') return;

      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) {
        e.preventDefault();
      }
      if (k === 'e' || k === 'f') {
        const rt = runtimeRef.current;
        if (!rt) return;
        const px = rt.inCar ? rt.carX : rt.playerX;
        const py = rt.inCar ? rt.carY : rt.playerY;
        const spot = layoutRef.current.missionSpots.find((s) => Math.hypot(s.x - px, s.y - py) < 62);
        if (spot) {
          triggerMission(spot);
          return;
        }
        toggleCar();
        return;
      }
      if (k === 'g') {
        setMode('GARAGE');
        return;
      }
      if (k === 'p' || k === 'escape') {
        setMode('PAUSED');
        return;
      }
      runtimeRef.current?.keys.add(k);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      runtimeRef.current?.keys.delete(e.key.toLowerCase());
    };

    const onBlur = () => {
      runtimeRef.current?.keys.clear();
      audioRef.current?.stopEngine();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [toggleCar, triggerMission]);

  // Main Canvas loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const canvas = canvasRef.current;
      const rt = runtimeRef.current;
      const layout = layoutRef.current;
      if (canvas && rt) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const rect = canvas.getBoundingClientRect();
        const cw = Math.max(320, Math.floor(rect.width));
        const ch = Math.max(260, Math.floor(rect.height));
        if (canvas.width !== Math.floor(cw * dpr) || canvas.height !== Math.floor(ch * dpr)) {
          canvas.width = Math.floor(cw * dpr);
          canvas.height = Math.floor(ch * dpr);
        }

        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

          // Update traffic even on title menu for a living city preview
          const simulateTraffic = modeRef.current === 'PLAYING' || modeRef.current === 'TITLE_MENU';
          if (simulateTraffic) {
            for (const t of layout.traffic) {
              if (t.axis === 'h') {
                t.x += t.dir * t.speed * dt;
                if (t.x > WORLD_WIDTH + 60) t.x = -60;
                if (t.x < -60) t.x = WORLD_WIDTH + 60;
                t.angle = t.dir === 1 ? 0 : Math.PI;
              } else {
                t.y += t.dir * t.speed * dt;
                if (t.y > WATER_TOP - 28) {
                  t.dir = -1;
                  t.laneCoord = t.laneCoord - 60;
                  t.x = t.laneCoord;
                } else if (t.y < 24) {
                  t.dir = 1;
                  t.laneCoord = t.laneCoord + 60;
                  t.x = t.laneCoord;
                }
                t.angle = t.dir === 1 ? Math.PI / 2 : -Math.PI / 2;
              }
            }
          }

          if (modeRef.current === 'TITLE_MENU') {
            // Smooth scenic camera orbit around Merkez Park
            const t = now * 0.00018;
            rt.camX = 940 + Math.cos(t) * 260;
            rt.camY = 760 + Math.sin(t * 0.8) * 140;
            audioRef.current?.stopEngine();
          } else if (modeRef.current === 'PLAYING') {
            const spec = activeCarSpecRef.current;
            const keys = rt.keys;
            const up = keys.has('w') || keys.has('arrowup');
            const down = keys.has('s') || keys.has('arrowdown');
            const left = keys.has('a') || keys.has('arrowleft');
            const right = keys.has('d') || keys.has('arrowright');
            const nitroKey = keys.has(' ');

            if (rt.inCar) {
              const boosting = nitroKey && up && rt.nitro > 1;
              const maxSpd = spec.maxSpeed * (boosting ? spec.nitroPower : 1);
              if (up) {
                rt.carSpeed += spec.accel * (boosting ? 1.65 : 1) * dt;
              } else if (down) {
                rt.carSpeed -= spec.accel * 0.9 * dt;
              } else {
                // Smooth rolling drag
                rt.carSpeed *= Math.pow(0.18, dt);
                if (Math.abs(rt.carSpeed) < 3) rt.carSpeed = 0;
              }

              rt.carSpeed = Math.max(-spec.maxSpeed * 0.45, Math.min(maxSpd, rt.carSpeed));
              if (boosting) {
                rt.nitro = Math.max(0, rt.nitro - 28 * dt);
                if (Math.random() < 0.7) {
                  rt.sparks.push({
                    x: rt.carX - Math.cos(rt.carAngle) * 22,
                    y: rt.carY - Math.sin(rt.carAngle) * 22,
                    vx: -Math.cos(rt.carAngle) * (80 + Math.random() * 60) + (Math.random() - 0.5) * 40,
                    vy: -Math.sin(rt.carAngle) * (80 + Math.random() * 60) + (Math.random() - 0.5) * 40,
                    life: 0.25 + Math.random() * 0.15,
                    color: Math.random() > 0.4 ? '#FACC15' : '#38BDF8',
                  });
                }
              } else {
                rt.nitro = Math.min(100, rt.nitro + 7 * dt);
              }

              const steerFactor = Math.min(1, Math.abs(rt.carSpeed) / 95) * (rt.carSpeed >= 0 ? 1 : -1);
              if (left) rt.carAngle -= spec.turnSpeed * steerFactor * dt;
              if (right) rt.carAngle += spec.turnSpeed * steerFactor * dt;

              const nx = rt.carX + Math.cos(rt.carAngle) * rt.carSpeed * dt;
              const ny = rt.carY + Math.sin(rt.carAngle) * rt.carSpeed * dt;

              if (!isPointBlocked(nx, rt.carY, 17, layout.buildings)) {
                rt.carX = nx;
              } else {
                rt.carSpeed *= -0.35;
              }
              if (!isPointBlocked(rt.carX, ny, 17, layout.buildings)) {
                rt.carY = ny;
              } else {
                rt.carSpeed *= -0.35;
              }

              // Soft traffic collision bump
              for (const t of layout.traffic) {
                const dx = rt.carX - t.x;
                const dy = rt.carY - t.y;
                const dist = Math.hypot(dx, dy);
                if (dist > 0 && dist < 34) {
                  const push = (34 - dist) * 0.6;
                  rt.carX += (dx / dist) * push;
                  rt.carY += (dy / dist) * push;
                  rt.carSpeed *= 0.45;
                }
              }

              rt.playerX = rt.carX;
              rt.playerY = rt.carY;
              rt.playerAngle = rt.carAngle;

              audioRef.current?.updateEngine(rt.carSpeed / spec.maxSpeed, true);
            } else {
              // On-foot movement
              let mx = 0;
              let my = 0;
              if (up) my -= 1;
              if (down) my += 1;
              if (left) mx -= 1;
              if (right) mx += 1;
              if (mx !== 0 || my !== 0) {
                const len = Math.hypot(mx, my);
                mx /= len;
                my /= len;
                const spd = 155;
                const nx = rt.playerX + mx * spd * dt;
                const ny = rt.playerY + my * spd * dt;
                if (!isPointBlocked(nx, rt.playerY, 11, layout.buildings)) rt.playerX = nx;
                if (!isPointBlocked(rt.playerX, ny, 11, layout.buildings)) rt.playerY = ny;
                rt.playerAngle = Math.atan2(my, mx);
                rt.walkPhase += dt * 11;
              }
              rt.nitro = Math.min(100, rt.nitro + 8 * dt);
              audioRef.current?.updateEngine(0, false);
            }

            // Cash pickup collection
            const px = rt.inCar ? rt.carX : rt.playerX;
            const py = rt.inCar ? rt.carY : rt.playerY;
            for (const p of layout.pickups) {
              if (p.collectedAt !== null) {
                // Respawn after 35s
                if (now - p.collectedAt > 35000) p.collectedAt = null;
                continue;
              }
              if (Math.hypot(p.x - px, p.y - py) < 30) {
                p.collectedAt = now;
                audioRef.current?.playCash();
                rt.toast = { text: `+₺${p.amount}`, color: '#4ADE80', until: now + 1500 };
                setSave((prev) => {
                  const nextCash = prev.cash + p.amount;
                  return {
                    ...prev,
                    cash: nextCash,
                    bestCash: Math.max(prev.bestCash, nextCash),
                  };
                });
              }
            }

            // Update nitro sparks
            rt.sparks = rt.sparks.filter((s) => {
              s.life -= dt;
              s.x += s.vx * dt;
              s.y += s.vy * dt;
              return s.life > 0;
            });

            // Periodic radio dispatch mission ("arada kod sorsun")
            rt.nextRadioSec -= dt;
            if (rt.nextRadioSec <= 0) {
              triggerMission();
            }

            // Smooth camera follow with slight look-ahead
            const lookX = rt.inCar ? Math.cos(rt.carAngle) * (rt.carSpeed * 0.16) : 0;
            const lookY = rt.inCar ? Math.sin(rt.carAngle) * (rt.carSpeed * 0.16) : 0;
            rt.camX += (px + lookX - rt.camX) * Math.min(1, dt * 6.5);
            rt.camY += (py + lookY - rt.camY) * Math.min(1, dt * 6.5);

            // Sync HUD at ~8Hz so React isn't spammed
            if (now - lastHudSyncRef.current > 125) {
              lastHudSyncRef.current = now;
              setNitroPct(Math.round(rt.nitro));
              setSpeedKmh(rt.inCar ? Math.round(Math.abs(rt.carSpeed) * 0.34) : 0);
              setDistrictHud(getDistrictName(px, py));
              setNextCallSec(Math.max(0, Math.ceil(rt.nextRadioSec)));

              const nearSpot = layout.missionSpots.find((s) => Math.hypot(s.x - px, s.y - py) < 62);
              if (nearSpot) {
                setNearbyPrompt({ kind: 'mission', label: `${nearSpot.district} · ${nearSpot.label}` });
              } else if (!rt.inCar && Math.hypot(rt.playerX - rt.carX, rt.playerY - rt.carY) < 62) {
                setNearbyPrompt({ kind: 'car', label: activeCarSpecRef.current.name });
              } else {
                setNearbyPrompt(null);
              }
            }
          } else {
            audioRef.current?.stopEngine();
          }

          // Skip repainting the frozen canvas behind modals after the current frame is drawn
          const frozenModal =
            modeRef.current === 'MISSION' ||
            modeRef.current === 'GARAGE' ||
            modeRef.current === 'PAUSED';
          if (frozenModal && (canvas.dataset.frozenMode === modeRef.current)) {
            audioRef.current?.stopEngine();
            rafId = window.requestAnimationFrame(frame);
            return;
          }
          canvas.dataset.frozenMode = frozenModal ? modeRef.current : '';

          // Clamp camera inside world bounds
          const halfW = cw / 2;
          const halfH = ch / 2;
          const camX = Math.max(halfW, Math.min(WORLD_WIDTH - halfW, rt.camX));
          const camY = Math.max(halfH, Math.min(WORLD_HEIGHT - halfH, rt.camY));

          renderCityWorld(
            ctx,
            cw,
            ch,
            camX,
            camY,
            layout,
            rt,
            activeCarSpecRef.current,
            now,
          );

          if (modeRef.current === 'PLAYING') {
            renderMiniMap(ctx, cw, ch, layout, rt);
          }
        }
      }

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);
    return () => {
      window.cancelAnimationFrame(rafId);
      audioRef.current?.stopEngine();
    };
  }, [triggerMission]);

  const handleSubmitMission = () => {
    if (!mission) return;
    const res = checkUnitCode(mission.unit, mission.code);
    if (res.passed) {
      const nextCombo = combo + 1;
      const reward = computeMissionReward(
        mission.spot.rewardCash,
        mission.spot.rewardXp,
        nextCombo - 1,
      );
      setCombo(nextCombo);
      setSave((prev) => {
        const nextCash = prev.cash + reward.cash;
        return {
          ...prev,
          cash: nextCash,
          bestCash: Math.max(prev.bestCash, nextCash),
          missionsSolved: prev.missionsSolved + 1,
          bestCombo: Math.max(prev.bestCombo, nextCombo),
        };
      });
      if (runtimeRef.current) {
        runtimeRef.current.nitro = 100;
        runtimeRef.current.nextRadioSec = DISPATCH_INTERVAL_SEC;
        runtimeRef.current.toast = {
          text: `+₺${reward.cash} · +${reward.xp} XP`,
          color: '#FACC15',
          until: performance.now() + 2600,
        };
      }
      onAwardXp(reward.xp);
      audioRef.current?.playSuccess();
      setMission({ ...mission, result: res, wonReward: reward });
    } else {
      audioRef.current?.playWrong();
      setMission({ ...mission, result: res, wonReward: null });
    }
  };

  const handleBuyOrSelectCar = (spec: CarSpec) => {
    if (save.unlockedCars.includes(spec.id)) {
      setSave((prev) => ({ ...prev, selectedCar: spec.id }));
      return;
    }
    if (save.cash < spec.price) return;
    audioRef.current?.playSuccess();
    setSave((prev) => ({
      ...prev,
      cash: prev.cash - spec.price,
      unlockedCars: [...prev.unlockedCars, spec.id],
      selectedCar: spec.id,
    }));
  };

  const setTouchKey = (key: string, pressed: boolean) => {
    if (!runtimeRef.current) return;
    if (pressed) runtimeRef.current.keys.add(key);
    else runtimeRef.current.keys.delete(key);
  };

  const handleTouchMission = () => {
    const rt = runtimeRef.current;
    if (!rt) return;
    const px = rt.inCar ? rt.carX : rt.playerX;
    const py = rt.inCar ? rt.carY : rt.playerY;
    const spot = layoutRef.current.missionSpots.find((s) => Math.hypot(s.x - px, s.y - py) < 68);
    if (spot) triggerMission(spot);
  };

  return (
    <main className="mx-auto max-w-[1280px] px-4 pb-16 pt-5 sm:px-8">
      {/* Compact top bar */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackToHub}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--kl-border)] bg-[var(--kl-surface)] px-3 py-1.5 text-xs font-medium text-[#CBD5E1] transition-colors hover:border-[var(--kl-border-hover)] hover:text-[#F1F5F9] whitespace-nowrap"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Kurslara Dön</span>
          </button>
          <div>
            <h1 className="font-display text-lg font-bold text-[#F1F5F9] leading-tight">
              KodŞehir
            </h1>
            <p className="text-[11px] text-[#94A3B8]">
              {districtHud} · {mode === 'PLAYING' ? `Sonraki görev: ${nextCallSec}s` : primaryCourse.language}
            </p>
          </div>
        </div>

        {/* Clean unboxed HUD stats + functional buttons */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-4 text-xs font-mono tabular-nums text-[#E2E8F0]">
            <span className="inline-flex items-center gap-1.5 text-emerald-400 font-semibold">
              <Coins className="h-3.5 w-3.5" aria-hidden="true" />
              <span>₺{save.cash.toLocaleString('tr-TR')}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 text-amber-300 font-semibold">
              <Zap className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{progress.xp.toLocaleString('tr-TR')} XP</span>
            </span>
            <span className="hidden sm:inline-flex items-center gap-1 text-[#CBD5E1]">
              Görev: {save.missionsSolved}
            </span>
            {combo > 0 && (
              <span className="inline-flex items-center gap-1 text-orange-300 font-semibold">
                <Flame className="h-3.5 w-3.5" aria-hidden="true" />×{combo}
              </span>
            )}
          </div>

          <select
            aria-label="Görev dili"
            value={save.preferredCourseId}
            onChange={(e) =>
              setSave((prev) => ({
                ...prev,
                preferredCourseId: e.target.value as CourseId | 'auto',
              }))
            }
            className="rounded-lg border border-[var(--kl-border)] bg-[var(--kl-surface)] px-2.5 py-1.5 text-xs font-medium text-[#E2E8F0] focus:border-[var(--kl-accent)] focus:outline-none"
          >
            <option value="auto">Otomatik ({primaryCourse.language})</option>
            {COURSES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.language}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setMode((m) => (m === 'GARAGE' ? 'PLAYING' : 'GARAGE'))}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--kl-border)] bg-[var(--kl-surface)] px-2.5 py-1.5 text-xs font-medium text-[#CBD5E1] hover:border-[var(--kl-border-hover)] hover:text-[#F1F5F9]"
          >
            <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Garaj</span>
          </button>

          <button
            type="button"
            onClick={() => setSoundOn((s) => !s)}
            aria-label={soundOn ? 'Sesi kapat' : 'Sesi aç'}
            className="rounded-lg border border-[var(--kl-border)] bg-[var(--kl-surface)] p-1.5 text-[#CBD5E1] hover:text-[#F1F5F9]"
          >
            {soundOn ? <Volume2 className="h-4 w-4" aria-hidden="true" /> : <VolumeX className="h-4 w-4" aria-hidden="true" />}
          </button>

          {mode === 'PLAYING' && (
            <button
              type="button"
              onClick={() => setMode('PAUSED')}
              aria-label="Duraklat"
              className="rounded-lg border border-[var(--kl-border)] bg-[var(--kl-surface)] p-1.5 text-[#CBD5E1] hover:text-[#F1F5F9]"
            >
              <Pause className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Game Stage */}
      <div className="relative overflow-hidden rounded-2xl border border-[var(--kl-border)] bg-[#0F172A] shadow-2xl">
        <canvas
          ref={canvasRef}
          className="block h-[540px] w-full max-h-[calc(100vh-200px)] min-h-[380px] select-none touch-none"
        />

        {/* In-game bottom-right Speed & Nitro readout */}
        {mode === 'PLAYING' && (
          <div className="pointer-events-none absolute bottom-3.5 right-3.5 flex items-center gap-3 rounded-xl border border-white/15 bg-[#081520]/90 px-3.5 py-2">
            <div className="text-right font-mono tabular-nums">
              <p className="text-base font-bold leading-none text-[#F1F5F9]">
                {inCarHud ? speedKmh : 'Yaya'}
              </p>
              <p className="mt-0.5 text-[10px] text-[#94A3B8]">
                {inCarHud ? 'km/s' : 'Araç dışı'}
              </p>
            </div>
            <div className="h-7 w-px bg-white/15" aria-hidden="true" />
            <div className="w-20">
              <div className="flex items-center justify-between text-[10px] font-mono text-[#CBD5E1]">
                <span>Nitro</span>
                <span>{nitroPct}%</span>
              </div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-amber-400 transition-[width] duration-100"
                  style={{ width: `${nitroPct}%` }}
                />
              </div>
            </div>
          </div>
        )}

        {/* Quick "Yeni Görev İste" button on top-right during play */}
        {mode === 'PLAYING' && (
          <button
            type="button"
            onClick={() => triggerMission()}
            className="absolute right-3.5 top-3.5 inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/45 bg-[#081520]/90 px-3 py-1.5 text-xs font-semibold text-emerald-300 transition-colors hover:bg-emerald-500 hover:text-[#052E16]"
          >
            <Radio className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Görev Al</span>
          </button>
        )}

        {/* Context interaction prompt */}
        {mode === 'PLAYING' && nearbyPrompt && (
          <div className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 rounded-lg border border-white/15 bg-[#081520]/92 px-4 py-2 text-xs font-semibold text-[#F1F5F9] shadow-lg">
            {nearbyPrompt.kind === 'mission'
              ? `E · Görevi Aç — ${nearbyPrompt.label}`
              : `E · Araca Bin — ${nearbyPrompt.label}`}
          </div>
        )}

        {/* TITLE MENU overlay over live animated city */}
        {mode === 'TITLE_MENU' && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#081520]/78 p-6">
            <div className="w-full max-w-md rounded-2xl border border-[var(--kl-border)] bg-[var(--kl-surface)]/95 p-7 text-center shadow-2xl">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--kl-surface-alt)] text-[var(--kl-accent-text)]">
                <Car className="h-6 w-6" aria-hidden="true" />
              </div>
              <h2 className="font-display text-3xl font-bold tracking-tight text-[#F1F5F9]">
                KodŞehir
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#CBD5E1]">
                Açık şehirde arabayla dolaş, para çantalarını topla ve ara sıra gelen{' '}
                <strong className="text-[var(--kl-accent-text)]">{primaryCourse.language}</strong> kod
                görevlerini çözerek nakit, yeni araba ve XP kazan.
              </p>

              <div className="mt-4 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs text-[#94A3B8]">
                <span>WASD / Oklar Sür</span>
                <span aria-hidden="true">·</span>
                <span>Space Nitro</span>
                <span aria-hidden="true">·</span>
                <span>E İn / Bin & Görev</span>
                <span aria-hidden="true">·</span>
                <span>G Garaj</span>
              </div>

              {(save.bestCash > 0 || save.missionsSolved > 0) && (
                <p className="mt-4 font-mono text-xs tabular-nums text-amber-300">
                  Kayıtlı: ₺{save.cash.toLocaleString('tr-TR')} · {save.missionsSolved} görev çözüldü · En iyi seri ×{save.bestCombo}
                </p>
              )}

              <button
                type="button"
                onClick={startGame}
                className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--kl-accent)] px-6 py-3 text-sm font-bold text-[var(--kl-accent-ink)] transition-opacity hover:opacity-90"
              >
                <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                <span>Oyuna Başla</span>
              </button>
            </div>
          </div>
        )}

        {/* PAUSED overlay */}
        {mode === 'PAUSED' && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#081520]/82 p-6">
            <div className="w-full max-w-xs rounded-2xl border border-[var(--kl-border)] bg-[var(--kl-surface)] p-6 text-center shadow-2xl">
              <h2 className="font-display text-xl font-bold text-[#F1F5F9]">Oyun Duraklatıldı</h2>
              <div className="mt-5 flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => setMode('PLAYING')}
                  className="rounded-lg bg-[var(--kl-accent)] px-4 py-2.5 text-sm font-semibold text-[var(--kl-accent-ink)] hover:opacity-90"
                >
                  Devam Et
                </button>
                <button
                  type="button"
                  onClick={resetCarPosition}
                  className="rounded-lg border border-[var(--kl-border)] bg-[var(--kl-bg)] px-4 py-2 text-xs font-medium text-[#CBD5E1] hover:text-[#F1F5F9]"
                >
                  Arabayı Başlangıca Çek
                </button>
                <button
                  type="button"
                  onClick={() => setMode('TITLE_MENU')}
                  className="rounded-lg border border-[var(--kl-border)] bg-[var(--kl-bg)] px-4 py-2 text-xs font-medium text-[#CBD5E1] hover:text-[#F1F5F9]"
                >
                  Ana Menü
                </button>
              </div>
            </div>
          </div>
        )}

        {/* GARAGE modal */}
        {mode === 'GARAGE' && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#081520]/86 p-4">
            <div className="w-full max-w-2xl rounded-2xl border border-[var(--kl-border)] bg-[var(--kl-surface)] p-6 shadow-2xl">
              <div className="flex items-center justify-between gap-4 border-b border-[var(--kl-border)] pb-4">
                <div>
                  <h2 className="font-display text-xl font-bold text-[#F1F5F9]">Garaj</h2>
                  <p className="text-xs text-[#94A3B8]">
                    Bakiye: <strong className="font-mono text-emerald-400">₺{save.cash.toLocaleString('tr-TR')}</strong>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setMode('PLAYING')}
                  aria-label="Garajı kapat"
                  className="rounded-lg p-1.5 text-[#94A3B8] hover:bg-[var(--kl-surface-alt)] hover:text-[#F1F5F9]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
                {CAR_SPECS.map((spec) => {
                  const owned = save.unlockedCars.includes(spec.id);
                  const active = save.selectedCar === spec.id;
                  const canBuy = save.cash >= spec.price;
                  return (
                    <div
                      key={spec.id}
                      className={`flex flex-col rounded-xl border p-4 ${
                        active
                          ? 'border-[var(--kl-accent)] bg-[var(--kl-surface-alt)]'
                          : 'border-[var(--kl-border)] bg-[var(--kl-bg)]'
                      }`}
                    >
                      <div className="mb-3 flex h-16 items-center justify-center rounded-lg bg-[#0F172A]">
                        <svg viewBox="0 0 80 40" className="h-10 w-20" aria-hidden="true">
                          <rect x="8" y="8" width="64" height="24" rx="8" fill={spec.bodyColor} />
                          {spec.stripeColor && (
                            <rect x="8" y="17" width="64" height="6" fill={spec.stripeColor} />
                          )}
                          <rect x="24" y="11" width="14" height="18" rx="3" fill="#0F172A" opacity="0.7" />
                          <rect x="46" y="12" width="10" height="16" rx="2" fill="#0F172A" opacity="0.55" />
                          <rect x="68" y="11" width="4" height="5" rx="1" fill="#FEF08A" />
                          <rect x="68" y="24" width="4" height="5" rx="1" fill="#FEF08A" />
                        </svg>
                      </div>
                      <h3 className="font-display text-sm font-bold text-[#F1F5F9]">{spec.name}</h3>
                      <p className="mt-1 text-[11px] text-[#94A3B8] flex-1">{spec.description}</p>
                      <div className="mt-3 space-y-1 font-mono text-[10px] text-[#CBD5E1]">
                        <div className="flex justify-between">
                          <span>Hız</span>
                          <span>{Math.round(spec.maxSpeed * 0.34)} km/s</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Nitro</span>
                          <span>×{spec.nitroPower.toFixed(1)}</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={!owned && !canBuy}
                        onClick={() => handleBuyOrSelectCar(spec)}
                        className={`mt-4 w-full rounded-lg px-3 py-2 text-xs font-semibold transition-opacity ${
                          active
                            ? 'bg-[var(--kl-accent)] text-[var(--kl-accent-ink)]'
                            : owned
                              ? 'border border-[var(--kl-border-hover)] bg-[var(--kl-surface)] text-[#F1F5F9] hover:opacity-90'
                              : canBuy
                                ? 'bg-amber-400 text-[#1C1404] hover:opacity-90'
                                : 'bg-[#1E293B] text-[#64748B] cursor-not-allowed'
                        }`}
                      >
                        {active ? 'Seçili' : owned ? 'Seç' : `Satın Al · ₺${spec.price}`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* CODING MISSION MODAL */}
        {mode === 'MISSION' && mission && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#081520]/88 p-3 sm:p-5 overflow-y-auto">
            <div className="w-full max-w-2xl rounded-2xl border border-[var(--kl-border)] bg-[var(--kl-surface)] p-5 sm:p-6 shadow-2xl my-auto">
              <div className="flex items-start justify-between gap-4 border-b border-[var(--kl-border)] pb-3.5">
                <div>
                  <p className="text-xs font-medium text-amber-300">
                    {mission.spot.district} · {mission.spot.label} · {mission.unit.language}
                  </p>
                  <h2 className="mt-0.5 font-display text-xl font-bold text-[#F1F5F9]">
                    {mission.unit.title}
                  </h2>
                </div>
                <div className="text-right font-mono text-xs tabular-nums shrink-0">
                  <p className="font-bold text-emerald-400">+₺{mission.spot.rewardCash}</p>
                  <p className="text-amber-300">+{mission.spot.rewardXp} XP</p>
                </div>
              </div>

              {mission.wonReward ? (
                <div className="py-8 text-center">
                  <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400">
                    <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
                  </div>
                  <h3 className="font-display text-2xl font-bold text-[#F1F5F9]">Görev Tamamlandı</h3>
                  <p className="mt-2 font-mono text-sm tabular-nums text-emerald-300">
                    +₺{mission.wonReward.cash} Nakit · +{mission.wonReward.xp} XP
                    {mission.wonReward.multiplier > 1 ? ` (×${mission.wonReward.multiplier} seri bonusu)` : ''}
                  </p>
                  <p className="mt-1 text-xs text-[#94A3B8]">Nitro tankın tamamen dolduruldu.</p>
                  <button
                    type="button"
                    onClick={() => {
                      setMission(null);
                      setMode('PLAYING');
                    }}
                    className="mt-6 rounded-xl bg-[var(--kl-accent)] px-6 py-2.5 text-sm font-bold text-[var(--kl-accent-ink)] hover:opacity-90"
                  >
                    Şehre Dön
                  </button>
                </div>
              ) : (
                <div className="mt-4 space-y-3.5">
                  <p className="text-sm leading-relaxed text-[#E2E8F0]">{mission.unit.task}</p>

                  <div>
                    <div className="mb-1.5 flex items-center justify-between text-xs text-[#94A3B8]">
                      <span className="font-mono">{mission.unit.fileName}</span>
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => setMission((m) => (m ? { ...m, showHint: !m.showHint } : null))}
                          className="inline-flex items-center gap-1 hover:text-[#F1F5F9]"
                        >
                          <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>İpucu</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setMission((m) => (m ? { ...m, code: m.unit.solutionCode, result: null } : null))
                          }
                          className="hover:text-amber-300"
                        >
                          Çözümü Gör
                        </button>
                      </div>
                    </div>
                    <textarea
                      value={mission.code}
                      spellCheck={false}
                      onChange={(e) => setMission((m) => (m ? { ...m, code: e.target.value } : null))}
                      onKeyDown={(e) => {
                        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                          e.preventDefault();
                          handleSubmitMission();
                        }
                        if (e.key === 'Tab') {
                          e.preventDefault();
                          const el = e.currentTarget;
                          const start = el.selectionStart;
                          const end = el.selectionEnd;
                          const next = mission.code.slice(0, start) + '  ' + mission.code.slice(end);
                          setMission((m) => (m ? { ...m, code: next } : null));
                          requestAnimationFrame(() => {
                            el.selectionStart = el.selectionEnd = start + 2;
                          });
                        }
                      }}
                      rows={6}
                      className="w-full resize-none rounded-xl border border-[var(--kl-border)] bg-[var(--kl-bg)] p-3.5 font-mono text-[13px] leading-relaxed text-[#F1F5F9] focus:border-[var(--kl-accent)] focus:outline-none"
                    />
                  </div>

                  {mission.showHint && (
                    <p className="rounded-lg border border-amber-400/30 bg-amber-500/10 px-3.5 py-2 text-xs text-amber-200">
                      İpucu: {mission.unit.hint}
                    </p>
                  )}

                  {mission.result && !mission.result.passed && (
                    <div className="rounded-lg border border-rose-500/35 bg-rose-500/10 p-3 text-xs text-rose-200">
                      <p className="font-semibold">{mission.result.summaryMessage}</p>
                      <ul className="mt-1.5 space-y-1">
                        {mission.result.criteria.map((c) => (
                          <li key={c.id} className={c.passed ? 'text-emerald-300' : 'text-rose-200'}>
                            {c.passed ? '✓' : '×'} {c.label}
                            {!c.passed && c.errorMessage ? ` — ${c.errorMessage}` : ''}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setMission(null);
                        setMode('PLAYING');
                      }}
                      className="rounded-lg border border-[var(--kl-border)] bg-[var(--kl-bg)] px-4 py-2 text-xs font-medium text-[#CBD5E1] hover:text-[#F1F5F9]"
                    >
                      Daha Sonra
                    </button>
                    <button
                      type="button"
                      onClick={handleSubmitMission}
                      className="rounded-lg bg-[var(--kl-accent)] px-5 py-2.5 text-sm font-bold text-[var(--kl-accent-ink)] hover:opacity-90"
                    >
                      Çalıştır ve Teslim Et
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Mobile touch controls */}
      {mode === 'PLAYING' && (
        <div className="mt-4 flex md:hidden items-center justify-between gap-4 select-none">
          <div className="grid grid-cols-3 gap-1.5">
            <div />
            <button
              type="button"
              onPointerDown={() => setTouchKey('w', true)}
              onPointerUp={() => setTouchKey('w', false)}
              onPointerLeave={() => setTouchKey('w', false)}
              className="h-12 w-12 rounded-xl border border-[var(--kl-border)] bg-[var(--kl-surface)] text-sm font-bold text-[#F1F5F9] active:bg-[var(--kl-surface-alt)]"
            >
              ▲
            </button>
            <div />
            <button
              type="button"
              onPointerDown={() => setTouchKey('a', true)}
              onPointerUp={() => setTouchKey('a', false)}
              onPointerLeave={() => setTouchKey('a', false)}
              className="h-12 w-12 rounded-xl border border-[var(--kl-border)] bg-[var(--kl-surface)] text-sm font-bold text-[#F1F5F9] active:bg-[var(--kl-surface-alt)]"
            >
              ◀
            </button>
            <button
              type="button"
              onPointerDown={() => setTouchKey('s', true)}
              onPointerUp={() => setTouchKey('s', false)}
              onPointerLeave={() => setTouchKey('s', false)}
              className="h-12 w-12 rounded-xl border border-[var(--kl-border)] bg-[var(--kl-surface)] text-sm font-bold text-[#F1F5F9] active:bg-[var(--kl-surface-alt)]"
            >
              ▼
            </button>
            <button
              type="button"
              onPointerDown={() => setTouchKey('d', true)}
              onPointerUp={() => setTouchKey('d', false)}
              onPointerLeave={() => setTouchKey('d', false)}
              className="h-12 w-12 rounded-xl border border-[var(--kl-border)] bg-[var(--kl-surface)] text-sm font-bold text-[#F1F5F9] active:bg-[var(--kl-surface-alt)]"
            >
              ▶
            </button>
          </div>

          <div className="flex flex-col gap-2">
            <button
              type="button"
              onPointerDown={() => setTouchKey(' ', true)}
              onPointerUp={() => setTouchKey(' ', false)}
              onPointerLeave={() => setTouchKey(' ', false)}
              className="rounded-xl bg-amber-400 px-5 py-3 text-xs font-bold text-[#1C1404]"
            >
              Nitro
            </button>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={toggleCar}
                className="rounded-xl border border-[var(--kl-border)] bg-[var(--kl-surface)] px-4 py-2.5 text-xs font-semibold text-[#F1F5F9]"
              >
                {inCarHud ? 'İn' : 'Bin'}
              </button>
              <button
                type="button"
                onClick={handleTouchMission}
                className="rounded-xl bg-[var(--kl-accent)] px-4 py-2.5 text-xs font-bold text-[var(--kl-accent-ink)]"
              >
                Görev
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

function renderCityWorld(
  ctx: CanvasRenderingContext2D,
  cw: number,
  ch: number,
  camX: number,
  camY: number,
  layout: CityLayout,
  rt: RuntimeState,
  carSpec: CarSpec,
  now: number,
) {
  ctx.save();

  // Base city ground (sidewalk concrete)
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 0, cw, ch);

  ctx.translate(Math.round(cw / 2 - camX), Math.round(ch / 2 - camY));

  // South harbor water
  ctx.fillStyle = '#0369A1';
  ctx.fillRect(0, WATER_TOP, WORLD_WIDTH, WORLD_HEIGHT - WATER_TOP);
  // Subtle animated wave lines
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.22)';
  ctx.lineWidth = 2;
  for (let wy = WATER_TOP + 24; wy < WORLD_HEIGHT; wy += 34) {
    const offset = ((now * 0.025 + wy) % 80);
    for (let wx = -80; wx < WORLD_WIDTH + 80; wx += 140) {
      ctx.beginPath();
      ctx.moveTo(wx + offset, wy);
      ctx.lineTo(wx + offset + 48, wy);
      ctx.stroke();
    }
  }
  // Sea wall curb
  ctx.fillStyle = '#64748B';
  ctx.fillRect(0, WATER_TOP - 10, WORLD_WIDTH, 12);

  // Sidewalk blocks border
  ctx.fillStyle = '#475569';
  for (const ry of H_ROADS) {
    ctx.fillRect(0, ry - ROAD_WIDTH / 2 - SIDEWALK, WORLD_WIDTH, ROAD_WIDTH + SIDEWALK * 2);
  }
  for (const rx of V_ROADS) {
    ctx.fillRect(rx - ROAD_WIDTH / 2 - SIDEWALK, 0, ROAD_WIDTH + SIDEWALK * 2, WATER_TOP - 10);
  }

  // Asphalt roads
  ctx.fillStyle = '#1E293B';
  for (const ry of H_ROADS) {
    ctx.fillRect(0, ry - ROAD_WIDTH / 2, WORLD_WIDTH, ROAD_WIDTH);
  }
  for (const rx of V_ROADS) {
    ctx.fillRect(rx - ROAD_WIDTH / 2, 0, ROAD_WIDTH, WATER_TOP - 10);
  }

  // Yellow dashed road lane dividers
  ctx.strokeStyle = '#EAB308';
  ctx.lineWidth = 3;
  ctx.setLineDash([20, 20]);
  for (const ry of H_ROADS) {
    ctx.beginPath();
    ctx.moveTo(0, ry);
    ctx.lineTo(WORLD_WIDTH, ry);
    ctx.stroke();
  }
  for (const rx of V_ROADS) {
    ctx.beginPath();
    ctx.moveTo(rx, 0);
    ctx.lineTo(rx, WATER_TOP - 10);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  // Intersections + Zebra crosswalk stripes
  ctx.fillStyle = '#1E293B';
  for (const rx of V_ROADS) {
    for (const ry of H_ROADS) {
      ctx.fillRect(rx - ROAD_WIDTH / 2, ry - ROAD_WIDTH / 2, ROAD_WIDTH, ROAD_WIDTH);
      ctx.fillStyle = 'rgba(226, 232, 240, 0.35)';
      for (let i = -ROAD_WIDTH / 2 + 12; i < ROAD_WIDTH / 2 - 10; i += 18) {
        ctx.fillRect(rx + i, ry - ROAD_WIDTH / 2 - 12, 9, 10);
        ctx.fillRect(rx + i, ry + ROAD_WIDTH / 2 + 2, 9, 10);
      }
      ctx.fillStyle = '#1E293B';
    }
  }

  // Parks
  for (const park of layout.parks) {
    ctx.fillStyle = '#166534';
    ctx.fillRect(park.x, park.y, park.w, park.h);
    ctx.strokeStyle = '#15803D';
    ctx.lineWidth = 3;
    ctx.strokeRect(park.x + 2, park.y + 2, park.w - 4, park.h - 4);

    if (park.hasPond) {
      const cx = park.x + park.w / 2;
      const cy = park.y + park.h / 2;
      // Walking cross paths
      ctx.fillStyle = '#64748B';
      ctx.fillRect(park.x, cy - 12, park.w, 24);
      ctx.fillRect(cx - 12, park.y, 24, park.h);
      // Pond
      ctx.fillStyle = '#0284C7';
      ctx.beginPath();
      ctx.ellipse(cx, cy, 52, 40, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    for (const tree of park.trees) {
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.beginPath();
      ctx.arc(tree.x + 4, tree.y + 5, tree.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#22C55E';
      ctx.beginPath();
      ctx.arc(tree.x, tree.y, tree.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#15803D';
      ctx.beginPath();
      ctx.arc(tree.x - 3, tree.y - 3, tree.r * 0.65, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Cash briefcases
  for (const p of layout.pickups) {
    if (p.collectedAt !== null) continue;
    const bob = Math.sin(now * 0.005 + p.x) * 2.5;
    ctx.fillStyle = 'rgba(34, 197, 94, 0.2)';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#22C55E';
    ctx.fillRect(p.x - 9, p.y - 6 + bob, 18, 12);
    ctx.strokeStyle = '#DCFCE7';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(p.x - 9, p.y - 6 + bob, 18, 12);
    ctx.fillStyle = '#052E16';
    ctx.font = 'bold 9px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('₺', p.x, p.y + bob + 0.5);
  }

  // Mission beacons
  for (const spot of layout.missionSpots) {
    const pulse = 24 + Math.sin(now * 0.004 + spot.x) * 5;
    ctx.strokeStyle = spot.color;
    ctx.lineWidth = 3;
    ctx.globalAlpha = 0.7;
    ctx.beginPath();
    ctx.arc(spot.x, spot.y, pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 0.2;
    ctx.fillStyle = spot.color;
    ctx.beginPath();
    ctx.arc(spot.x, spot.y, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = spot.color;
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('</>', spot.x, spot.y);
  }

  // Buildings with crisp drop shadow & rooftop detail
  for (const b of layout.buildings) {
    // Drop shadow
    ctx.fillStyle = 'rgba(2, 6, 23, 0.42)';
    ctx.fillRect(b.x + 10, b.y + 12, b.w, b.h);

    ctx.fillStyle = b.color;
    ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.strokeStyle = b.trimColor;
    ctx.lineWidth = 4;
    ctx.strokeRect(b.x + 2, b.y + 2, b.w - 4, b.h - 4);

    if (b.roofType === 'skylight' && b.w > 80 && b.h > 80) {
      ctx.fillStyle = 'rgba(125, 211, 252, 0.25)';
      ctx.fillRect(b.x + 24, b.y + 24, b.w - 48, b.h - 48);
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.35)';
      ctx.lineWidth = 2;
      ctx.strokeRect(b.x + 24, b.y + 24, b.w - 48, b.h - 48);
    } else if (b.roofType === 'vents' && b.w > 60 && b.h > 60) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
      ctx.fillRect(b.x + 18, b.y + 18, 28, 20);
      ctx.fillRect(b.x + 54, b.y + 18, 22, 20);
    } else if (b.roofType === 'terrace' && b.w > 70 && b.h > 70) {
      ctx.fillStyle = '#15803D';
      ctx.fillRect(b.x + 18, b.y + 18, Math.min(44, b.w - 36), Math.min(34, b.h - 36));
    }
  }

  // Traffic cars
  for (const t of layout.traffic) {
    drawCar(ctx, t.x, t.y, t.angle, t.color, undefined, t.isPatrol, now);
  }

  // Nitro sparks
  for (const s of rt.sparks) {
    ctx.globalAlpha = Math.max(0, s.life * 2.5);
    ctx.fillStyle = s.color;
    ctx.beginPath();
    ctx.arc(s.x, s.y, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Player's car
  drawCar(ctx, rt.carX, rt.carY, rt.carAngle, carSpec.bodyColor, carSpec.stripeColor, false, now, true);

  // On-foot player character (KodLingo green hoodie)
  if (!rt.inCar) {
    drawPlayerOnFoot(ctx, rt.playerX, rt.playerY, rt.playerAngle, rt.walkPhase);
  }

  // Floating pickup/reward toast above player
  if (rt.toast && now < rt.toast.until) {
    const px = rt.inCar ? rt.carX : rt.playerX;
    const py = rt.inCar ? rt.carY - 34 : rt.playerY - 28;
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#020617';
    ctx.fillText(rt.toast.text, px + 1, py + 1);
    ctx.fillStyle = rt.toast.color;
    ctx.fillText(rt.toast.text, px, py);
  }

  ctx.restore();
}

function drawCar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  bodyColor: string,
  stripeColor?: string,
  isPatrol = false,
  now = 0,
  isPlayer = false,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  // Soft shadow
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.fillRect(-20, -10, 44, 24);

  // Wheels
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(-16, -13, 9, 4);
  ctx.fillRect(9, -13, 9, 4);
  ctx.fillRect(-16, 9, 9, 4);
  ctx.fillRect(9, 9, 9, 4);

  // Car body
  ctx.fillStyle = bodyColor;
  ctx.beginPath();
  ctx.roundRect(-22, -11, 44, 22, 5);
  ctx.fill();

  if (stripeColor) {
    ctx.fillStyle = stripeColor;
    ctx.fillRect(-21, -2.5, 42, 5);
  }

  // Windshield & rear glass
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(3, -8, 8, 16);
  ctx.fillRect(-14, -7, 5, 14);

  // Headlights
  ctx.fillStyle = '#FEF08A';
  ctx.fillRect(19, -8.5, 3, 4);
  ctx.fillRect(19, 4.5, 3, 4);

  // Taillights
  ctx.fillStyle = '#EF4444';
  ctx.fillRect(-22, -8.5, 2.5, 4);
  ctx.fillRect(-22, 4.5, 2.5, 4);

  // Patrol flashing roof light
  if (isPatrol) {
    const flash = Math.floor(now / 180) % 2 === 0;
    ctx.fillStyle = flash ? '#38BDF8' : '#1E3A8A';
    ctx.fillRect(-5, -6, 4, 6);
    ctx.fillStyle = flash ? '#7F1D1D' : '#EF4444';
    ctx.fillRect(-5, 0, 4, 6);
  }

  if (isPlayer) {
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(-22, -11, 44, 22, 5);
    ctx.stroke();
  }

  ctx.restore();
}

function drawPlayerOnFoot(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  walkPhase: number,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const swing = Math.sin(walkPhase) * 4;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.arc(2, 3, 10, 0, Math.PI * 2);
  ctx.fill();
  // Shoulders (KodLingo emerald hoodie)
  ctx.fillStyle = '#22C55E';
  ctx.beginPath();
  ctx.ellipse(0, 0, 8, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  // Hands swing
  ctx.fillStyle = '#4ADE80';
  ctx.beginPath();
  ctx.arc(5 + swing, -8, 3, 0, Math.PI * 2);
  ctx.arc(5 - swing, 8, 3, 0, Math.PI * 2);
  ctx.fill();
  // Head
  ctx.fillStyle = '#1E293B';
  ctx.beginPath();
  ctx.arc(1, 0, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function renderMiniMap(
  ctx: CanvasRenderingContext2D,
  _cw: number,
  ch: number,
  layout: CityLayout,
  rt: RuntimeState,
) {
  const mw = 148;
  const mh = 112;
  const mx = 14;
  const my = ch - mh - 14;
  const sx = mw / WORLD_WIDTH;
  const sy = mh / WORLD_HEIGHT;

  ctx.save();
  ctx.fillStyle = 'rgba(8, 21, 32, 0.88)';
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(mx, my, mw, mh, 10);
  ctx.fill();
  ctx.stroke();

  // Water
  ctx.fillStyle = '#0369A1';
  ctx.fillRect(mx + 2, my + WATER_TOP * sy, mw - 4, (WORLD_HEIGHT - WATER_TOP) * sy - 2);

  // Roads
  ctx.fillStyle = '#475569';
  for (const ry of H_ROADS) {
    ctx.fillRect(mx + 2, my + (ry - ROAD_WIDTH / 2) * sy, mw - 4, ROAD_WIDTH * sy);
  }
  for (const rx of V_ROADS) {
    ctx.fillRect(mx + (rx - ROAD_WIDTH / 2) * sx, my + 2, ROAD_WIDTH * sx, WATER_TOP * sy);
  }

  // Mission beacons
  for (const spot of layout.missionSpots) {
    ctx.fillStyle = spot.color;
    ctx.beginPath();
    ctx.arc(mx + spot.x * sx, my + spot.y * sy, 3.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Car marker if on foot
  if (!rt.inCar) {
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(mx + rt.carX * sx - 2.5, my + rt.carY * sy - 2.5, 5, 5);
  }

  // Player dot
  const px = rt.inCar ? rt.carX : rt.playerX;
  const py = rt.inCar ? rt.carY : rt.playerY;
  ctx.fillStyle = '#F8FAFC';
  ctx.beginPath();
  ctx.arc(mx + px * sx, my + py * sy, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
