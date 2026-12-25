import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { COURSE_MAP, CURRICULUM_UNITS, getLessonsForCourse } from './data/curriculum';
import { auth, googleProvider } from './firebase';
import {
  deleteAllCloudDrafts,
  loadCloudDraft,
  loadCloudProgress,
  saveCloudDraft,
  saveCloudProgress,
} from './services/userProgressService';
import { upsertLeagueEntry } from './services/leagueService';
import {
  clearDevSessionMemory,
  fetchDevStatus,
  lockDevMode,
  setupDevPasscode,
  unlockDevMode,
  type DevAuthMode,
} from './services/devAuthService';
import type { CourseId, LessonUnit, ProgressState } from './types/curriculum';
import type { GameProject } from './data/gameProjects';
import {
  awardCityBonusXp,
  createInitialProgress,
  getEffectiveStreak,
  getNextRecommendedUnit,
  getTodayKey,
  loadProgress,
  markUnitCompleted,
  mergeProgressStates,
  saveProgress,
} from './utils/progress';
import { getCurrentWeekId, getLeagueForXp } from './utils/leagues';
import { getRankInfo } from './utils/ranks';
import { clampTotalXp, clampWeeklyXp, getEffectiveNow } from './utils/devTools';
import {
  createDevSnapshot,
  restoreDevSnapshot,
  type DevSessionSnapshot,
} from './utils/devSnapshot';
import {
  applyThemeToDocument,
  claimChampionRewards,
  loadSkin,
  lockChampionRewards,
  saveSkin,
  type SkinState,
} from './utils/skins';
import {
  claimDailyQuest,
  completeAllDailyQuestsForToday,
  createInitialDailyLog,
  getDailyQuests,
  loadDailyLog,
  recordDailyLessonCompletion,
  recordDailyXpGain,
  resetDailyQuestsForToday,
  saveDailyLog,
  seedSampleWeekActivity,
  type DailyLogState,
} from './utils/dailyQuests';
import {
  createBackupJson,
  loadLessonNotes,
  parseBackupJson,
  saveLessonNotes,
  triggerBackupDownload,
} from './utils/backup';
import { playClaimSound, playRankUpSound } from './utils/sound';
import {
  evaluateAchievements,
  loadClaimedAchievementIds,
  saveClaimedAchievementIds,
  type AchievementDef,
} from './utils/achievements';
import { loadDailyGoalXp, saveDailyGoalXp } from './utils/dailyGoal';
import {
  loadGameLabState,
  saveGameLabState,
  type GameLabState,
} from './utils/gameSandbox';
import {
  applyLocaleToDocument,
  loadLocale,
  saveLocale,
  TRANSLATIONS,
  type LocaleId,
} from './utils/i18n';
import { AchievementToast } from './components/AchievementToast';
import { TopBar, type ActiveView } from './components/TopBar';
import { CourseHub } from './components/CourseHub';
import { CoursePath } from './components/CoursePath';
import { CodingStudio } from './components/CodingStudio';
import { LeaguesView } from './components/LeaguesView';
import { SkinStudioView } from './components/SkinStudioView';
import { CityGameView } from './components/CityGameView';
import { GameLabView } from './components/GameLabView';
import { FriendsView } from './components/FriendsView';
import { ProgressView } from './components/ProgressView';
import { ShortcutModal } from './components/ShortcutModal';
import { AccountModal, type SyncStatus } from './components/AccountModal';
import { DeveloperModal } from './components/DeveloperModal';
import { LanguageCountryModal } from './components/LanguageCountryModal';
import { usePWAInstall } from './hooks/usePWAInstall';

