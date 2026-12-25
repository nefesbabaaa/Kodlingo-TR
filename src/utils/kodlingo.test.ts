import test from 'node:test';
import assert from 'node:assert/strict';
import { COURSES, CURRICULUM_UNITS, SECTIONS, getLessonsForCourse } from '../data/curriculum';
import { checkUnitCode } from './codeChecker';
import {
  awardCityBonusXp,
  createInitialProgress,
  getEffectiveStreak,
  getNextRecommendedUnit,
  markUnitCompleted,
  mergeProgressStates,
} from './progress';
import {
  computeMissionReward,
  getLearnedCourseIds,
  pickMissionUnit,
} from '../game/cityMissions';
import { CAR_SPECS, buildCityLayout, isPointBlocked } from '../game/cityWorld';
import { normalizeShortcutUrl } from './shortcut';
import { RANK_TIERS, getRankInfo } from './ranks';
import {
  LEAGUE_TIERS,
  getCurrentWeekId,
  getLeagueForXp,
  getWeekResetCountdown,
  getZoneBoundaries,
  getZoneForPosition,
  sortLeagueEntries,
  type LeagueEntry,
} from './leagues';
import { COUNTRY_JERSEYS, getCountryJersey } from '../data/countryJerseys';
import { selectChampionsRoster } from './championsLeague';
import {
  claimChampionRewards,
  createDefaultSkin,
  isHatUnlocked,
  isOutfitUnlocked,
  isThemeUnlocked,
  lockChampionRewards,
} from './skins';
import {
  DAY_MS,
  getEffectiveNow,
  getNextLeagueTargetXp,
  getNextRankTargetXp,
  getOffsetToEndCurrentWeek,
  getPrevLeagueTargetXp,
  getXpForLeagueTier,
  getXpForRankTier,
} from './devTools';
import { evaluateAchievements } from './achievements';
import { LANGUAGE_CHEAT_SHEETS } from '../data/cheatSheets';
import {
  claimDailyQuest,
  completeAllDailyQuestsForToday,
  createInitialDailyLog,
  getDailyQuests,
  getWeeklyActivitySeries,
  recordDailyLessonCompletion,
  resetDailyQuestsForToday,
  seedSampleWeekActivity,
} from './dailyQuests';
import { createBackupJson, parseBackupJson } from './backup';
import {
  LOCALE_MAP,
  SUPPORTED_LOCALES,
  TRANSLATIONS,
  formatLocalizedNumber,
  isLocaleId,
  suggestLocaleForCountry,
} from './i18n';
import { createDevSnapshot, restoreDevSnapshot } from './devSnapshot';
import { GAME_PROJECTS } from '../data/gameProjects';
import { buildGameHtmlDocument, checkGameProjectCode, type GameLabState } from './gameSandbox';
import {
  FRIEND_CODE_PATTERN,
  ROOM_ID_PATTERN,
  formatFriendCode,
  formatRelativeTimestamp,
  generateFriendCode,
  generateRoomId,
  getFriendPairId,
  normalizeSocialCode,
  sanitizeBio,
  sanitizeCountryCode,
} from './socialHelpers';

test('curriculum contains 9 dedicated courses with 90 lessons each (810 total)', () => {
  assert.equal(SECTIONS.length, 2);
  assert.equal(COURSES.length, 9);
  assert.equal(CURRICULUM_UNITS.length, 810);

  const expectedNums = Array.from({ length: 90 }, (_, i) => i + 1);
  for (const course of COURSES) {
    const lessons = getLessonsForCourse(course.id);
    assert.equal(
      lessons.length,
      90,
      `Course ${course.id} should have exactly 90 lessons, found ${lessons.length}`,
    );
    const numbers = lessons.map((l) => l.lessonNumber);
    assert.deepEqual(numbers, expectedNums);
  }

  assert.equal(CURRICULUM_UNITS.filter((u) => u.section === 1).length, 360);
  assert.equal(CURRICULUM_UNITS.filter((u) => u.section === 2).length, 450);
});

test('all 810 lesson starter codes fail validation and all 810 solution codes pass', () => {
  for (const unit of CURRICULUM_UNITS) {
    const starterRes = checkUnitCode(unit, unit.starterCode);
    assert.equal(
      starterRes.passed,
      false,
      `Starter unexpectedly passed for ${unit.id} (${unit.language}) | out: ${starterRes.output}`,
    );

    const solutionRes = checkUnitCode(unit, unit.solutionCode);
    assert.equal(
      solutionRes.passed,
      true,
      `Solution failed for ${unit.id} (${unit.language}): ${solutionRes.summaryMessage} | out: "${solutionRes.output}"`,
    );
  }
});

