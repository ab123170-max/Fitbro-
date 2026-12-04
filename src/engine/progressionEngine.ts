import {
  CalisthenicsProgress,
  Exercise,
  MuscleGroup,
  ProgressionEvaluation,
  ProgressionStage,
  ProgressionTrackKey,
  UserProfile,
  WorkoutCategory,
  WorkoutPlanDay,
  WorkoutSession,
} from '../types/fitness';

export const DAY_NAMES: Record<number, string> = {
  1: 'Monday',
  2: 'Tuesday',
  3: 'Wednesday',
  4: 'Thursday',
  5: 'Friday',
  6: 'Saturday',
  7: 'Sunday',
};

export const DAY_SHORT: Record<number, string> = {
  1: 'Mon',
  2: 'Tue',
  3: 'Wed',
  4: 'Thu',
  5: 'Fri',
  6: 'Sat',
  7: 'Sun',
};

export const CHIN_UP_STAGES: ProgressionStage[] = [
  { index: 0, name: 'Dead Hangs', targetLabel: '3 × 30s hang', targetThreshold: 30, isTimeBased: true, formCue: 'Depress shoulders slightly away from ears, full grip, zero swinging.' },
  { index: 1, name: 'Scapular Pull-Ups', targetLabel: '3 × 10 reps', targetThreshold: 10, isTimeBased: false, formCue: 'Keep elbows straight while pulling shoulder blades down and back.' },
  { index: 2, name: 'Assisted Chin-Ups', targetLabel: '3 × 8 reps', targetThreshold: 8, isTimeBased: false, formCue: 'Use band or foot support only enough to control full range.' },
  { index: 3, name: 'Negative Chin-Ups', targetLabel: '3 × 5 reps (4s lower)', targetThreshold: 5, isTimeBased: false, formCue: 'Lower slowly over 4 full seconds to full elbow extension.' },
  { index: 4, name: 'Full Chin-Ups', targetLabel: '3 × 4 clean reps', targetThreshold: 4, isTimeBased: false, formCue: 'Chin clears bar cleanly without kipping or neck craning.' },
  { index: 5, name: 'Multiple Chin-Ups', targetLabel: '3 × 8–12 clean reps', targetThreshold: 8, isTimeBased: false, formCue: 'Controlled tempo on every rep with zero hip swing.' },
];

export const PUSH_UP_STAGES: ProgressionStage[] = [
  { index: 0, name: 'Wall Push-Ups', targetLabel: '3 × 15 reps', targetThreshold: 15, isTimeBased: false, formCue: 'Straight line from heels to head; elbows angled 45 degrees.' },
  { index: 1, name: 'Incline Push-Ups', targetLabel: '3 × 12 reps', targetThreshold: 12, isTimeBased: false, formCue: 'Hands on sturdy bench; chest touches edge cleanly.' },
  { index: 2, name: 'Knee Push-Ups', targetLabel: '3 × 12 reps', targetThreshold: 12, isTimeBased: false, formCue: 'Hips extended in line with knees and shoulders—never pike.' },
  { index: 3, name: 'Standard Push-Ups', targetLabel: '3 × 10 reps', targetThreshold: 10, isTimeBased: false, formCue: 'Full chest depth, braced glutes and core, clean lockout.' },
  { index: 4, name: 'Diamond Push-Ups', targetLabel: '3 × 8 reps', targetThreshold: 8, isTimeBased: false, formCue: 'Index fingers and thumbs near center, elbows track close.' },
  { index: 5, name: 'Advanced Push-Up Variations', targetLabel: '3 × 8+ reps (Decline / Archer)', targetThreshold: 8, isTimeBased: false, formCue: 'Explosive press or archer shift with rock-solid trunk stability.' },
];