export default function App() {
  const [progress, setProgress] = useState<ProgressState>(() => loadProgress());
  const [skin, setSkin] = useState<SkinState>(() => loadSkin());
  const [dailyLog, setDailyLog] = useState<DailyLogState>(() => loadDailyLog());
  const [gameLab, setGameLab] = useState<GameLabState>(() => loadGameLabState());
  const [lessonNotes, setLessonNotes] = useState<Record<string, string>>(() => loadLessonNotes());
  const [claimedAchievementIds, setClaimedAchievementIds] = useState<string[]>(() =>
    loadClaimedAchievementIds(),
  );
  const [dailyGoalXp, setDailyGoalXp] = useState<number>(() => loadDailyGoalXp());
  const [locale, setLocale] = useState<LocaleId>(() => loadLocale());
  const [localeModalOpen, setLocaleModalOpen] = useState(false);
  const [toastAchievement, setToastAchievement] = useState<AchievementDef | null>(null);
  const seenUnlockedRef = useRef<Set<string> | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const [leaguesMode, setLeaguesMode] = useState<'regular' | 'champions'>('regular');
  const progressRef = useRef<ProgressState>(progress);
  progressRef.current = progress;

  const [activeView, setActiveView] = useState<ActiveView>('hub');
  const [activeCourseId, setActiveCourseId] = useState<CourseId>(
    () => progress.lastCourseId ?? 'python',
  );
  const [activeLessonId, setActiveLessonId] = useState<string>(
    () => progress.lastLessonId ?? CURRICULUM_UNITS[0].id,
  );
  const [sectionFilter, setSectionFilter] = useState<'all' | 1 | 2>('all');
  const [shortcutModalOpen, setShortcutModalOpen] = useState(false);
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [devModalOpen, setDevModalOpen] = useState(false);
  const [devAuthMode, setDevAuthMode] = useState<DevAuthMode>('unconfigured');
  const [devStatusLoading, setDevStatusLoading] = useState(false);
  const [isDeveloper, setIsDeveloper] = useState(false);
  const [devTimeOffsetMs, setDevTimeOffsetMs] = useState(0);
  const [devExitNotice, setDevExitNotice] = useState<string | null>(null);
  const isDeveloperRef = useRef(isDeveloper);
  isDeveloperRef.current = isDeveloper;
  const devSnapshotRef = useRef<DevSessionSnapshot | null>(null);
  const devNoticeTimerRef = useRef<number | null>(null);
  const skinRef = useRef(skin);
  skinRef.current = skin;
  const dailyLogRef = useRef(dailyLog);
  dailyLogRef.current = dailyLog;
  const gameLabRef = useRef(gameLab);
  gameLabRef.current = gameLab;
  const lessonNotesRef = useRef(lessonNotes);
  lessonNotesRef.current = lessonNotes;
  const claimedAchievementsRef = useRef(claimedAchievementIds);
  claimedAchievementsRef.current = claimedAchievementIds;
  const activeCourseIdRef = useRef(activeCourseId);
  activeCourseIdRef.current = activeCourseId;
  const activeLessonIdRef = useRef(activeLessonId);
  activeLessonIdRef.current = activeLessonId;
  const [syncRevision, setSyncRevision] = useState(0);

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle');
  const [syncError, setSyncError] = useState<string | null>(null);
  const cloudDocExistsRef = useRef(false);
  const knownDraftIdsRef = useRef<Set<string>>(new Set());
  const draftSaveTimerRef = useRef<number | null>(null);
  const progressSaveTimerRef = useRef<number | null>(null);

  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  useEffect(() => {
    if (isDeveloper || isDeveloperRef.current) return;
    saveProgress(progress);
  }, [progress, isDeveloper]);

  useEffect(() => {
    applyThemeToDocument(skin.themeId);
    if (isDeveloper || isDeveloperRef.current) return;
    saveSkin(skin);
  }, [skin, isDeveloper]);

  useEffect(() => {
    if (isDeveloper || isDeveloperRef.current) return;
    saveDailyLog(dailyLog);
  }, [dailyLog, isDeveloper]);

  useEffect(() => {
    if (isDeveloper || isDeveloperRef.current) return;
    saveGameLabState(gameLab);
  }, [gameLab, isDeveloper]);

  useEffect(() => {
    if (isDeveloper || isDeveloperRef.current) return;
    saveLessonNotes(lessonNotes);
  }, [lessonNotes, isDeveloper]);

  useEffect(() => {
    if (isDeveloper || isDeveloperRef.current) return;
    saveClaimedAchievementIds(claimedAchievementIds);
  }, [claimedAchievementIds, isDeveloper]);

  useEffect(() => {
    saveDailyGoalXp(dailyGoalXp);
  }, [dailyGoalXp]);

  useEffect(() => {
    saveLocale(locale);
    applyLocaleToDocument(locale);
  }, [locale]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      if (devNoticeTimerRef.current !== null) {
        window.clearTimeout(devNoticeTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    return () => {
      if (draftSaveTimerRef.current !== null) {
        window.clearTimeout(draftSaveTimerRef.current);
      }
      if (progressSaveTimerRef.current !== null) {
        window.clearTimeout(progressSaveTimerRef.current);
      }
    };
  }, []);

  const flashDevExitNotice = useCallback((message: string) => {
    setDevExitNotice(message);
    if (devNoticeTimerRef.current !== null) {
      window.clearTimeout(devNoticeTimerRef.current);
    }
    devNoticeTimerRef.current = window.setTimeout(() => {
      setDevExitNotice(null);
    }, 4500);
  }, []);

  const enterDeveloperSession = useCallback(() => {
    if (draftSaveTimerRef.current !== null) {
      window.clearTimeout(draftSaveTimerRef.current);
      draftSaveTimerRef.current = null;
    }
    if (progressSaveTimerRef.current !== null) {
      window.clearTimeout(progressSaveTimerRef.current);
      progressSaveTimerRef.current = null;
    }
    if (!devSnapshotRef.current) {
      devSnapshotRef.current = createDevSnapshot({
        progress: progressRef.current,
        skin: skinRef.current,
        dailyLog: dailyLogRef.current,
        gameLab: gameLabRef.current,
        lessonNotes: lessonNotesRef.current,
        claimedAchievementIds: claimedAchievementsRef.current,
        activeCourseId: activeCourseIdRef.current,
        activeLessonId: activeLessonIdRef.current,
      });
    }
    isDeveloperRef.current = true;
    setIsDeveloper(true);
  }, []);

  const exitDeveloperSession = useCallback(
    (options?: { showNotice?: boolean; closeModal?: boolean }) => {
      if (draftSaveTimerRef.current !== null) {
        window.clearTimeout(draftSaveTimerRef.current);
        draftSaveTimerRef.current = null;
      }
      if (progressSaveTimerRef.current !== null) {
        window.clearTimeout(progressSaveTimerRef.current);
        progressSaveTimerRef.current = null;
      }
      const snapshot = devSnapshotRef.current;
      devSnapshotRef.current = null;
      isDeveloperRef.current = false;
      setIsDeveloper(false);
      setDevTimeOffsetMs(0);
      if (options?.closeModal !== false) {
        setDevModalOpen(false);
      }
      if (snapshot) {
        const restored = restoreDevSnapshot(snapshot);
        progressRef.current = restored.progress;
        skinRef.current = restored.skin;
        dailyLogRef.current = restored.dailyLog;
        gameLabRef.current = restored.gameLab;
        lessonNotesRef.current = restored.lessonNotes;
        claimedAchievementsRef.current = restored.claimedAchievementIds;
        activeCourseIdRef.current = restored.activeCourseId;
        activeLessonIdRef.current = restored.activeLessonId;
        seenUnlockedRef.current = null;
        setToastAchievement(null);
        setProgress(restored.progress);
        setSkin(restored.skin);
        applyThemeToDocument(restored.skin.themeId);
        setDailyLog(restored.dailyLog);
        setGameLab(restored.gameLab);
        setLessonNotes(restored.lessonNotes);
        setClaimedAchievementIds(restored.claimedAchievementIds);
        setActiveCourseId(restored.activeCourseId);
        setActiveLessonId(restored.activeLessonId);
        setSyncRevision((r) => r + 1);
      }
      if (options?.showNotice) {
        flashDevExitNotice('Geliştirici modundan çıkıldı. Bu oturumdaki tüm değişiklikler geri alındı.');
      }
    },
    [flashDevExitNotice],
  );

  const syncWithCloud = useCallback(async (signedInUser: User) => {
    if (isDeveloperRef.current) return;
    setSyncStatus('syncing');
    setSyncError(null);
    try {
      const remote = await loadCloudProgress(signedInUser.uid);
      const merged = remote
        ? mergeProgressStates(progressRef.current, remote, CURRICULUM_UNITS, {
            preserveHigherXp: false,
          })
        : {
            ...progressRef.current,
            lastCourseId: progressRef.current.lastCourseId ?? 'python',
            lastLessonId: progressRef.current.lastLessonId ?? CURRICULUM_UNITS[0].id,
          };

      cloudDocExistsRef.current = Boolean(remote);
      setProgress(merged);
      progressRef.current = merged;

      if (merged.lastCourseId && COURSE_MAP[merged.lastCourseId]) {
        setActiveCourseId(merged.lastCourseId);
      }
      if (merged.lastLessonId) {
        setActiveLessonId(merged.lastLessonId);
      }

      await saveCloudProgress(signedInUser, merged, Boolean(remote));
      cloudDocExistsRef.current = true;

      // Best-effort sync to current weekly league leaderboard
      const weekId = getCurrentWeekId();
      const weeklyXp = merged.weekId === weekId ? merged.weeklyXp ?? 0 : 0;
      const leagueInfo = getLeagueForXp(merged.xp);
      const rankInfo = getRankInfo(merged.xp);
      void upsertLeagueEntry(signedInUser, leagueInfo.tier.id, rankInfo.tier.id, weeklyXp, weekId).catch(() => {
        // Keep core progress sync unaffected if league upsert fails transiently
      });

      setSyncRevision((r) => r + 1);
      setSyncStatus('synced');
    } catch {
      setSyncStatus('error');
      setSyncError('Bulut eşitleme sırasında bir sorun oluştu. İnternet bağlantını kontrol edip tekrar dene.');
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      knownDraftIdsRef.current.clear();

      if (nextUser) {
        void syncWithCloud(nextUser);
      } else {
        cloudDocExistsRef.current = false;
        clearDevSessionMemory();
        if (isDeveloperRef.current || devSnapshotRef.current) {
          exitDeveloperSession({ showNotice: false });
        } else {
          setIsDeveloper(false);
          setDevTimeOffsetMs(0);
        }
        setSyncStatus('idle');
        setSyncError(null);
      }
    });
    return unsubscribe;
  }, [syncWithCloud, exitDeveloperSession]);

  // Global hidden shortcut: Ctrl+Shift+D / Cmd+Shift+D opens Developer Modal
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        setDevModalOpen((open) => !open);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Refresh server-side developer auth status whenever modal opens or user changes
  useEffect(() => {
    if (!devModalOpen || !user) return;
    let cancelled = false;
    setDevStatusLoading(true);
    void fetchDevStatus(user)
      .then((status) => {
        if (cancelled) return;
        setDevAuthMode(status.mode);
        if (status.isDeveloper) {
          enterDeveloperSession();
        } else if (isDeveloperRef.current || devSnapshotRef.current) {
          exitDeveloperSession({ showNotice: true, closeModal: false });
        } else {
          setIsDeveloper(false);
        }
      })
      .catch(() => {
        if (cancelled) return;
        if (isDeveloperRef.current || devSnapshotRef.current) {
          exitDeveloperSession({ showNotice: true, closeModal: false });
        } else {
          setIsDeveloper(false);
        }
      })
      .finally(() => {
        if (!cancelled) setDevStatusLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [devModalOpen, user, enterDeveloperSession, exitDeveloperSession]);

  const scheduleCloudProgressSave = useCallback(
    (nextState: ProgressState) => {
      if (!user || isDeveloperRef.current) return;
      if (progressSaveTimerRef.current !== null) {
        window.clearTimeout(progressSaveTimerRef.current);
      }
      progressSaveTimerRef.current = window.setTimeout(async () => {
        setSyncStatus('syncing');
        setSyncError(null);
        try {
          await saveCloudProgress(user, nextState, cloudDocExistsRef.current);
          cloudDocExistsRef.current = true;
          setSyncStatus('synced');
        } catch {
          setSyncStatus('error');
          setSyncError('İlerleme buluta kaydedilemedi. Biraz sonra tekrar dene.');
        }
      }, 1500);
    },
    [user],
  );

  // Load saved cloud draft once when opening a lesson while signed in
  useEffect(() => {
    if (!authReady || !user || activeView !== 'studio') return;
    if (knownDraftIdsRef.current.has(activeLessonId)) return;

    let cancelled = false;
    const targetLessonId = activeLessonId;
    const targetUid = user.uid;

    void (async () => {
      try {
        const remoteCode = await loadCloudDraft(targetUid, targetLessonId);
        if (cancelled) return;
        knownDraftIdsRef.current.add(targetLessonId);
        if (remoteCode !== null) {
          setProgress((prev) => ({
            ...prev,
            savedCode: {
              ...prev.savedCode,
              [targetLessonId]: remoteCode,
            },
          }));
          setSyncRevision((r) => r + 1);
        }
      } catch {
        // Keep local draft seamlessly if offline or unreadable
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [authReady, user, activeView, activeLessonId]);

  const effectiveStreak = useMemo(() => getEffectiveStreak(progress), [progress]);
  const dailyQuests = useMemo(() => getDailyQuests(dailyLog), [dailyLog]);
  const todayXp = useMemo(() => dailyLog.days[getTodayKey()]?.xp ?? 0, [dailyLog]);
  const notesCount = useMemo(
    () => Object.values(lessonNotes).filter((t) => t.trim().length > 0).length,
    [lessonNotes],
  );
  const achievementSummary = useMemo(
    () =>
      evaluateAchievements(progress, skin, CURRICULUM_UNITS, {
        notesCount,
        dailyLog,
        claimedIds: claimedAchievementIds,
      }),
    [progress, skin, notesCount, dailyLog, claimedAchievementIds],
  );

  // Show a non-blocking toast when a new achievement unlocks after initial load
  useEffect(() => {
    const unlockedItems = achievementSummary.items.filter((i) => i.unlocked);
    const currentSet = new Set(unlockedItems.map((i) => i.id));
    if (seenUnlockedRef.current === null) {
      seenUnlockedRef.current = currentSet;
      return;
    }
    const newlyUnlocked = unlockedItems.find((i) => !seenUnlockedRef.current?.has(i.id));
    seenUnlockedRef.current = currentSet;
    if (newlyUnlocked) {
      setToastAchievement(newlyUnlocked);
      playRankUpSound();
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      toastTimerRef.current = window.setTimeout(() => {
        setToastAchievement(null);
      }, 5500);
    }
  }, [achievementSummary]);

  const nextRecommended = useMemo(
    () =>
      getNextRecommendedUnit(
        CURRICULUM_UNITS,
        progress.completedIds,
        progress.lastLessonId,
      ),
    [progress.completedIds, progress.lastLessonId],
  );

  const activeCourse = COURSE_MAP[activeCourseId];
  const courseLessons = useMemo(
    () => getLessonsForCourse(activeCourseId),
    [activeCourseId],
  );

  const activeLessonIndex = courseLessons.findIndex((l) => l.id === activeLessonId);
  const activeLesson = courseLessons[activeLessonIndex] ?? courseLessons[0];
  const prevLesson = activeLessonIndex > 0 ? courseLessons[activeLessonIndex - 1] : null;
  const nextLesson =
    activeLessonIndex >= 0 && activeLessonIndex < courseLessons.length - 1
      ? courseLessons[activeLessonIndex + 1]
      : null;

  const handleSelectCourse = (courseId: CourseId) => {
    setActiveCourseId(courseId);
    setActiveView('course');
    setProgress((prev) => {
      const next = { ...prev, lastCourseId: courseId };
      scheduleCloudProgressSave(next);
      return next;
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenLesson = (lesson: LessonUnit) => {
    setActiveCourseId(lesson.courseId);
    setActiveLessonId(lesson.id);
    setActiveView('studio');
    setProgress((prev) => {
      const next = {
        ...prev,
        lastCourseId: lesson.courseId,
        lastLessonId: lesson.id,
      };
      scheduleCloudProgressSave(next);
      return next;
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigateHub = (section: 'all' | 1 | 2) => {
    setSectionFilter(section);
    setActiveView('hub');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCodeChange = (unitId: string, code: string) => {
    setProgress((prev) => ({
      ...prev,
      savedCode: {
        ...prev.savedCode,
        [unitId]: code,
      },
    }));

    if (user && !isDeveloperRef.current) {
      if (draftSaveTimerRef.current !== null) {
        window.clearTimeout(draftSaveTimerRef.current);
      }
      const targetUid = user.uid;
      draftSaveTimerRef.current = window.setTimeout(async () => {
        setSyncStatus('syncing');
        try {
          const exists = knownDraftIdsRef.current.has(unitId);
          await saveCloudDraft(targetUid, unitId, code, exists);
          knownDraftIdsRef.current.add(unitId);
          setSyncStatus('synced');
        } catch {
          setSyncStatus('error');
        }
      }, 1800);
    }
  };

  const handleUnitPassed = (unit: LessonUnit) => {
    const prevRank = getRankInfo(progressRef.current.xp);
    const outcome = markUnitCompleted(progressRef.current, unit);
    const nextRank = getRankInfo(outcome.state.xp);
    const rankUpLabel =
      outcome.newlyCompleted && nextRank.displayName !== prevRank.displayName
        ? nextRank.displayName
        : undefined;
    const updatedState: ProgressState = {
      ...outcome.state,
      lastCourseId: unit.courseId,
      lastLessonId: unit.id,
    };
    progressRef.current = updatedState;
    setProgress(updatedState);

    if (outcome.newlyCompleted) {
      setDailyLog((prev) =>
        recordDailyLessonCompletion(prev, unit.courseId, outcome.xpGained),
      );
    }

    if (user && !isDeveloperRef.current) {
      if (progressSaveTimerRef.current !== null) {
        window.clearTimeout(progressSaveTimerRef.current);
      }
      setSyncStatus('syncing');
      setSyncError(null);
      void saveCloudProgress(user, updatedState, cloudDocExistsRef.current)
        .then(() => {
          cloudDocExistsRef.current = true;
          setSyncStatus('synced');
        })
        .catch(() => {
          setSyncStatus('error');
          setSyncError('Ders tamamlandı ancak bulut kaydı gecikti.');
        });

      const weekId = getCurrentWeekId();
      const weeklyXp = updatedState.weekId === weekId ? updatedState.weeklyXp ?? 0 : 0;
      const leagueInfo = getLeagueForXp(updatedState.xp);
      void upsertLeagueEntry(user, leagueInfo.tier.id, nextRank.tier.id, weeklyXp, weekId).catch(() => {
        // League update is best-effort
      });
    }

    return {
      xpGained: outcome.xpGained,
      newlyCompleted: outcome.newlyCompleted,
      rankUpLabel,
    };
  };

  const handleAwardCityXp = (xpAmount: number) => {
    const updatedState = awardCityBonusXp(progressRef.current, xpAmount);
    progressRef.current = updatedState;
    setProgress(updatedState);
    if (xpAmount > 0) {
      setDailyLog((prev) => recordDailyXpGain(prev, xpAmount));
    }
    if (user && !isDeveloperRef.current) {
      scheduleCloudProgressSave(updatedState);
      const weekId = getCurrentWeekId();
      const weeklyXp = updatedState.weekId === weekId ? updatedState.weeklyXp ?? 0 : 0;
      const leagueInfo = getLeagueForXp(updatedState.xp);
      const rankInfo = getRankInfo(updatedState.xp);
      void upsertLeagueEntry(user, leagueInfo.tier.id, rankInfo.tier.id, weeklyXp, weekId).catch(() => {
        // League update is best-effort
      });
    }
  };

  const handleSaveGameProjectCode = (projectId: string, code: string) => {
    setGameLab((prev) => ({
      ...prev,
      savedCode: {
        ...prev.savedCode,
        [projectId]: code,
      },
    }));
  };

  const handleCompleteGameProject = (project: GameProject) => {
    const alreadyDone = gameLabRef.current.completedProjectIds.includes(project.id);
    if (alreadyDone) {
      return { newlyCompleted: false, xpGained: 0 };
    }
    const nextState: GameLabState = {
      ...gameLabRef.current,
      completedProjectIds: [...gameLabRef.current.completedProjectIds, project.id],
    };
    gameLabRef.current = nextState;
    setGameLab(nextState);
    handleAwardCityXp(project.xp);
    return { newlyCompleted: true, xpGained: project.xp };
  };

  const handleClaimDailyQuest = (questId: string) => {
    const outcome = claimDailyQuest(dailyLog, questId);
    if (!outcome.claimed || outcome.rewardXp <= 0) return;
    setDailyLog(outcome.state);
    playClaimSound();
    handleAwardCityXp(outcome.rewardXp);
  };

  const handleNoteChange = (unitId: string, text: string) => {
    const safeText = text.slice(0, 4000);
    setLessonNotes((prev) => {
      if (!safeText.trim()) {
        const next = { ...prev };
        delete next[unitId];
        return next;
      }
      return { ...prev, [unitId]: safeText };
    });
  };

  const handleClaimAchievement = (achievementId: string, rewardXp: number) => {
    if (claimedAchievementIds.includes(achievementId)) return;
    setClaimedAchievementIds((prev) => [...prev, achievementId]);
    playClaimSound();
    handleAwardCityXp(rewardXp);
  };

  const handleClaimAllAchievements = (items: { id: string; rewardXp: number }[]) => {
    const freshItems = items.filter((item) => !claimedAchievementIds.includes(item.id));
    if (freshItems.length === 0) return;
    setClaimedAchievementIds((prev) => [
      ...prev,
      ...freshItems.map((i) => i.id),
    ]);
    const totalXp = freshItems.reduce((sum, i) => sum + i.rewardXp, 0);
    playRankUpSound();
    handleAwardCityXp(totalXp);
  };

  const handleStartRandomLesson = () => {
    const incomplete = CURRICULUM_UNITS.filter((u) => !progressRef.current.completedIds.includes(u.id));
    const pool = incomplete.length > 0 ? incomplete : CURRICULUM_UNITS;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    if (picked) {
      handleOpenLesson(picked);
    }
  };

  const handleExportBackup = () => {
    const json = createBackupJson(progressRef.current, skin, lessonNotes, dailyLog);
    triggerBackupDownload(json);
  };

  const handleImportBackup = (rawText: string) => {
    const parsed = parseBackupJson(rawText, CURRICULUM_UNITS);
    progressRef.current = parsed.progress;
    setProgress(parsed.progress);
    if (!isDeveloperRef.current) {
      saveProgress(parsed.progress);
    }
    setSkin(parsed.skin);
    setLessonNotes(parsed.notes);
    if (parsed.daily) {
      setDailyLog(parsed.daily);
    }
    if (parsed.progress.lastCourseId && COURSE_MAP[parsed.progress.lastCourseId]) {
      setActiveCourseId(parsed.progress.lastCourseId);
    }
    if (parsed.progress.lastLessonId) {
      setActiveLessonId(parsed.progress.lastLessonId);
    }
    setSyncRevision((r) => r + 1);
    scheduleCloudProgressSave(parsed.progress);
  };

  const handleResetProgress = () => {
    if (draftSaveTimerRef.current !== null) {
      window.clearTimeout(draftSaveTimerRef.current);
      draftSaveTimerRef.current = null;
    }
    if (progressSaveTimerRef.current !== null) {
      window.clearTimeout(progressSaveTimerRef.current);
      progressSaveTimerRef.current = null;
    }
    const fresh = createInitialProgress();
    progressRef.current = fresh;
    setProgress(fresh);
    if (!isDeveloperRef.current) {
      saveProgress(fresh);
    }
    setDailyLog(createInitialDailyLog());
    setLessonNotes({});
    setClaimedAchievementIds([]);
    seenUnlockedRef.current = new Set();
    setToastAchievement(null);
    setActiveCourseId('python');
    setActiveLessonId(CURRICULUM_UNITS[0].id);
    setSyncRevision((r) => r + 1);

    if (user && !isDeveloperRef.current) {
      setSyncStatus('syncing');
      setSyncError(null);
      void Promise.all([
        saveCloudProgress(user, fresh, cloudDocExistsRef.current),
        deleteAllCloudDrafts(user.uid),
      ])
        .then(() => {
          cloudDocExistsRef.current = true;
          knownDraftIdsRef.current.clear();
          setSyncStatus('synced');
        })
        .catch(() => {
          setSyncStatus('error');
          setSyncError('Bulut verileri sıfırlanırken bir sorun oluştu.');
        });
    }
  };

  const handleSignIn = async () => {
    setSyncError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code =
        err && typeof err === 'object' && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      if (code === 'auth/popup-blocked') {
        setSyncError('Tarayıcı açılır pencereyi engelledi. İzin verip tekrar dene.');
      } else if (code !== 'auth/popup-closed-by-user') {
        setSyncError('Google ile giriş yapılamadı. Lütfen tekrar dene.');
      }
    }
  };

  const handleSignOut = async () => {
    setSyncError(null);
    try {
      if (draftSaveTimerRef.current !== null) {
        window.clearTimeout(draftSaveTimerRef.current);
      }
      if (progressSaveTimerRef.current !== null) {
        window.clearTimeout(progressSaveTimerRef.current);
      }
      if (isDeveloperRef.current || devSnapshotRef.current) {
        await lockDevMode(user);
        exitDeveloperSession({ showNotice: false });
      }
      await signOut(auth);
      setAccountModalOpen(false);
    } catch {
      setSyncError('Çıkış yapılırken bir sorun oluştu.');
    }
  };

  const handleResumeFromAccount = () => {
    const lesson =
      CURRICULUM_UNITS.find((u) => u.id === progress.lastLessonId) ?? nextRecommended;
    handleOpenLesson(lesson);
  };

  const applyDevProgressUpdate = (updater: (prev: ProgressState) => ProgressState) => {
    const next = updater(progressRef.current);
    progressRef.current = next;
    setProgress(next);
    // Developer edits remain strictly in memory (sandboxed) and are reverted on exit.
  };

  const handleDevSetupPasscode = async (passcode: string) => {
    if (!user) throw new Error('Önce Google hesabınla giriş yap.');
    const result = await setupDevPasscode(user, passcode);
    setDevAuthMode(result.mode);
    if (result.isDeveloper) {
      enterDeveloperSession();
    }
  };

  const handleDevUnlock = async (passcode: string) => {
    if (!user) throw new Error('Önce Google hesabınla giriş yap.');
    const result = await unlockDevMode(user, passcode);
    setDevAuthMode(result.mode);
    if (result.isDeveloper) {
      enterDeveloperSession();
    }
  };

  const handleDevLock = async () => {
    await lockDevMode(user);
    exitDeveloperSession({ showNotice: true });
  };

  const handleDevSetTotalXp = (nextXp: number) => {
    if (!isDeveloper) return;
    const clamped = clampTotalXp(nextXp);
    applyDevProgressUpdate((prev) => ({
      ...prev,
      xp: clamped,
    }));
  };

  const handleDevSetWeeklyXp = (nextWeeklyXp: number) => {
    if (!isDeveloper) return;
    const clamped = clampWeeklyXp(nextWeeklyXp);
    const weekId = getCurrentWeekId(getEffectiveNow(devTimeOffsetMs));
    applyDevProgressUpdate((prev) => ({
      ...prev,
      weeklyXp: clamped,
      weekId,
    }));
  };

  const handleDevAdjustStreak = (deltaDays: number) => {
    if (!isDeveloper) return;
    const today = getTodayKey();
    applyDevProgressUpdate((prev) => {
      const nextStreak = Math.max(0, Math.min(36500, prev.streak + Math.floor(deltaDays)));
      return {
        ...prev,
        streak: nextStreak,
        bestStreak: Math.max(prev.bestStreak, nextStreak),
        lastActiveDate: today,
      };
    });
  };

  const handleDevCompleteLessonsCount = (count: number) => {
    if (!isDeveloper) return;
    applyDevProgressUpdate((prev) => {
      let state = prev;
      let added = 0;
      for (const unit of CURRICULUM_UNITS) {
        if (added >= count) break;
        if (!state.completedIds.includes(unit.id)) {
          state = markUnitCompleted(state, unit).state;
          added += 1;
        }
      }
      return state;
    });
  };

  const handleDevCompleteActiveCourse = () => {
    if (!isDeveloper) return;
    applyDevProgressUpdate((prev) => {
      let state = prev;
      for (const unit of courseLessons) {
        if (!state.completedIds.includes(unit.id)) {
          state = markUnitCompleted(state, unit).state;
        }
      }
      return state;
    });
  };

  const handleDevCompleteAllLessons = () => {
    if (!isDeveloper) return;
    applyDevProgressUpdate((prev) => {
      let state = prev;
      for (const unit of CURRICULUM_UNITS) {
        if (!state.completedIds.includes(unit.id)) {
          state = markUnitCompleted(state, unit).state;
        }
      }
      return state;
    });
  };

  const handleDevUnlockChampionRewards = (addWin = false) => {
    if (!isDeveloper) return;
    const weekId = getCurrentWeekId(getEffectiveNow(devTimeOffsetMs));
    setSkin((prev) => {
      if (addWin) {
        return {
          ...prev,
          championUnlocked: true,
          championWins: prev.championWins + 1,
          claimedChampionWeeks: prev.claimedChampionWeeks.includes(weekId)
            ? prev.claimedChampionWeeks
            : [...prev.claimedChampionWeeks, weekId],
        };
      }
      return {
        ...prev,
        championUnlocked: true,
      };
    });
  };

  const handleDevLockChampionRewards = () => {
    if (!isDeveloper) return;
    setSkin((prev) => lockChampionRewards(prev));
  };

  const handleDevCompleteDailyQuests = () => {
    if (!isDeveloper) return;
    setDailyLog((prev) => completeAllDailyQuestsForToday(prev));
  };

  const handleDevResetDailyQuests = () => {
    if (!isDeveloper) return;
    setDailyLog((prev) => resetDailyQuestsForToday(prev));
  };

  const handleDevSeedWeeklyChart = () => {
    if (!isDeveloper) return;
    setDailyLog((prev) => seedSampleWeekActivity(prev));
  };

  const handleDevUnlockEverythingBundle = () => {
    if (!isDeveloper) return;
    const today = getTodayKey();
    const weekId = getCurrentWeekId(getEffectiveNow(devTimeOffsetMs));
    applyDevProgressUpdate((prev) => {
      let state = prev;
      for (const unit of CURRICULUM_UNITS) {
        if (!state.completedIds.includes(unit.id)) {
          state = markUnitCompleted(state, unit).state;
        }
      }
      const nextXp = Math.max(state.xp, 34000);
      const nextStreak = Math.max(state.streak, 30);
      return {
        ...state,
        xp: nextXp,
        streak: nextStreak,
        bestStreak: Math.max(state.bestStreak, nextStreak),
        lastActiveDate: today,
        weeklyXp: Math.max(state.weeklyXp ?? 0, 5000),
        weekId,
      };
    });
    setSkin((prev) => claimChampionRewards(prev, weekId));
    setDailyLog((prev) => completeAllDailyQuestsForToday(seedSampleWeekActivity(prev)));
  };

  const handlePrimaryAction = () => {
    if (activeView === 'studio') {
      setActiveView('course');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (activeView === 'course') {
      const nextInCourse =
        courseLessons.find((l) => !progress.completedIds.includes(l.id)) ?? courseLessons[0];
      handleOpenLesson(nextInCourse);
    } else {
      handleOpenLesson(nextRecommended);
    }
  };

  const tNav = TRANSLATIONS[locale].nav;
  const tFooter = TRANSLATIONS[locale].footer;

  const primaryLabel =
    activeView === 'studio'
      ? tNav.backToCourse
      : activeView === 'course'
        ? `${activeCourse.language} · ${tNav.continueBtn}`
        : progress.completedIds.length === 0
          ? tNav.startFirst
          : tNav.continueBtn;

  const mobileNavBtn = (active: boolean) =>
    `flex-1 py-2.5 text-center text-xs font-medium transition-colors whitespace-nowrap ${
      active ? 'text-[var(--kl-accent-text)]' : 'text-[#94A3B8]'
    }`;

  return (
    <div className="min-h-screen bg-[var(--kl-bg)] text-[#F1F5F9] flex flex-col">
      <TopBar
        activeView={activeView}
        activeSectionFilter={sectionFilter}
        locale={locale}
        countryCode={skin.countryCode}
        user={user}
        isDeveloper={isDeveloper}
        unclaimedAchievementsCount={achievementSummary.unclaimedCount}
        onNavigateHub={handleNavigateHub}
        onNavigateLeagues={() => {
          setLeaguesMode('regular');
          setActiveView('leagues');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onNavigateSkins={() => {
          setActiveView('skins');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onNavigateCity={() => {
          setActiveView('city');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onNavigateGameLab={() => {
          setActiveView('gamelab');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onNavigateFriends={() => {
          setActiveView('friends');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onNavigateProgress={() => {
          setActiveView('progress');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenLocale={() => setLocaleModalOpen(true)}
        onOpenShortcut={() => setShortcutModalOpen(true)}
        onOpenAccount={() => setAccountModalOpen(true)}
        onOpenDeveloper={() => setDevModalOpen(true)}
        onPrimaryAction={handlePrimaryAction}
        primaryLabel={primaryLabel}
      />

      {/* Compact mobile sub-nav */}
      <nav
        aria-label="Mobile navigation"
        className="flex md:hidden items-center border-b border-[var(--kl-border)] bg-[var(--kl-surface)] px-2 overflow-x-auto"
      >
        <button
          type="button"
          onClick={() => handleNavigateHub('all')}
          className={mobileNavBtn((activeView === 'hub' && sectionFilter === 'all') || activeView === 'course')}
        >
          {tNav.courses}
        </button>
        <button
          type="button"
          onClick={() => handleNavigateHub(1)}
          className={mobileNavBtn(activeView === 'hub' && sectionFilter === 1)}
        >
          {tNav.part1}
        </button>
        <button
          type="button"
          onClick={() => handleNavigateHub(2)}
          className={mobileNavBtn(activeView === 'hub' && sectionFilter === 2)}
        >
          {tNav.part2}
        </button>
        <button
          type="button"
          onClick={() => {
            setLeaguesMode('regular');
            setActiveView('leagues');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className={mobileNavBtn(activeView === 'leagues')}
        >
          {tNav.leagues}
        </button>
        <button
          type="button"
          onClick={() => {
            setActiveView('skins');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className={mobileNavBtn(activeView === 'skins')}
        >
          {tNav.skins}
        </button>
        <button
          type="button"
          onClick={() => {
            setActiveView('city');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className={mobileNavBtn(activeView === 'city')}
        >
          {tNav.city}
        </button>
        <button
          type="button"
          onClick={() => {
            setActiveView('gamelab');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className={mobileNavBtn(activeView === 'gamelab')}
        >
          {tNav.workshop}
        </button>
        <button
          type="button"
          onClick={() => {
            setActiveView('friends');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className={mobileNavBtn(activeView === 'friends')}
        >
          {tNav.friends}
        </button>
        <button
          type="button"
          onClick={() => setActiveView('progress')}
          className={mobileNavBtn(activeView === 'progress')}
        >
          {tNav.progress}
        </button>
      </nav>

      <div className="flex-1">
        {activeView === 'hub' && (
          <CourseHub
            locale={locale}
            units={CURRICULUM_UNITS}
            progress={progress}
            effectiveStreak={effectiveStreak}
            dailyQuests={dailyQuests}
            todayXp={todayXp}
            dailyGoalXp={dailyGoalXp}
            unclaimedAchievementsCount={achievementSummary.unclaimedCount}
            sectionFilter={sectionFilter}
            onSectionFilterChange={setSectionFilter}
            onDailyGoalChange={setDailyGoalXp}
            onSelectCourse={handleSelectCourse}
            onOpenLesson={handleOpenLesson}
            onClaimQuest={handleClaimDailyQuest}
            onOpenRanks={() => {
              setActiveView('progress');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenLeagues={() => {
              setActiveView('leagues');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenGameLab={() => {
              setActiveView('gamelab');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onStartRecommended={() => handleOpenLesson(nextRecommended)}
            onStartRandom={handleStartRandomLesson}
          />
        )}

        {activeView === 'course' && (
          <CoursePath
            course={activeCourse}
            lessons={courseLessons}
            progress={progress}
            onBackToHub={() => handleNavigateHub('all')}
            onSwitchCourse={handleSelectCourse}
            onOpenLesson={handleOpenLesson}
          />
        )}

        {activeView === 'studio' && (
          <CodingStudio
            locale={locale}
            unit={activeLesson}
            totalUnits={courseLessons.length}
            isCompleted={progress.completedIds.includes(activeLesson.id)}
            initialCode={progress.savedCode[activeLesson.id] ?? activeLesson.starterCode}
            note={lessonNotes[activeLesson.id] ?? ''}
            syncRevision={syncRevision}
            prevUnit={prevLesson}
            nextUnit={nextLesson}
            onCodeChange={handleCodeChange}
            onNoteChange={handleNoteChange}
            onUnitPassed={handleUnitPassed}
            onBackToMap={() => {
              setActiveView('course');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onNavigateUnit={handleOpenLesson}
          />
        )}

        {activeView === 'leagues' && (
          <LeaguesView
            progress={progress}
            user={user}
            skin={skin}
            devTimeOffsetMs={isDeveloper ? devTimeOffsetMs : 0}
            initialMode={leaguesMode}
            onBackToHub={() => handleNavigateHub('all')}
            onOpenAccount={() => setAccountModalOpen(true)}
            onStartLesson={() => handleOpenLesson(nextRecommended)}
            onOpenSkins={() => {
              setActiveView('skins');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onClaimChampionRewards={(weekId) => {
              setSkin((prev) => claimChampionRewards(prev, weekId));
            }}
          />
        )}

        {activeView === 'skins' && (
          <SkinStudioView
            skin={skin}
            onUpdateSkin={setSkin}
            onBackToHub={() => handleNavigateHub('all')}
            onOpenChampionsLeague={() => {
              setLeaguesMode('champions');
              setActiveView('leagues');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {activeView === 'city' && (
          <CityGameView
            progress={progress}
            onAwardXp={handleAwardCityXp}
            onBackToHub={() => handleNavigateHub('all')}
          />
        )}

        {activeView === 'gamelab' && (
          <GameLabView
            gameLab={gameLab}
            onSaveProjectCode={handleSaveGameProjectCode}
            onCompleteProject={handleCompleteGameProject}
            onOpenCoop={() => {
              setActiveView('friends');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onBackToHub={() => handleNavigateHub('all')}
          />
        )}

        {activeView === 'friends' && (
          <FriendsView
            user={user}
            progress={progress}
            skin={skin}
            gameLab={gameLab}
            effectiveStreak={effectiveStreak}
            isDeveloper={isDeveloper}
            onOpenAccount={() => setAccountModalOpen(true)}
            onBackToHub={() => handleNavigateHub('all')}
          />
        )}

        {activeView === 'progress' && (
          <ProgressView
            locale={locale}
            units={CURRICULUM_UNITS}
            progress={progress}
            skin={skin}
            dailyLog={dailyLog}
            notesCount={notesCount}
            claimedAchievementIds={claimedAchievementIds}
            effectiveStreak={effectiveStreak}
            accountEmail={user?.email ?? null}
            onBackToHub={() => handleNavigateHub('all')}
            onOpenCourse={handleSelectCourse}
            onClaimAchievement={handleClaimAchievement}
            onClaimAllAchievements={handleClaimAllAchievements}
            onExportBackup={handleExportBackup}
            onImportBackup={handleImportBackup}
            onResetProgress={handleResetProgress}
          />
        )}
      </div>

      <footer className="border-t border-[var(--kl-border)] bg-[var(--kl-bg)] py-6">
        <div className="mx-auto flex max-w-[1280px] flex-col items-center justify-between gap-2 px-5 text-xs text-[#64748B] sm:flex-row sm:px-8">
          <p>{tFooter.summary}</p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setLocaleModalOpen(true)}
              className="text-[#94A3B8] transition-colors hover:text-[var(--kl-accent-text)]"
            >
              {tFooter.languageRegion} ({locale.toUpperCase()} / {skin.countryCode})
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => setAccountModalOpen(true)}
              className="text-[#94A3B8] transition-colors hover:text-[var(--kl-accent-text)]"
            >
              {user ? tFooter.account : tFooter.signIn}
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => setShortcutModalOpen(true)}
              className="text-[#94A3B8] transition-colors hover:text-[var(--kl-accent-text)]"
            >
              {tFooter.desktopShortcut}
            </button>
            <span aria-hidden="true">·</span>
            <p>{user ? tFooter.cloudSync : tFooter.localStorage}</p>
          </div>
        </div>
      </footer>

      <ShortcutModal
        open={shortcutModalOpen}
        isInstallable={isInstallable}
        isInstalled={isInstalled}
        isIOS={isIOS}
        onInstallApp={install}
        onClose={() => setShortcutModalOpen(false)}
      />

      <AccountModal
        open={accountModalOpen}
        user={user}
        authReady={authReady}
        syncStatus={syncStatus}
        syncError={syncError}
        completedCount={progress.completedIds.length}
        xp={progress.xp}
        skin={skin}
        isDeveloper={isDeveloper}
        lastCourseId={progress.lastCourseId}
        lastLessonId={progress.lastLessonId}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
        onSyncNow={async () => {
          if (user) {
            await syncWithCloud(user);
          }
        }}
        onResumeLesson={handleResumeFromAccount}
        onOpenDeveloper={() => setDevModalOpen(true)}
        onClose={() => setAccountModalOpen(false)}
      />

      <DeveloperModal
        open={devModalOpen}
        user={user}
        authMode={devAuthMode}
        statusLoading={devStatusLoading}
        isDeveloper={isDeveloper}
        progress={progress}
        skin={skin}
        activeCourseId={activeCourseId}
        devTimeOffsetMs={devTimeOffsetMs}
        totalLessonsCount={CURRICULUM_UNITS.length}
        onClose={() => setDevModalOpen(false)}
        onOpenAccount={() => setAccountModalOpen(true)}
        onSetupPasscode={handleDevSetupPasscode}
        onUnlock={handleDevUnlock}
        onLock={handleDevLock}
        onSetTotalXp={handleDevSetTotalXp}
        onSetWeeklyXp={handleDevSetWeeklyXp}
        onAdjustStreak={handleDevAdjustStreak}
        onCompleteLessonsCount={handleDevCompleteLessonsCount}
        onCompleteActiveCourse={handleDevCompleteActiveCourse}
        onCompleteAllLessons={handleDevCompleteAllLessons}
        onResetProgress={handleResetProgress}
        onSetTimeOffsetMs={(offsetMs) => {
          if (isDeveloper) {
            setDevTimeOffsetMs(offsetMs);
          }
        }}
        onOpenChampionsLeague={() => {
          setLeaguesMode('champions');
          setActiveView('leagues');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onUnlockChampionRewards={handleDevUnlockChampionRewards}
        onLockChampionRewards={handleDevLockChampionRewards}
        onCompleteDailyQuests={handleDevCompleteDailyQuests}
        onResetDailyQuests={handleDevResetDailyQuests}
        onSeedWeeklyChart={handleDevSeedWeeklyChart}
        onUnlockEverythingBundle={handleDevUnlockEverythingBundle}
        onExportBackup={handleExportBackup}
      />

      <LanguageCountryModal
        open={localeModalOpen}
        locale={locale}
        countryCode={skin.countryCode}
        onSelectLocale={setLocale}
        onSelectCountry={(code) =>
          setSkin((prev) => ({
            ...prev,
            countryCode: code,
          }))
        }
        onClose={() => setLocaleModalOpen(false)}
      />

      <AchievementToast
        locale={locale}
        achievement={toastAchievement}
        onDismiss={() => setToastAchievement(null)}
        onOpenProgress={() => {
          setActiveView('progress');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      {devExitNotice && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-xl border border-amber-400/40 bg-[var(--kl-surface)] px-4 py-2.5 text-xs font-medium text-amber-200 shadow-xl"
        >
          {devExitNotice}
        </div>
      )}
    </div>
  );
}