test('progress awards XP once per lesson and maintains daily streak', () => {
  const initial = createInitialProgress();
  const day1 = new Date('2026-12-10T10:00:00Z');
  const day2 = new Date('2026-12-11T10:00:00Z');
  const day5 = new Date('2026-12-14T10:00:00Z');

  const step1 = markUnitCompleted(initial, CURRICULUM_UNITS[0], day1);
  assert.equal(step1.newlyCompleted, true);
  assert.equal(step1.xpGained, 40);
  assert.equal(step1.state.streak, 1);

  const repeat = markUnitCompleted(step1.state, CURRICULUM_UNITS[0], day1);
  assert.equal(repeat.newlyCompleted, false);
  assert.equal(repeat.xpGained, 0);
  assert.equal(repeat.state.xp, 40);

  const step2 = markUnitCompleted(repeat.state, CURRICULUM_UNITS[1], day2);
  assert.equal(step2.state.xp, 85);
  assert.equal(step2.state.streak, 2);
  assert.equal(getEffectiveStreak(step2.state, day5), 0);

  const rec = getNextRecommendedUnit(CURRICULUM_UNITS, step2.state.completedIds);
  assert.equal(rec.id, 'py-3');
});

test('shortcut URL normalizer accepts http/https origins and rejects unsafe schemes', () => {
  assert.equal(
    normalizeShortcutUrl('https://kodlingo.example.com/ders?id=1'),
    'https://kodlingo.example.com/',
  );
  assert.throws(() => normalizeShortcutUrl('javascript:alert(1)'));
  assert.throws(() => normalizeShortcutUrl('   '));
});

test('mergeProgressStates combines local and cloud progress without double-counting XP', () => {
  const local = {
    xp: 40,
    streak: 1,
    bestStreak: 2,
    lastActiveDate: '2026-12-19',
    completedIds: ['py-1', 'py-2'],
    savedCode: { 'py-2': 'local draft' },
    lastCourseId: 'python' as const,
    lastLessonId: 'py-2',
  };
  const remote = {
    xp: 85,
    streak: 3,
    bestStreak: 5,
    lastActiveDate: '2026-12-20',
    completedIds: ['py-2', 'lua-1', 'invalid-id'],
    savedCode: { 'py-2': 'cloud draft', 'lua-1': 'print("merhaba")' },
    lastCourseId: 'lua' as const,
    lastLessonId: 'lua-2',
  };

  const merged = mergeProgressStates(local, remote, CURRICULUM_UNITS);
  assert.deepEqual(merged.completedIds.sort(), ['lua-1', 'py-1', 'py-2']);
  const expectedXp =
    CURRICULUM_UNITS.find((u) => u.id === 'py-1')!.xp +
    CURRICULUM_UNITS.find((u) => u.id === 'py-2')!.xp +
    CURRICULUM_UNITS.find((u) => u.id === 'lua-1')!.xp;
  assert.equal(merged.xp, expectedXp);
  assert.equal(merged.streak, 3);
  assert.equal(merged.bestStreak, 5);
  assert.equal(merged.lastCourseId, 'lua');
  assert.equal(merged.lastLessonId, 'lua-2');
  assert.equal(merged.savedCode['py-2'], 'cloud draft');
  assert.equal(merged.savedCode['lua-1'], 'print("merhaba")');

  const rec = getNextRecommendedUnit(CURRICULUM_UNITS, merged.completedIds, merged.lastLessonId);
  assert.equal(rec.id, 'lua-2');
});

