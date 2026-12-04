import { useEffect, useState } from 'react';
import {
  DEFAULT_CALISTHENICS_PROGRESS,
  DEFAULT_REMINDERS,
  EXERCISE_DATABASE,
} from '../data/exercises';
import {
  buildOfflineCoachResponse,
  evaluateCalisthenicsPerformance,
  generateSmartWeeklyPlan,
  stagesForTrack,
} from '../engine/progressionEngine';
import {
  BodyMeasurement,
  CalisthenicsProgress,
  CardioRecord,
  CoachMessage,
  ExerciseSetLog,
  FitnessMilestone,
  PersonalFitnessGoal,
  PlankRecord,
  ProgressionEvaluation,
  ProgressionRecordEntry,
  ProgressionTrackKey,
  ProgressPhotoMeta,
  ReminderPreference,
  UserProfile,
  WeightHistoryEntry,
  WorkoutPlanDay,
  WorkoutSession,
} from '../types/fitness';

const STORAGE_KEY = 'fitplanner_ai_state_v1';

interface PersistedState {
  schemaVersion: number;
  onboardingComplete: boolean;
  darkMode: boolean;
  onlineCoachEnabled: boolean;
  profile: UserProfile;
  weeklyPlan: WorkoutPlanDay[];
  sessions: WorkoutSession[];
  setLogs: ExerciseSetLog[];
  measurements: BodyMeasurement[];
  weightHistory: WeightHistoryEntry[];
  progressions: CalisthenicsProgress[];
  chinUpRecords: ProgressionRecordEntry[];
  pushUpRecords: ProgressionRecordEntry[];
  plankRecords: PlankRecord[];
  cardioRecords: CardioRecord[];
  milestones: FitnessMilestone[];
  progressPhotos: ProgressPhotoMeta[];
  personalGoals: PersonalFitnessGoal[];
  reminders: ReminderPreference[];
  coachMessages: CoachMessage[];
  lastBackupAt: number | null;
}

const DEFAULT_PROFILE: UserProfile = {
  name: 'Alex',
  age: 28,
  gender: '',
  heightCm: 175,
  weightKg: 74,
  experienceLevel: 'BEGINNER',
  primaryGoal: 'CALISTHENICS',
  availableEquipment: ['NONE', 'MAT', 'PULL_UP_BAR'],
  workoutDays: [1, 3, 5, 6],
  dailyMinutes: 30,
  updatedAt: Date.now(),
};

const DEFAULT_MILESTONES: FitnessMilestone[] = [
  { id: 'm_first_workout', title: 'First Workout Complete', description: 'Logged your first completed workout locally.', category: 'CONSISTENCY', achieved: false },
  { id: 'm_five_workouts', title: '5 Sessions Strong', description: 'Completed 5 structured workout sessions.', category: 'CONSISTENCY', achieved: false },
  { id: 'm_measurement_habit', title: 'Progress Tracking Habit', description: 'Logged 2 or more body measurements.', category: 'TRACKING', achieved: false },
  { id: 'm_plank_60', title: '60-Second Core Hold', description: 'Logged a clean 60+ second forearm plank.', category: 'CALISTHENICS', achieved: false },
];

function evaluateMilestones(
  current: FitnessMilestone[],
  sessions: WorkoutSession[],
  measurements: BodyMeasurement[],
  plankRecords: PlankRecord[]
): FitnessMilestone[] {
  const now = Date.now();
  const bestPlank = plankRecords.reduce((max, p) => Math.max(max, p.holdSeconds), 0);
  return current.map((m) => {
    if (m.achieved) return m;
    if (m.id === 'm_first_workout' && sessions.length >= 1) return { ...m, achieved: true, achievedAt: now };
    if (m.id === 'm_five_workouts' && sessions.length >= 5) return { ...m, achieved: true, achievedAt: now };
    if (m.id === 'm_measurement_habit' && measurements.length >= 2) return { ...m, achieved: true, achievedAt: now };
    if (m.id === 'm_plank_60' && bestPlank >= 60) return { ...m, achieved: true, achievedAt: now };
    return m;
  });
}

function createInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      if (parsed.profile && Array.isArray(parsed.weeklyPlan)) {
        // Non-destructive v1 -> v2 schema migration preserving all existing user records
        const measurements = parsed.measurements ?? [];
        const weightHistory: WeightHistoryEntry[] =
          parsed.weightHistory ??
          measurements.map((m) => ({
            id: `wh-${m.id}`,
            weightKg: m.weightKg,
            recordedAt: m.recordedAt,
            note: 'Migrated measurement entry',
          }));
        const sessions = parsed.sessions ?? [];
        const plankRecords = parsed.plankRecords ?? [];

        return {
          schemaVersion: 2,
          onboardingComplete: Boolean(parsed.onboardingComplete),
          darkMode: Boolean(parsed.darkMode),
          onlineCoachEnabled: Boolean(parsed.onlineCoachEnabled),
          profile: parsed.profile,
          weeklyPlan: parsed.weeklyPlan,
          sessions,
          setLogs: parsed.setLogs ?? [],
          measurements,
          weightHistory,
          progressions: parsed.progressions ?? DEFAULT_CALISTHENICS_PROGRESS,
          chinUpRecords: parsed.chinUpRecords ?? [],
          pushUpRecords: parsed.pushUpRecords ?? [],
          plankRecords,
          cardioRecords: parsed.cardioRecords ?? [],
          milestones: evaluateMilestones(parsed.milestones ?? DEFAULT_MILESTONES, sessions, measurements, plankRecords),
          progressPhotos: parsed.progressPhotos ?? [],
          personalGoals: parsed.personalGoals ?? [
            {
              id: 'goal-primary',
              goalType: parsed.profile.primaryGoal,
              title: `Primary Goal: ${parsed.profile.primaryGoal.replace('_', ' ')}`,
              targetValue: parsed.profile.dailyMinutes,
              currentValue: 0,
              unit: 'min/day',
              isActive: true,
              createdAt: parsed.profile.updatedAt || Date.now(),
            },
          ],
          reminders: parsed.reminders ?? DEFAULT_REMINDERS,
          coachMessages: parsed.coachMessages ?? [
            {
              id: 'coach-welcome',
              role: 'assistant',
              text: 'Welcome to FitPlanner AI Coach. All your fitness data stays stored locally on your device. Ask me for workout adjustments, progressive overload tips, or form cues.',
              timestamp: Date.now(),
              source: 'offline',
            },
          ],
          lastBackupAt: parsed.lastBackupAt ?? null,
        };
      }
    }
  } catch {
    // Ignore malformed local cache
  }

  return {
    schemaVersion: 2,
    onboardingComplete: false,
    darkMode: false,
    onlineCoachEnabled: false,
    profile: DEFAULT_PROFILE,
    weeklyPlan: generateSmartWeeklyPlan(DEFAULT_PROFILE, EXERCISE_DATABASE),
    sessions: [],
    setLogs: [],
    measurements: [
      {
        id: 'meas-initial',
        recordedAt: Date.now(),
        weightKg: DEFAULT_PROFILE.weightKg,
        heightCm: DEFAULT_PROFILE.heightCm,
      },
    ],
    weightHistory: [
      {
        id: 'wh-initial',
        weightKg: DEFAULT_PROFILE.weightKg,
        recordedAt: Date.now(),
        note: 'Initial baseline',
      },
    ],
    progressions: DEFAULT_CALISTHENICS_PROGRESS,
    chinUpRecords: [],
    pushUpRecords: [],
    plankRecords: [],
    cardioRecords: [],
    milestones: DEFAULT_MILESTONES,
    progressPhotos: [],
    personalGoals: [
      {
        id: 'goal-primary',
        goalType: DEFAULT_PROFILE.primaryGoal,
        title: 'Consistent Calisthenics Training',
        targetValue: DEFAULT_PROFILE.dailyMinutes,
        currentValue: 0,
        unit: 'min/day',
        isActive: true,
        createdAt: Date.now(),
      },
    ],
    reminders: DEFAULT_REMINDERS,
    coachMessages: [
      {
        id: 'coach-welcome',
        role: 'assistant',
        text: 'Welcome to FitPlanner AI Coach. All your fitness data stays stored locally on your device. Ask me for workout adjustments, progressive overload tips, or form cues.',
        timestamp: Date.now(),
        source: 'offline',
      },
    ],
    lastBackupAt: null,
  };
}