export const PLANK_STAGES: ProgressionStage[] = [
  { index: 0, name: '15s Forearm Plank', targetLabel: '3 × 15 sec', targetThreshold: 15, isTimeBased: true, formCue: 'Neutral spine, posterior pelvic tilt, steady breathing.' },
  { index: 1, name: '20s Forearm Plank', targetLabel: '3 × 20 sec', targetThreshold: 20, isTimeBased: true, formCue: 'Squeeze quads and glutes; keep ribs tucked.' },
  { index: 2, name: '30s Forearm Plank', targetLabel: '3 × 30 sec', targetThreshold: 30, isTimeBased: true, formCue: 'Zero lower-back sag; elbows stacked under shoulders.' },
  { index: 3, name: '45s Forearm Plank', targetLabel: '3 × 45 sec', targetThreshold: 45, isTimeBased: true, formCue: 'Maintain full-body tension without holding breath.' },
  { index: 4, name: '60s Forearm Plank', targetLabel: '3 × 60 sec', targetThreshold: 60, isTimeBased: true, formCue: 'Consistent hip alignment from start to finish.' },
  { index: 5, name: '90s Forearm Plank', targetLabel: '2 × 90 sec', targetThreshold: 90, isTimeBased: true, formCue: 'Control shoulder endurance without shrugging.' },
  { index: 6, name: '120s Forearm Plank', targetLabel: '2 × 120 sec', targetThreshold: 120, isTimeBased: true, formCue: 'Brace deep core; stop immediately if lumbar spine dips.' },
  { index: 7, name: '180s Mastery Plank', targetLabel: '1 × 180 sec', targetThreshold: 180, isTimeBased: true, formCue: 'Elite isometric midline stability.' },
];

export function stagesForTrack(trackKey: ProgressionTrackKey): ProgressionStage[] {
  switch (trackKey) {
    case 'CHIN_UP':
      return CHIN_UP_STAGES;
    case 'PUSH_UP':
      return PUSH_UP_STAGES;
    case 'PLANK':
      return PLANK_STAGES;
  }
}

export function evaluateCalisthenicsPerformance(
  current: CalisthenicsProgress,
  achievedValue: number,
  cleanForm: boolean,
  painReported: boolean
): ProgressionEvaluation {
  const stages = stagesForTrack(current.trackKey);
  const safeIdx = Math.max(0, Math.min(current.currentStageIndex, stages.length - 1));
  const stage = stages[safeIdx];

  if (painReported) {
    const regressedIdx = Math.max(0, safeIdx - 1);
    return {
      updated: {
        ...current,
        currentStageIndex: regressedIdx,
        lastValue: achievedValue,
        cleanFormConfirmed: false,
        consecutiveCleanSessions: 0,
        updatedAt: Date.now(),
      },
      decisionTitle: 'Safety Step-Down Applied',
      decisionReason: `Discomfort was reported. Difficulty is stepped down to ${stages[regressedIdx].name}. Never train through sharp joint pain; seek professional guidance if discomfort persists.`,
      advanced: false,
      deloaded: regressedIdx < safeIdx,
    };
  }

  if (!cleanForm) {
    const shouldDeload = achievedValue < Math.max(1, Math.floor(stage.targetThreshold / 2)) && safeIdx > 0;
    const nextIdx = shouldDeload ? safeIdx - 1 : safeIdx;
    return {
      updated: {
        ...current,
        currentStageIndex: nextIdx,
        lastValue: achievedValue,
        cleanFormConfirmed: false,
        consecutiveCleanSessions: 0,
        updatedAt: Date.now(),
      },
      decisionTitle: shouldDeload ? 'Adjusted for Form Mastery' : 'Hold Current Stage',
      decisionReason: shouldDeload
        ? `Form broke down under half the target volume. Stepping back to ${stages[nextIdx].name} builds safer foundational strength.`
        : `Form quality comes first. Stay on ${stage.name} until every rep or second is completed cleanly.`,
      advanced: false,
      deloaded: shouldDeload,
    };
  }

  if (achievedValue < stage.targetThreshold) {
    return {
      updated: {
        ...current,
        lastValue: achievedValue,
        cleanFormConfirmed: true,
        consecutiveCleanSessions: 0,
        updatedAt: Date.now(),
      },
      decisionTitle: 'Solid Form — Build Volume',
      decisionReason: `Good technique! Continue at ${stage.name} until you hit ${stage.targetLabel} cleanly.`,
      advanced: false,
      deloaded: false,
    };
  }

  const newStreak = current.consecutiveCleanSessions + 1;
  const canAdvance =
    (newStreak >= 2 || achievedValue >= Math.round(stage.targetThreshold * 1.25)) &&
    safeIdx < stages.length - 1;

  if (canAdvance) {
    const nextStage = stages[safeIdx + 1];
    return {
      updated: {
        ...current,
        currentStageIndex: nextStage.index,
        lastValue: achievedValue,
        cleanFormConfirmed: true,
        consecutiveCleanSessions: 0,
        updatedAt: Date.now(),
      },
      decisionTitle: `Unlocked: ${nextStage.name}`,
      decisionReason: `Target achieved with verified proper form! Advanced to ${nextStage.name} (${nextStage.targetLabel}).`,
      advanced: true,
      deloaded: false,
    };
  }

  return {
    updated: {
      ...current,
      lastValue: achievedValue,
      cleanFormConfirmed: true,
      consecutiveCleanSessions: newStreak,
      updatedAt: Date.now(),
    },
    decisionTitle: safeIdx === stages.length - 1 ? 'Mastery Stage Maintained' : '1 More Clean Session to Advance',
    decisionReason:
      safeIdx === stages.length - 1
        ? 'You are at the highest stage of this track with clean form. Focus on smooth tempo and consistency.'
        : `Target met with clean form! Complete 1 more clean session on ${stage.name} to advance safely.`,
    advanced: false,
    deloaded: false,
  };
}