test('getRankInfo maps XP across Valorant-inspired tiers from Demir 1 to Radyant', () => {
  assert.equal(RANK_TIERS.length, 9);

  const iron1 = getRankInfo(0);
  assert.equal(iron1.displayName, 'Demir 1');
  assert.equal(iron1.nextDisplayName, 'Demir 2');
  assert.equal(iron1.isMaxRank, false);

  const iron2 = getRankInfo(400);
  assert.equal(iron2.displayName, 'Demir 2');

  const iron3 = getRankInfo(1199);
  assert.equal(iron3.displayName, 'Demir 3');
  assert.equal(iron3.nextDisplayName, 'Bronz 1');
  assert.equal(iron3.xpRemaining, 1);

  const gold1 = getRankInfo(5600);
  assert.equal(gold1.displayName, 'Altın 1');

  const ascendant = getRankInfo(18400);
  assert.equal(ascendant.displayName, 'Yücelik 1');

  const immortal3 = getRankInfo(33000);
  assert.equal(immortal3.displayName, 'Immortal 3');
  assert.equal(immortal3.nextDisplayName, 'Radyant');

  const radiant = getRankInfo(34000);
  assert.equal(radiant.displayName, 'Radyant');
  assert.equal(radiant.isMaxRank, true);
  assert.equal(radiant.subTier, null);
  assert.equal(radiant.progressRatio, 1);
});

test('weekly leagues map XP across 10 tiers, compute ISO week IDs, countdown, sorting, and zones', () => {
  assert.equal(LEAGUE_TIERS.length, 10);

  assert.equal(getLeagueForXp(0).tier.id, 'bronze');
  assert.equal(getLeagueForXp(1000).tier.id, 'silver');
  assert.equal(getLeagueForXp(11500).tier.id, 'emerald');
  assert.equal(getLeagueForXp(34000).tier.id, 'diamond');
  assert.equal(getLeagueForXp(99999).tier.id, 'diamond');

  // Wednesday 2026-12-23 -> ISO week 2026-W52
  const wed = new Date('2026-12-23T12:00:00Z');
  assert.equal(getCurrentWeekId(wed), '2026-W52');
  const countdown = getWeekResetCountdown(wed);
  assert.equal(countdown.days, 4);
  assert.equal(countdown.hours, 12);
  assert.equal(countdown.minutes, 0);

  const entries: LeagueEntry[] = [
    { uid: 'u1', displayName: 'Zeynep', leagueId: 'silver', rankId: 'iron', weeklyXp: 150 },
    { uid: 'u2', displayName: 'Ahmet', leagueId: 'silver', rankId: 'bronze', weeklyXp: 300 },
    { uid: 'u3', displayName: 'Burak', leagueId: 'silver', rankId: 'silver', weeklyXp: 300 },
    { uid: 'u4', displayName: 'Can', leagueId: 'silver', rankId: 'iron', weeklyXp: 50 },
    { uid: 'u5', displayName: 'Deniz', leagueId: 'silver', rankId: 'iron', weeklyXp: 40 },
    { uid: 'u6', displayName: 'Ece', leagueId: 'silver', rankId: 'iron', weeklyXp: 10 },
  ];
  const sorted = sortLeagueEntries(entries);
  assert.deepEqual(
    sorted.map((e) => e.uid),
    ['u2', 'u3', 'u1', 'u4', 'u5', 'u6'],
  );

  // Silver league (index 1) with 6 players: top 2 promote, middle 3 stay, bottom 1 relegates
  assert.deepEqual(getZoneBoundaries(6, 1), { promotionEnd: 2, relegationStart: 6 });
  assert.equal(getZoneForPosition(1, 6, 1), 'promotion');
  assert.equal(getZoneForPosition(2, 6, 1), 'promotion');
  assert.equal(getZoneForPosition(3, 6, 1), 'safe');
  assert.equal(getZoneForPosition(5, 6, 1), 'safe');
  assert.equal(getZoneForPosition(6, 6, 1), 'relegation');

  // Bronze league (index 0) never relegates
  assert.deepEqual(getZoneBoundaries(6, 0), { promotionEnd: 2, relegationStart: null });
  assert.equal(getZoneForPosition(6, 6, 0), 'safe');

  // Diamond league (index 9) never promotes
  assert.deepEqual(getZoneBoundaries(6, 9), { promotionEnd: 0, relegationStart: 6 });
  assert.equal(getZoneForPosition(1, 6, 9), 'safe');

  // Single player is always safe
  assert.deepEqual(getZoneBoundaries(1, 1), { promotionEnd: 0, relegationStart: null });
  assert.equal(getZoneForPosition(1, 1, 1), 'safe');
});