export function playFeedbackToneAndVibrate() {
  try {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate([120, 60, 120]);
    }
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioCtx) {
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(660, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.14);
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.24);
    }
  } catch {
    // Ignore audio context autoplay restrictions
  }
}

export function useFitPlannerStore() {
  const [state, setState] = useState<PersistedState>(createInitialState);
  const [coachBusy, setCoachBusy] = useState(false);
  const [lastEval, setLastEval] = useState<ProgressionEvaluation | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  useEffect(() => {
    const root = document.documentElement;
    if (state.darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.darkMode]);

  const toggleDarkMode = (enabled: boolean) => {
    setState((prev) => ({ ...prev, darkMode: enabled }));
  };

  const toggleOnlineCoach = (enabled: boolean) => {
    setState((prev) => ({ ...prev, onlineCoachEnabled: enabled }));
  };

  const completeOnboarding = (profile: UserProfile) => {
    const plan = generateSmartWeeklyPlan(profile, EXERCISE_DATABASE);
    setState((prev) => ({
      ...prev,
      onboardingComplete: true,
      profile,
      weeklyPlan: plan,
      measurements:
        prev.measurements.length === 0
          ? [{ id: `meas-${Date.now()}`, recordedAt: Date.now(), weightKg: profile.weightKg, heightCm: profile.heightCm }]
          : prev.measurements,
      weightHistory:
        prev.weightHistory.length === 0
          ? [{ id: `wh-${Date.now()}`, weightKg: profile.weightKg, recordedAt: Date.now(), note: 'Initial baseline' }]
          : prev.weightHistory,
    }));
  };

  const updateProfile = (profile: UserProfile, regeneratePlan = false) => {
    setState((prev) => ({
      ...prev,
      profile,
      weeklyPlan: regeneratePlan ? generateSmartWeeklyPlan(profile, EXERCISE_DATABASE) : prev.weeklyPlan,
    }));
  };

  const regenerateSmartPlan = () => {
    setState((prev) => ({
      ...prev,
      weeklyPlan: generateSmartWeeklyPlan(prev.profile, EXERCISE_DATABASE),
    }));
  };

  const upsertPlanDay = (day: WorkoutPlanDay) => {
    setState((prev) => {
      const exists = prev.weeklyPlan.some((d) => d.id === day.id);
      const updated = exists
        ? prev.weeklyPlan.map((d) => (d.id === day.id ? day : d))
        : [...prev.weeklyPlan, day];
      return {
        ...prev,
        weeklyPlan: updated.sort((a, b) => a.dayOfWeek - b.dayOfWeek),
      };
    });
  };

  const deletePlanDay = (dayId: string) => {
    setState((prev) => ({
      ...prev,
      weeklyPlan: prev.weeklyPlan.filter((d) => d.id !== dayId),
    }));
  };

  const recordSetLog = (setLog: ExerciseSetLog) => {
    setState((prev) => ({
      ...prev,
      setLogs: [setLog, ...prev.setLogs],
    }));
  };

  const recordSession = (session: WorkoutSession, cardioEntries: CardioRecord[] = []) => {
    setState((prev) => {
      const nextSessions = [session, ...prev.sessions];
      const nextCardio = [...cardioEntries, ...prev.cardioRecords];
      return {
        ...prev,
        sessions: nextSessions,
        cardioRecords: nextCardio,
        milestones: evaluateMilestones(prev.milestones, nextSessions, prev.measurements, prev.plankRecords),
      };
    });
  };

  const logCardioRecord = (record: Omit<CardioRecord, 'id' | 'recordedAt'>) => {
    const newRec: CardioRecord = {
      ...record,
      id: `cardio-${Date.now()}`,
      recordedAt: Date.now(),
    };
    setState((prev) => ({
      ...prev,
      cardioRecords: [newRec, ...prev.cardioRecords],
    }));
  };

  const addPersonalGoal = (goal: Omit<PersonalFitnessGoal, 'id' | 'createdAt'>) => {
    const newGoal: PersonalFitnessGoal = {
      ...goal,
      id: `goal-${Date.now()}`,
      createdAt: Date.now(),
    };
    setState((prev) => ({
      ...prev,
      personalGoals: [newGoal, ...prev.personalGoals],
    }));
  };

  const addBodyMeasurement = (entry: Omit<BodyMeasurement, 'id' | 'recordedAt'>) => {
    const now = Date.now();
    const newEntry: BodyMeasurement = {
      ...entry,
      id: `meas-${now}`,
      recordedAt: now,
    };
    const newWeight: WeightHistoryEntry = {
      id: `wh-${now}`,
      weightKg: entry.weightKg,
      recordedAt: now,
      note: 'Measurement check-in',
    };

    setState((prev) => {
      const nextMeasurements = [newEntry, ...prev.measurements];
      const nextPhotos = entry.photoDataUrl
        ? [
            {
              id: `photo-${now}`,
              internalPath: `app_files/progress_photos/progress_${now}.jpg`,
              fileName: `progress_${now}.jpg`,
              capturedAt: now,
              weightKgAtCapture: entry.weightKg,
              previewDataUrl: entry.photoDataUrl,
            },
            ...prev.progressPhotos,
          ]
        : prev.progressPhotos;

      return {
        ...prev,
        measurements: nextMeasurements,
        weightHistory: [newWeight, ...prev.weightHistory],
        progressPhotos: nextPhotos,
        milestones: evaluateMilestones(prev.milestones, prev.sessions, nextMeasurements, prev.plankRecords),
        profile: {
          ...prev.profile,
          weightKg: entry.weightKg,
          heightCm: entry.heightCm,
          updatedAt: now,
        },
      };
    });
  };

  const evaluateProgression = (
    trackKey: ProgressionTrackKey,
    achievedValue: number,
    cleanForm: boolean,
    painReported: boolean
  ) => {
    const current =
      state.progressions.find((p) => p.trackKey === trackKey) ??
      DEFAULT_CALISTHENICS_PROGRESS.find((p) => p.trackKey === trackKey)!;

    const evaluation = evaluateCalisthenicsPerformance(current, achievedValue, cleanForm, painReported);
    setLastEval(evaluation);
    const stages = stagesForTrack(trackKey);
    const stage = stages[Math.min(evaluation.updated.currentStageIndex, stages.length - 1)];
    const now = Date.now();

    setState((prev) => {
      const nextChin =
        trackKey === 'CHIN_UP'
          ? [{ id: `chin-${now}`, stageIndex: stage.index, stageName: stage.name, achievedValue, cleanForm, painReported, recordedAt: now }, ...prev.chinUpRecords]
          : prev.chinUpRecords;
      const nextPush =
        trackKey === 'PUSH_UP'
          ? [{ id: `push-${now}`, stageIndex: stage.index, stageName: stage.name, achievedValue, cleanForm, painReported, recordedAt: now }, ...prev.pushUpRecords]
          : prev.pushUpRecords;
      const nextPlank =
        trackKey === 'PLANK'
          ? [{ id: `plank-${now}`, stageIndex: stage.index, stageName: stage.name, holdSeconds: achievedValue, cleanForm, recordedAt: now }, ...prev.plankRecords]
          : prev.plankRecords;

      return {
        ...prev,
        progressions: prev.progressions.map((p) => (p.trackKey === trackKey ? evaluation.updated : p)),
        chinUpRecords: nextChin,
        pushUpRecords: nextPush,
        plankRecords: nextPlank,
        milestones: evaluateMilestones(prev.milestones, prev.sessions, prev.measurements, nextPlank),
      };
    });
    return evaluation;
  };

  const updateReminder = (key: string, patch: Partial<ReminderPreference>) => {
    setState((prev) => ({
      ...prev,
      reminders: prev.reminders.map((r) => (r.key === key ? { ...r, ...patch } : r)),
    }));
  };

  const askCoach = async (prompt: string) => {
    const trimmed = prompt.trim();
    if (!trimmed) return;

    const userMsg: CoachMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: Date.now(),
    };

    setState((prev) => ({
      ...prev,
      coachMessages: [...prev.coachMessages, userMsg],
    }));
    setCoachBusy(true);

    if (state.onlineCoachEnabled) {
      try {
        // Only send anonymized fitness context when online coaching is explicitly enabled
        const res = await fetch('/api/coach', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: trimmed,
            context: {
              goal: state.profile.primaryGoal,
              experience: state.profile.experienceLevel,
              dailyMinutes: state.profile.dailyMinutes,
              recentSessionsCount: state.sessions.length,
              progressions: state.progressions,
            },
          }),
        });

        if (res.ok) {
          const data = (await res.json()) as { reply?: string };
          if (data.reply) {
            setState((prev) => ({
              ...prev,
              coachMessages: [
                ...prev.coachMessages,
                {
                  id: `a-${Date.now()}`,
                  role: 'assistant',
                  text: data.reply!,
                  timestamp: Date.now(),
                  source: 'gemini',
                },
              ],
            }));
            setCoachBusy(false);
            return;
          }
        }
      } catch {
        // Offline or unavailable: fall back smoothly to local coach
      }
    }

    const offlineReply = buildOfflineCoachResponse(
      trimmed,
      state.profile,
      state.sessions,
      state.progressions,
      state.weeklyPlan
    );

    setState((prev) => ({
      ...prev,
      coachMessages: [
        ...prev.coachMessages,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: offlineReply,
          timestamp: Date.now(),
          source: 'offline',
        },
      ],
    }));
    setCoachBusy(false);
  };

  const generateAiWeeklyPlan = async (): Promise<{ ok: boolean; note: string }> => {
    setCoachBusy(true);
    if (state.onlineCoachEnabled) {
      try {
        const res = await fetch('/api/coach/plan', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            profile: {
              primaryGoal: state.profile.primaryGoal,
              experienceLevel: state.profile.experienceLevel,
              workoutDays: state.profile.workoutDays,
              dailyMinutes: state.profile.dailyMinutes,
              availableEquipment: state.profile.availableEquipment,
            },
            availableExerciseIds: EXERCISE_DATABASE.map((e) => e.id),
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as { days?: Array<Partial<WorkoutPlanDay> & { dayOfWeek: number }> };
          if (Array.isArray(data.days) && data.days.length > 0) {
            const validIds = new Set(EXERCISE_DATABASE.map((e) => e.id));
            const normalized: WorkoutPlanDay[] = data.days.slice(0, 7).map((d, idx) => ({
              id: `plan-day-${d.dayOfWeek ?? idx + 1}`,
              dayOfWeek: d.dayOfWeek ?? idx + 1,
              title: d.title || 'AI Coach Session',
              category: (d.category as WorkoutPlanDay['category']) || 'CALISTHENICS',
              muscleGroups: Array.isArray(d.muscleGroups) && d.muscleGroups.length ? d.muscleGroups : ['FULL_BODY'],
              difficulty: (d.difficulty as WorkoutPlanDay['difficulty']) || state.profile.experienceLevel,
              durationMinutes: d.durationMinutes || state.profile.dailyMinutes,
              isRecoveryDay: Boolean(d.isRecoveryDay),
              exerciseIds: (d.exerciseIds || []).filter((id) => validIds.has(id)),
            }));
            setState((prev) => ({ ...prev, weeklyPlan: normalized.sort((a, b) => a.dayOfWeek - b.dayOfWeek) }));
            setCoachBusy(false);
            return { ok: true, note: 'AI Coach generated a fresh balanced weekly schedule.' };
          }
        }
      } catch {
        // Fallback below
      }
    }
    regenerateSmartPlan();
    setCoachBusy(false);
    return { ok: true, note: 'Generated balanced weekly plan locally using the offline workout engine.' };
  };

  const exportBackupJson = (): string => {
    const now = Date.now();
    setState((prev) => ({ ...prev, lastBackupAt: now }));
    return JSON.stringify(
      {
        app: 'FitPlanner AI',
        schemaVersion: 2,
        exportType: 'full_personal_backup',
        exportedAt: now,
        profile: state.profile,
        weeklyPlan: state.weeklyPlan,
        sessions: state.sessions,
        setLogs: state.setLogs,
        measurements: state.measurements,
        weightHistory: state.weightHistory,
        progressions: state.progressions,
        chinUpRecords: state.chinUpRecords,
        pushUpRecords: state.pushUpRecords,
        plankRecords: state.plankRecords,
        cardioRecords: state.cardioRecords,
        milestones: state.milestones,
        progressPhotos: state.progressPhotos,
        personalGoals: state.personalGoals,
        reminders: state.reminders,
      },
      null,
      2
    );
  };

  const exportWorkoutHistoryJson = (): string => {
    const now = Date.now();
    setState((prev) => ({ ...prev, lastBackupAt: now }));
    return JSON.stringify(
      {
        app: 'FitPlanner AI',
        schemaVersion: 2,
        exportType: 'workout_history',
        exportedAt: now,
        sessions: state.sessions,
        setLogs: state.setLogs,
        cardioRecords: state.cardioRecords,
        plankRecords: state.plankRecords,
      },
      null,
      2
    );
  };

  const restoreBackupJson = (rawJson: string): boolean => {
    try {
      const parsed = JSON.parse(rawJson) as Partial<PersistedState>;
      if (!parsed.profile && !Array.isArray(parsed.sessions)) return false;
      setState((prev) => ({
        ...prev,
        schemaVersion: 2,
        onboardingComplete: true,
        profile: parsed.profile ?? prev.profile,
        weeklyPlan: Array.isArray(parsed.weeklyPlan) ? parsed.weeklyPlan : prev.weeklyPlan,
        sessions: Array.isArray(parsed.sessions) ? parsed.sessions : prev.sessions,
        setLogs: Array.isArray(parsed.setLogs) ? parsed.setLogs : prev.setLogs,
        measurements: Array.isArray(parsed.measurements) ? parsed.measurements : prev.measurements,
        weightHistory: Array.isArray(parsed.weightHistory) ? parsed.weightHistory : prev.weightHistory,
        progressions: Array.isArray(parsed.progressions) ? parsed.progressions : prev.progressions,
        chinUpRecords: Array.isArray(parsed.chinUpRecords) ? parsed.chinUpRecords : prev.chinUpRecords,
        pushUpRecords: Array.isArray(parsed.pushUpRecords) ? parsed.pushUpRecords : prev.pushUpRecords,
        plankRecords: Array.isArray(parsed.plankRecords) ? parsed.plankRecords : prev.plankRecords,
        cardioRecords: Array.isArray(parsed.cardioRecords) ? parsed.cardioRecords : prev.cardioRecords,
        milestones: Array.isArray(parsed.milestones) ? parsed.milestones : prev.milestones,
        progressPhotos: Array.isArray(parsed.progressPhotos) ? parsed.progressPhotos : prev.progressPhotos,
        personalGoals: Array.isArray(parsed.personalGoals) ? parsed.personalGoals : prev.personalGoals,
        reminders: Array.isArray(parsed.reminders) ? parsed.reminders : prev.reminders,
        lastBackupAt: Date.now(),
      }));
      return true;
    } catch {
      return false;
    }
  };

  return {
    state,
    exercises: EXERCISE_DATABASE,
    coachBusy,
    lastEval,
    toggleDarkMode,
    toggleOnlineCoach,
    completeOnboarding,
    updateProfile,
    regenerateSmartPlan,
    upsertPlanDay,
    deletePlanDay,
    recordSetLog,
    recordSession,
    logCardioRecord,
    addPersonalGoal,
    addBodyMeasurement,
    evaluateProgression,
    updateReminder,
    askCoach,
    generateAiWeeklyPlan,
    exportBackupJson,
    exportWorkoutHistoryJson,
    restoreBackupJson,
  };
}