export function warmupGuidance(category: WorkoutCategory): string[] {
  if (category === 'CALISTHENICS' || category === 'STRENGTH') {
    return [
      '2 min brisk march or jumping jacks to raise core temperature',
      '10 arm circles forward/back + 10 scapular wall slides',
      "10 bodyweight squats + 8 world's greatest stretches (4 per side)",
    ];
  }
  if (category === 'CARDIO') {
    return [
      '3 min easy-pace walk or light spin',
      '10 ankle circles and calf pumps per side',
      '10 front-to-back and side-to-side leg swings',
    ];
  }
  return [
    '2 min slow diaphragmatic nasal breathing',
    'Gentle neck, shoulder, and thoracic spine rotations',
  ];
}

export function cooldownGuidance(): string[] {
  return [
    '2 min slow walking or resting nasal breaths (4s inhale, 6s exhale)',
    '45s chest doorway or floor opener stretch',
    '45s hip flexor & hamstring stretch per side',
  ];
}

interface FocusTemplate {
  title: string;
  category: WorkoutCategory;
  muscles: MuscleGroup[];
}

export function generateSmartWeeklyPlan(
  profile: UserProfile,
  allExercises: Exercise[]
): WorkoutPlanDay[] {
  const selectedDays = new Set(profile.workoutDays.length ? profile.workoutDays : [1, 3, 5]);
  const equipmentSet = new Set([...profile.availableEquipment, 'NONE', 'MAT']);
  const eligible = allExercises.filter((ex) => equipmentSet.has(ex.equipment));

  const focusCycle: FocusTemplate[] =
    profile.primaryGoal === 'CALISTHENICS'
      ? [
          { title: 'Upper Push & Core', category: 'CALISTHENICS', muscles: ['CHEST', 'TRICEPS', 'CORE'] },
          { title: 'Pull & Posterior Chain', category: 'CALISTHENICS', muscles: ['BACK', 'BICEPS'] },
          { title: 'Legs & Conditioning', category: 'CALISTHENICS', muscles: ['LEGS', 'FULL_BODY'] },
          { title: 'Mobility & Skill Control', category: 'FLEXIBILITY', muscles: ['MOBILITY', 'CORE'] },
        ]
      : profile.primaryGoal === 'LOSE_FAT' || profile.primaryGoal === 'ENDURANCE'
      ? [
          { title: 'Metabolic Cardio & Core', category: 'CARDIO', muscles: ['CARDIO_SYSTEM', 'CORE'] },
          { title: 'Full-Body Strength Circuit', category: 'CALISTHENICS', muscles: ['CHEST', 'LEGS', 'BACK'] },
          { title: 'Endurance Conditioning', category: 'CARDIO', muscles: ['CARDIO_SYSTEM', 'FULL_BODY'] },
          { title: 'Active Mobility Flow', category: 'FLEXIBILITY', muscles: ['MOBILITY'] },
        ]
      : profile.primaryGoal === 'FLEXIBILITY'
      ? [
          { title: 'Full-Body Mobility & Hips', category: 'FLEXIBILITY', muscles: ['MOBILITY'] },
          { title: 'Postural Core & Stability', category: 'CALISTHENICS', muscles: ['CORE', 'BACK'] },
          { title: 'Shoulders & Spine Recovery', category: 'FLEXIBILITY', muscles: ['MOBILITY'] },
        ]
      : [
          { title: 'Push Strength (Chest & Shoulders)', category: 'STRENGTH', muscles: ['CHEST', 'SHOULDERS', 'TRICEPS'] },
          { title: 'Pull Strength (Back & Biceps)', category: 'STRENGTH', muscles: ['BACK', 'BICEPS'] },
          { title: 'Lower Body & Core', category: 'STRENGTH', muscles: ['LEGS', 'CORE'] },
          { title: 'Cardio & Mobility', category: 'CARDIO', muscles: ['CARDIO_SYSTEM', 'MOBILITY'] },
        ];

  let cycleIdx = 0;
  let prevMuscles = new Set<MuscleGroup>();
  const maxExercises = profile.dailyMinutes <= 20 ? 3 : profile.dailyMinutes <= 35 ? 4 : 5;

  return [1, 2, 3, 4, 5, 6, 7].map((dayOfWeek) => {
    if (!selectedDays.has(dayOfWeek)) {
      prevMuscles = new Set();
      const recoveryIds = eligible
        .filter((ex) => ex.category === 'FLEXIBILITY')
        .slice(0, 2)
        .map((ex) => ex.id);
      return {
        id: `plan-day-${dayOfWeek}`,
        dayOfWeek,
        title: 'Active Recovery & Mobility',
        category: 'FLEXIBILITY',
        muscleGroups: ['MOBILITY'],
        difficulty: 'BEGINNER',
        durationMinutes: 15,
        isRecoveryDay: true,
        exerciseIds: recoveryIds,
      };
    }

    let chosenFocus = focusCycle[cycleIdx % focusCycle.length];
    for (let attempt = 0; attempt < focusCycle.length; attempt++) {
      const candidate = focusCycle[(cycleIdx + attempt) % focusCycle.length];
      if (candidate.muscles.every((m) => !prevMuscles.has(m))) {
        chosenFocus = candidate;
        cycleIdx = cycleIdx + attempt + 1;
        break;
      }
    }

    prevMuscles = new Set(chosenFocus.muscles);
    const chosenExercises = eligible
      .filter((ex) => chosenFocus.muscles.includes(ex.primaryMuscleGroup) || ex.category === chosenFocus.category)
      .sort((a, b) => {
        const aExact = chosenFocus.muscles.includes(a.primaryMuscleGroup) ? 0 : 1;
        const bExact = chosenFocus.muscles.includes(b.primaryMuscleGroup) ? 0 : 1;
        return aExact - bExact;
      })
      .slice(0, maxExercises);

    return {
      id: `plan-day-${dayOfWeek}`,
      dayOfWeek,
      title: chosenFocus.title,
      category: chosenFocus.category,
      muscleGroups: chosenFocus.muscles,
      difficulty: profile.experienceLevel,
      durationMinutes: profile.dailyMinutes,
      isRecoveryDay: false,
      exerciseIds: chosenExercises.map((ex) => ex.id),
    };
  });
}