test('country jerseys catalog covers 195+ unique nations with valid flag colors', () => {
  assert.ok(COUNTRY_JERSEYS.length >= 190, `Expected 190+ countries, got ${COUNTRY_JERSEYS.length}`);
  const codes = new Set<string>();
  for (const c of COUNTRY_JERSEYS) {
    assert.equal(codes.has(c.code), false, `Duplicate country code: ${c.code}`);
    codes.add(c.code);
    assert.equal(c.colors.length, 3);
    assert.ok(c.name.trim().length > 0);
    assert.ok(c.flag.trim().length > 0);
  }
  assert.equal(getCountryJersey('TR').name, 'Türkiye');
  assert.equal(getCountryJersey('BR').name, 'Brezilya');
  assert.equal(getCountryJersey('ZZ-UNKNOWN').code, 'TR');
});

test('Champions League selects top 5 from Elmas Ligi + top 5 unique from Immortal/Radyant', () => {
  const diamondEntries: LeagueEntry[] = [
    { uid: 'd1', displayName: 'D1', leagueId: 'diamond', rankId: 'immortal', weeklyXp: 900 },
    { uid: 'd2', displayName: 'D2', leagueId: 'diamond', rankId: 'diamond', weeklyXp: 800 },
    { uid: 'd3', displayName: 'D3', leagueId: 'diamond', rankId: 'diamond', weeklyXp: 700 },
    { uid: 'd4', displayName: 'D4', leagueId: 'diamond', rankId: 'diamond', weeklyXp: 600 },
    { uid: 'd5', displayName: 'D5', leagueId: 'diamond', rankId: 'diamond', weeklyXp: 500 },
    { uid: 'd6', displayName: 'D6', leagueId: 'diamond', rankId: 'diamond', weeklyXp: 400 },
  ];
  const highRankEntries: LeagueEntry[] = [
    { uid: 'd1', displayName: 'D1', leagueId: 'diamond', rankId: 'immortal', weeklyXp: 900 }, // dup
    { uid: 'r1', displayName: 'R1', leagueId: 'obsidian', rankId: 'radiant', weeklyXp: 950 },
    { uid: 'r2', displayName: 'R2', leagueId: 'obsidian', rankId: 'immortal', weeklyXp: 850 },
    { uid: 'r3', displayName: 'R3', leagueId: 'pearl', rankId: 'immortal', weeklyXp: 750 },
    { uid: 'r4', displayName: 'R4', leagueId: 'obsidian', rankId: 'radiant', weeklyXp: 650 },
    { uid: 'r5', displayName: 'R5', leagueId: 'emerald', rankId: 'immortal', weeklyXp: 550 },
    { uid: 'r6', displayName: 'R6', leagueId: 'emerald', rankId: 'immortal', weeklyXp: 100 },
  ];

  const roster = selectChampionsRoster(diamondEntries, highRankEntries);
  assert.equal(roster.diamondSlots.length, 5);
  assert.equal(roster.rankSlots.length, 5);
  assert.equal(roster.combined.length, 10);
  // d1 should not be duplicated across slots
  const uniqueUids = new Set(roster.combined.map((e) => e.uid));
  assert.equal(uniqueUids.size, 10);
  assert.equal(roster.combined[0].uid, 'r1');
  assert.equal(roster.rankSlots.some((e) => e.uid === 'd1'), false);
});

test('skin rewards stay locked until winning Champions League and claim idempotently', () => {
  const initial = createDefaultSkin();
  assert.equal(isHatUnlocked('champion_crown', initial), false);
  assert.equal(isHatUnlocked('champion_laurel', initial), false);
  assert.equal(isOutfitUnlocked('champion_robe', initial), false);
  assert.equal(isOutfitUnlocked('champion_jersey', initial), false);
  assert.equal(isThemeUnlocked('champion_gold', initial), false);
  assert.equal(isThemeUnlocked('champion_obsidian', initial), false);
  assert.equal(isHatUnlocked('headphones', initial), true);
  assert.equal(isOutfitUnlocked('jersey', initial), true);

  const claimed = claimChampionRewards(initial, '2026-W50');
  assert.equal(claimed.championUnlocked, true);
  assert.equal(claimed.championWins, 1);
  assert.equal(isHatUnlocked('champion_crown', claimed), true);
  assert.equal(isHatUnlocked('champion_laurel', claimed), true);
  assert.equal(isOutfitUnlocked('champion_robe', claimed), true);
  assert.equal(isOutfitUnlocked('champion_jersey', claimed), true);
  assert.equal(isThemeUnlocked('champion_gold', claimed), true);
  assert.equal(isThemeUnlocked('champion_obsidian', claimed), true);

  const duplicate = claimChampionRewards(claimed, '2026-W50');
  assert.equal(duplicate.championWins, 1);
});

test('KodŞehir selects missions from learned language, computes combo rewards, and builds valid city', () => {
  const base = createInitialProgress();
  const jsLesson = CURRICULUM_UNITS.find((u) => u.courseId === 'javascript')!;
  const afterJs = markUnitCompleted(base, jsLesson, new Date('2026-12-22T10:00:00Z')).state;

  const learned = getLearnedCourseIds(afterJs);
  assert.equal(learned[0], 'javascript');

  const mission = pickMissionUnit(afterJs, 'auto', []);
  assert.equal(mission.courseId, 'javascript');

  const forcedLua = pickMissionUnit(afterJs, 'lua', []);
  assert.equal(forcedLua.courseId, 'lua');

  assert.equal(computeMissionReward(200, 20, 0).multiplier, 1);
  assert.equal(computeMissionReward(200, 20, 2).multiplier, 1.5);
  assert.equal(computeMissionReward(200, 20, 10).multiplier, 3);

  const rewarded = awardCityBonusXp(afterJs, 35, new Date('2026-12-22T12:00:00Z'));
  assert.equal(rewarded.xp, afterJs.xp + 35);
  assert.equal(rewarded.weeklyXp, (afterJs.weeklyXp ?? 0) + 35);

  const layout = buildCityLayout();
  assert.ok(layout.buildings.length > 5);
  assert.ok(layout.missionSpots.length >= 5);
  assert.ok(layout.pickups.length >= 10);
  assert.equal(CAR_SPECS.length, 3);
  assert.equal(isPointBlocked(layout.carSpawn.x, layout.carSpawn.y, 14, layout.buildings), false);
});

test('developer tools compute rank/league jumps, day-shortening countdowns, and reward relocking', () => {
  assert.equal(getNextRankTargetXp(0), 400);
  assert.equal(getNextRankTargetXp(34000), 34000);
  assert.equal(getXpForRankTier('immortal'), 25000);
  assert.equal(getXpForRankTier('radiant'), 34000);

  assert.equal(getNextLeagueTargetXp(0), 1000);
  assert.equal(getNextLeagueTargetXp(34000), 34000);
  assert.equal(getPrevLeagueTargetXp(2500), 1000);
  assert.equal(getPrevLeagueTargetXp(0), 0);
  assert.equal(getXpForLeagueTier('diamond'), 34000);

  const wed = new Date('2026-12-23T12:00:00Z');
  const minus2Days = getWeekResetCountdown(getEffectiveNow(2 * DAY_MS, wed));
  assert.equal(minus2Days.days, 2);
  assert.equal(minus2Days.hours, 12);

  const endOffset = getOffsetToEndCurrentWeek(wed);
  const atEnd = getWeekResetCountdown(getEffectiveNow(endOffset, wed));
  assert.equal(atEnd.formatted, '0g 0s 0dk');

  const claimed = {
    ...claimChampionRewards(createDefaultSkin(), '2026-W52'),
    hatId: 'champion_laurel' as const,
    outfitId: 'champion_jersey' as const,
    themeId: 'champion_gold' as const,
  };
  const relocked = lockChampionRewards(claimed);
  assert.equal(relocked.championUnlocked, false);
  assert.equal(relocked.hatId, 'headphones');
  assert.equal(relocked.outfitId, 'jersey');
  assert.equal(relocked.themeId, 'default');
});