export function detectOvertrainingWarning(days: WorkoutPlanDay[]): string | null {
  const sorted = [...days].sort((a, b) => a.dayOfWeek - b.dayOfWeek);
  for (let i = 0; i < sorted.length - 1; i++) {
    const today = sorted[i];
    const tomorrow = sorted[i + 1];
    if (today.isRecoveryDay || tomorrow.isRecoveryDay) continue;
    const m1 = today.muscleGroups.filter((m) => m !== 'MOBILITY' && m !== 'CARDIO_SYSTEM');
    const m2 = new Set(tomorrow.muscleGroups.filter((m) => m !== 'MOBILITY' && m !== 'CARDIO_SYSTEM'));
    const overlap = m1.filter((m) => m2.has(m));
    if (overlap.length > 0) {
      return `Consecutive ${overlap.join('/')} training scheduled between ${DAY_NAMES[today.dayOfWeek]} and ${DAY_NAMES[tomorrow.dayOfWeek]}. Consider rotating muscle groups or inserting a recovery day.`;
    }
  }
  if (sorted.filter((d) => !d.isRecoveryDay).length >= 7) {
    return '7 training days scheduled with zero recovery days. Including 1–2 recovery days supports tissue repair and long-term consistency.';
  }
  return null;
}

export function buildOfflineCoachResponse(
  query: string,
  profile: UserProfile,
  sessions: WorkoutSession[],
  progressions: CalisthenicsProgress[],
  weeklyPlan: WorkoutPlanDay[]
): string {
  const q = query.toLowerCase();
  const recent = sessions.slice(0, 7);
  const painRecent = recent.some((s) => s.painReported);

  if (q.includes('pain') || q.includes('injur') || q.includes('hurt') || q.includes('doctor') || painRecent) {
    return 'Safety Guidance: FitPlanner AI does not diagnose medical conditions or injuries. If you feel sharp, persistent, or radiating pain, stop the movement immediately and consult a licensed physician or physical therapist. Focus only on pain-free gentle walking or light mobility.';
  }

  if (q.includes('consistency') || q.includes('history') || q.includes('analy')) {
    if (recent.length === 0) {
      return `No completed workouts are logged yet. Start with today's ${profile.dailyMinutes}-minute session so we can track your real consistency, recovery rhythm, and progressive overload.`;
    }
    const avgMin = Math.round(recent.reduce((sum, s) => sum + s.durationMinutes, 0) / recent.length);
    return recent.length < 3
      ? `You have ${recent.length} logged session(s) averaging ${avgMin} min. Try locking in 3 shorter sessions per week on fixed days to build sustainable momentum.`
      : `Strong consistency: ${recent.length} logged sessions averaging ${avgMin} minutes. Keep 1–2 recovery days weekly to sustain progressive overload.`;
  }

  if (q.includes('overload') || q.includes('progress') || q.includes('chin') || q.includes('push') || q.includes('plank')) {
    const lines = progressions.map((p) => {
      const stages = stagesForTrack(p.trackKey);
      const current = stages[Math.min(p.currentStageIndex, stages.length - 1)];
      return `• ${p.trackKey.replace('_', '-')}: ${current.name} (${current.targetLabel}) — ${current.formCue}`;
    });
    return `Calisthenics Progression Snapshot (Offline Coach):\n${lines.join('\n')}\n\nRule: Advance only after completing the target with strict form across 2 sessions.`;
  }

  if (q.includes('recovery') || q.includes('rest')) {
    const recDays = weeklyPlan.filter((d) => d.isRecoveryDay).length;
    return `Your weekly plan currently has ${recDays} recovery day(s). Aim for 7–9 hours of sleep, steady hydration, and gentle 15-minute hip/shoulder mobility flows on off days.`;
  }

  return `Offline Coach: Based on your ${profile.primaryGoal.toLowerCase().replace('_', ' ')} goal (${profile.dailyMinutes} min/day), warm up for 3–5 minutes, prioritize clean full-range reps, and only increase intensity when every rep remains controlled. FitPlanner AI never invents measurements or guarantees specific body composition timelines.`;
}