test('achievements evaluate 40+ real milestones including course mastery, notes, and claimable XP', () => {
  const now = new Date('2026-12-22T10:00:00Z');
  const fresh = createInitialProgress();
  const baseSkin = createDefaultSkin();
  const emptySummary = evaluateAchievements(fresh, baseSkin, CURRICULUM_UNITS, { now });
  assert.equal(emptySummary.unlockedCount, 0);
  assert.ok(emptySummary.totalCount >= 40, `Expected 40+ achievements, got ${emptySummary.totalCount}`);

  const afterFirst = markUnitCompleted(fresh, CURRICULUM_UNITS[0], now).state;
  const firstSummary = evaluateAchievements(afterFirst, baseSkin, CURRICULUM_UNITS, {
    notesCount: 1,
    claimedIds: ['first_lesson'],
    now,
  });
  const firstAch = firstSummary.items.find((i) => i.id === 'first_lesson');
  assert.equal(firstAch?.unlocked, true);
  assert.equal(firstAch?.claimed, true);
  assert.equal(firstSummary.items.find((i) => i.id === 'first_note')?.unlocked, true);
  assert.equal(firstSummary.items.find((i) => i.id === 'streak_3')?.unlocked, false);

  const radiantSkin = claimChampionRewards(baseSkin, '2026-W52');
  const seededLog = completeAllDailyQuestsForToday(
    seedSampleWeekActivity(createInitialDailyLog(), now),
    now,
  );
  // Claim 3 quests and complete 5 lessons on today for special achievements
  let fullLog = seededLog;
  const todayKey = '2026-12-22';
  fullLog = {
    days: {
      ...fullLog.days,
      [todayKey]: {
        ...fullLog.days[todayKey],
        lessons: 6,
        xp: 300,
        claimedQuestIds: ['q_lesson_1', 'q_xp_150', 'q_lesson_3'],
      },
    },
  };

  const maxed = {
    ...afterFirst,
    xp: 35000,
    weeklyXp: 2500,
    streak: 105,
    bestStreak: 105,
    completedIds: CURRICULUM_UNITS.map((u) => u.id),
  };
  const maxSummary = evaluateAchievements(maxed, radiantSkin, CURRICULUM_UNITS, {
    notesCount: 6,
    dailyLog: fullLog,
    now,
  });
  assert.equal(maxSummary.unlockedCount, maxSummary.totalCount);
  assert.equal(maxSummary.unclaimedCount, maxSummary.totalCount);
});

test('syntax cheat sheets cover all 9 curriculum languages with copyable examples', () => {
  for (const course of COURSES) {
    const snippets = LANGUAGE_CHEAT_SHEETS[course.language];
    assert.ok(Array.isArray(snippets) && snippets.length >= 4, `Missing cheat sheet for ${course.language}`);
    for (const s of snippets) {
      assert.ok(s.title.trim().length > 0);
      assert.ok(s.code.trim().length > 0);
      assert.ok(s.note.trim().length > 0);
    }
  }
});

test('daily quests track lesson progress, claim XP once, and build 7-day activity series', () => {
  const now = new Date('2026-12-22T14:00:00Z');
  let log = createInitialDailyLog();
  log = recordDailyLessonCompletion(log, 'python', 50, now);
  log = recordDailyLessonCompletion(log, 'javascript', 60, now);
  log = recordDailyLessonCompletion(log, 'lua', 50, now);

  const quests = getDailyQuests(log, now);
  assert.equal(quests.length, 3);
  assert.equal(quests.every((q) => q.completed), true);

  const claimedOnce = claimDailyQuest(log, 'q_lesson_1', now);
  assert.equal(claimedOnce.claimed, true);
  assert.equal(claimedOnce.rewardXp, 30);

  const claimedAgain = claimDailyQuest(claimedOnce.state, 'q_lesson_1', now);
  assert.equal(claimedAgain.claimed, false);
  assert.equal(claimedAgain.rewardXp, 0);

  const series = getWeeklyActivitySeries(claimedOnce.state, now);
  assert.equal(series.length, 7);
  assert.equal(series[6].lessons, 3);
  assert.equal(series[6].xp, 160);
  assert.equal(series[6].isToday, true);

  const seeded = seedSampleWeekActivity(resetDailyQuestsForToday(claimedOnce.state, now), now);
  assert.equal(getWeeklyActivitySeries(seeded, now).every((p) => p.xp > 0), true);

  const forcedDone = completeAllDailyQuestsForToday(createInitialDailyLog(), now);
  assert.equal(getDailyQuests(forcedDone, now).every((q) => q.completed), true);
});

test('backup export/import round-trips valid data and rejects malformed or unsafe payloads', () => {
  const now = new Date('2026-12-22T14:00:00Z');
  const progress = {
    ...markUnitCompleted(createInitialProgress(), CURRICULUM_UNITS[0], now).state,
    savedCode: { 'py-1': 'print("yedek")', 'fake-id': 'ignored' },
  };
  const skin = createDefaultSkin();
  const notes = { 'py-1': 'Önemli not', 'nonexistent-unit': 'silinmeli' };
  const daily = recordDailyLessonCompletion(createInitialDailyLog(), 'python', 40, now);

  const json = createBackupJson(progress, skin, notes, daily);
  const restored = parseBackupJson(json, CURRICULUM_UNITS);
  assert.deepEqual(restored.progress.completedIds, ['py-1']);
  assert.equal(restored.progress.savedCode['py-1'], 'print("yedek")');
  assert.equal(restored.progress.savedCode['fake-id'], undefined);
  assert.equal(restored.notes['py-1'], 'Önemli not');
  assert.equal(restored.notes['nonexistent-unit'], undefined);
  assert.ok(restored.daily !== null);

  // Locked champion items must be sanitized if championUnlocked is false
  const tamperedSkinJson = JSON.stringify({
    format: 'kodlingo-backup-v1',
    exportedAt: now.toISOString(),
    progress: createInitialProgress(),
    skin: {
      ...createDefaultSkin(),
      hatId: 'champion_crown',
      outfitId: 'champion_robe',
      themeId: 'champion_gold',
      championUnlocked: false,
    },
  });
  const sanitized = parseBackupJson(tamperedSkinJson, CURRICULUM_UNITS);
  assert.equal(sanitized.skin.hatId, 'headphones');
  assert.equal(sanitized.skin.outfitId, 'jersey');
  assert.equal(sanitized.skin.themeId, 'default');

  // Reject wrong format / invalid JSON
  assert.throws(() => parseBackupJson('not json', CURRICULUM_UNITS));
  assert.throws(() => parseBackupJson(JSON.stringify({ format: 'other' }), CURRICULUM_UNITS));
});

test('i18n supports 12 complete locales with RTL Arabic, country suggestions, and number formatting', () => {
  assert.equal(SUPPORTED_LOCALES.length, 12);
  assert.equal(LOCALE_MAP.ar.dir, 'rtl');
  assert.equal(LOCALE_MAP.tr.dir, 'ltr');
  assert.equal(isLocaleId('ja'), true);
  assert.equal(isLocaleId('xx'), false);

  const baseSections = Object.keys(TRANSLATIONS.tr) as Array<keyof typeof TRANSLATIONS.tr>;
  for (const meta of SUPPORTED_LOCALES) {
    const dict = TRANSLATIONS[meta.id];
    assert.ok(dict, `Missing dictionary for ${meta.id}`);
    for (const section of baseSections) {
      const baseKeys = Object.keys(TRANSLATIONS.tr[section]);
      for (const key of baseKeys) {
        const value = (dict[section] as Record<string, string>)[key];
        assert.equal(
          typeof value === 'string' && value.trim().length > 0,
          true,
          `Missing translation for ${meta.id}.${section}.${key}`,
        );
      }
    }
    assert.ok(formatLocalizedNumber(12345, meta.id).length > 0);
  }

  assert.equal(suggestLocaleForCountry('TR'), 'tr');
  assert.equal(suggestLocaleForCountry('JP'), 'ja');
  assert.equal(suggestLocaleForCountry('SA'), 'ar');
  assert.equal(suggestLocaleForCountry('US'), 'en');
  assert.equal(suggestLocaleForCountry('BR'), 'pt');
  assert.equal(suggestLocaleForCountry('ZZ'), null);
});

test('devSnapshot deep-clones and restores exact pre-developer state without mutation leaks', () => {
  const originalProgress = markUnitCompleted(createInitialProgress(), CURRICULUM_UNITS[0]).state;
  const originalSkin = createDefaultSkin();
  const originalDaily = createInitialDailyLog();
  const originalGameLab: GameLabState = { completedProjectIds: ['movement-physics'], savedCode: { 'movement-physics': '// ok' } };
  const originalNotes = { 'py-1': 'Gerçek not' };
  const originalClaimed = ['first_lesson'];

  const snapshot = createDevSnapshot({
    progress: originalProgress,
    skin: originalSkin,
    dailyLog: originalDaily,
    gameLab: originalGameLab,
    lessonNotes: originalNotes,
    claimedAchievementIds: originalClaimed,
    activeCourseId: 'python',
    activeLessonId: 'py-1',
  });

  // Simulate aggressive developer-mode mutations
  originalProgress.xp = 99999;
  originalProgress.completedIds.push('lua-1', 'cpp-90');
  originalProgress.savedCode['py-1'] = 'fake dev code';
  originalSkin.championUnlocked = true;
  originalSkin.championWins = 99;
  originalGameLab.completedProjectIds.push('space-shooter-capstone');
  originalGameLab.savedCode['movement-physics'] = 'dev overwrite';
  originalNotes['py-1'] = 'Overwritten by dev';
  originalClaimed.push('all_courses');

  const restored = restoreDevSnapshot(snapshot);
  assert.equal(restored.progress.xp, 40);
  assert.deepEqual(restored.progress.completedIds, ['py-1']);
  assert.equal(restored.progress.savedCode['py-1'], undefined);
  assert.equal(restored.skin.championUnlocked, false);
  assert.equal(restored.skin.championWins, 0);
  assert.deepEqual(restored.gameLab.completedProjectIds, ['movement-physics']);
  assert.equal(restored.gameLab.savedCode['movement-physics'], '// ok');
  assert.equal(restored.lessonNotes['py-1'], 'Gerçek not');
  assert.deepEqual(restored.claimedAchievementIds, ['first_lesson']);
  assert.equal(restored.activeCourseId, 'python');
  assert.equal(restored.activeLessonId, 'py-1');
});

test('game lab projects have valid checkpoints, engine equivalents, and safe HTML export escaping', () => {
  assert.equal(GAME_PROJECTS.length, 5);
  for (const project of GAME_PROJECTS) {
    assert.ok(project.concepts.length >= 2, `Expected concepts in ${project.id}`);
    assert.equal(project.engineEquivalents.length, 3, `Expected 3 engine equivalents in ${project.id}`);
    for (const eq of project.engineEquivalents) {
      assert.ok(eq.code.trim().length > 0, `Empty code for ${eq.engine} in ${project.id}`);
    }

    const starterRes = checkGameProjectCode(project, project.starterCode);
    assert.equal(
      starterRes.passedAll,
      false,
      `Starter unexpectedly passed all checkpoints for ${project.id}`,
    );

    const solutionRes = checkGameProjectCode(project, project.solutionCode);
    assert.equal(
      solutionRes.passedAll,
      true,
      `Solution failed checkpoint(s) for ${project.id}: ${solutionRes.items
        .filter((r) => !r.passed)
        .map((r) => r.label)
        .join(', ')}`,
    );
  }

  const unsafeHtml = buildGameHtmlDocument('console.log("</script><img src=x>");', {
    width: 640,
    height: 360,
    title: '<script>alert(1)</script>',
  });
  assert.equal(unsafeHtml.includes('<title><script>alert(1)</script></title>'), false);
  assert.equal(unsafeHtml.includes('&lt;script&gt;alert(1)&lt;/script&gt;'), true);
  assert.equal(unsafeHtml.includes('"</script><img'), false);
  assert.equal(unsafeHtml.includes('<\\/script>'), true);
});

test('social helpers produce deterministic friend codes, canonical pair IDs, and valid room codes', () => {
  const c1 = generateFriendCode('user_alpha_123');
  const c2 = generateFriendCode('user_alpha_123');
  const c3 = generateFriendCode('user_beta_456');
  assert.equal(c1, c2);
  assert.notEqual(c1, c3);
  assert.equal(FRIEND_CODE_PATTERN.test(c1), true);
  assert.equal(formatFriendCode(c1), `${c1.slice(0, 4)}-${c1.slice(4)}`);
  assert.equal(normalizeSocialCode(` ${c1.slice(0, 4)}-${c1.slice(4).toLowerCase()} `), c1);

  assert.equal(getFriendPairId('uidB', 'uidA'), 'uidA__uidB');
  assert.equal(getFriendPairId('uidA', 'uidB'), 'uidA__uidB');

  const roomId = generateRoomId(6);
  assert.equal(roomId.length, 6);
  assert.equal(ROOM_ID_PATTERN.test(roomId), true);

  assert.equal(sanitizeCountryCode('tr'), 'TR');
  assert.equal(sanitizeCountryCode('123'), 'TR');
  assert.equal(sanitizeBio('a'.repeat(300)).length, 160);

  const now = 1_700_000_000_000;
  assert.equal(formatRelativeTimestamp(now - 3_000, now), 'şimdi');
  assert.equal(formatRelativeTimestamp(now - 45_000, now), '45 sn önce');
  assert.equal(formatRelativeTimestamp(now - 180_000, now), '3 dk önce');
});

