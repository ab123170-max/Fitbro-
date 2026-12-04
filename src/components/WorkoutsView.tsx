import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Dumbbell,
  Play,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import {
  DAY_NAMES,
  detectOvertrainingWarning,
  stagesForTrack,
} from '../engine/progressionEngine';
import {
  CalisthenicsProgress,
  DifficultyLevel,
  Exercise,
  MuscleGroup,
  ProgressionEvaluation,
  ProgressionTrackKey,
  WorkoutCategory,
  WorkoutPlanDay,
} from '../types/fitness';

interface WorkoutsViewProps {
  exercises: Exercise[];
  weeklyPlan: WorkoutPlanDay[];
  progressions: CalisthenicsProgress[];
  lastEval: ProgressionEvaluation | null;
  onStartWorkout: (day: WorkoutPlanDay) => void;
  onRegeneratePlan: () => void;
  onUpsertPlanDay: (day: WorkoutPlanDay) => void;
  onDeletePlanDay: (id: string) => void;
  onEvaluateProgression: (
    trackKey: ProgressionTrackKey,
    value: number,
    cleanForm: boolean,
    painReported: boolean
  ) => void;
}

type SubTab = 'categories' | 'planner' | 'progression' | 'library';

const CATEGORY_CARDS: {
  key: WorkoutCategory;
  title: string;
  subtitle: string;
  summary: string;
}[] = [
  {
    key: 'CALISTHENICS',
    title: 'Calisthenics',
    subtitle: 'Bodyweight mastery · 10 movements',
    summary: 'Push-ups, pull-ups, chin-ups, Australian pull-ups, dips, squats, lunges, planks, leg raises, burpees.',
  },
  {
    key: 'STRENGTH',
    title: 'Strength Training',
    subtitle: 'Hypertrophy & force · 7 muscle groups',
    summary: 'Chest, back, shoulders, biceps, triceps, legs, and core compound & isolation lifts.',
  },
  {
    key: 'CARDIO',
    title: 'Cardio',
    subtitle: 'Aerobic stamina · 6 protocols',
    summary: 'Power walking, running, interval cycling, jump rope, high knees, and mountain climbers.',
  },
  {
    key: 'FLEXIBILITY',
    title: 'Flexibility & Recovery',
    subtitle: 'Mobility & repair · 5 routines',
    summary: 'Full-body stretching, hip mobility, shoulder mobility, lower-back care, and recovery breathwork.',
  },
];

const ALL_MUSCLES: MuscleGroup[] = [
  'CHEST',
  'BACK',
  'SHOULDERS',
  'BICEPS',
  'TRICEPS',
  'LEGS',
  'CORE',
  'FULL_BODY',
  'CARDIO_SYSTEM',
  'MOBILITY',
];

export const WorkoutsView: React.FC<WorkoutsViewProps> = ({
  exercises,
  weeklyPlan,
  progressions,
  lastEval,
  onStartWorkout,
  onRegeneratePlan,
  onUpsertPlanDay,
  onDeletePlanDay,
  onEvaluateProgression,
}) => {
  const [subTab, setSubTab] = useState<SubTab>('categories');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<WorkoutCategory | 'ALL'>('ALL');
  const [difficultyFilter, setDifficultyFilter] = useState<DifficultyLevel | 'ALL'>('ALL');

  // Custom Workout Editor state
  const [editingDay, setEditingDay] = useState<WorkoutPlanDay | null>(null);

  // Progression form inputs per track
  const [trackInputs, setTrackInputs] = useState<Record<ProgressionTrackKey, { value: string; cleanForm: boolean; pain: boolean }>>({
    CHIN_UP: { value: '25', cleanForm: true, pain: false },
    PUSH_UP: { value: '12', cleanForm: true, pain: false },
    PLANK: { value: '30', cleanForm: true, pain: false },
  });

  const overtrainingWarning = useMemo(() => detectOvertrainingWarning(weeklyPlan), [weeklyPlan]);

  const filteredExercises = useMemo(() => {
    return exercises.filter((ex) => {
      const catOk = categoryFilter === 'ALL' || ex.category === categoryFilter;
      const diffOk = difficultyFilter === 'ALL' || ex.difficulty === difficultyFilter;
      const q = searchQuery.trim().toLowerCase();
      const qOk =
        !q ||
        ex.name.toLowerCase().includes(q) ||
        ex.primaryMuscleGroup.toLowerCase().includes(q) ||
        ex.equipment.toLowerCase().includes(q);
      return catOk && diffOk && qOk;
    });
  }, [exercises, categoryFilter, difficultyFilter, searchQuery]);

  const launchCategorySession = (cat: WorkoutCategory) => {
    const catExercises = exercises.filter((e) => e.category === cat).slice(0, 5);
    onStartWorkout({
      id: `quick-${cat}-${Date.now()}`,
      dayOfWeek: new Date().getDay() || 7,
      title: `${CATEGORY_CARDS.find((c) => c.key === cat)?.title ?? cat} Session`,
      category: cat,
      muscleGroups: Array.from(new Set(catExercises.map((e) => e.primaryMuscleGroup))),
      difficulty: 'BEGINNER',
      durationMinutes: cat === 'FLEXIBILITY' ? 15 : 30,
      isRecoveryDay: cat === 'FLEXIBILITY',
      exerciseIds: catExercises.map((e) => e.id),
      isCustom: true,
    });
  };

  const openNewCustomDay = () => {
    setEditingDay({
      id: `custom-${Date.now()}`,
      dayOfWeek: 1,
      title: 'Custom Training Session',
      category: 'CALISTHENICS',
      muscleGroups: ['CHEST', 'CORE'],
      difficulty: 'BEGINNER',
      durationMinutes: 30,
      isRecoveryDay: false,
      exerciseIds: exercises.filter((e) => e.category === 'CALISTHENICS').slice(0, 4).map((e) => e.id),
      isCustom: true,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Workouts &amp; Training Systems</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Programs, smart weekly calendar, form-gated calisthenics progression, and local exercise database.
          </p>
        </div>
      </div>

      {/* Sub-navigation segmented bar */}
      <div className="flex flex-wrap gap-1 p-1 rounded-2xl bg-slate-200/70 dark:bg-slate-900 w-full sm:w-fit">
        {(
          [
            ['categories', 'Programs'],
            ['planner', 'Smart Planner'],
            ['progression', 'Calisthenics Progression'],
            ['library', 'Exercise Database'],
          ] as [SubTab, string][]
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setSubTab(key)}
            className={`min-h-[40px] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              subTab === key
                ? 'bg-white dark:bg-[#141A22] text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* 1. PROGRAMS / CATEGORIES */}
      {subTab === 'categories' && (
        <div className="grid md:grid-cols-2 gap-5">
          {CATEGORY_CARDS.map((card) => {
            const catList = exercises.filter((e) => e.category === card.key);
            return (
              <div
                key={card.key}
                className="rounded-3xl bg-white dark:bg-[#141A22] border border-slate-200/80 dark:border-slate-800 p-6 flex flex-col justify-between gap-5"
              >
                <div className="space-y-2">
                  <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">{card.subtitle}</p>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white">{card.title}</h2>
                  <p className="text-sm text-slate-600 dark:text-slate-300">{card.summary}</p>
                  <div className="pt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                    {catList.slice(0, 6).map((ex) => (
                      <span key={ex.id}>· {ex.name}</span>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => launchCategorySession(card.key)}
                    className="min-h-[44px] px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    Start {card.title}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCategoryFilter(card.key);
                      setSubTab('library');
                    }}
                    className="min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    View Exercises
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 2. SMART WORKOUT PLANNER */}
      {subTab === 'planner' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Weekly Training Calendar</h2>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={openNewCustomDay}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 dark:bg-emerald-600 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Create Custom Workout
              </button>
              <button
                type="button"
                onClick={onRegeneratePlan}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                Auto-Balance Schedule
              </button>
            </div>
          </div>

          {overtrainingWarning && (
            <div className="rounded-2xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-4 flex items-start gap-3 text-sm text-amber-900 dark:text-amber-200">
              <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
              <span>{overtrainingWarning}</span>
            </div>
          )}

          {editingDay && (
            <div className="rounded-3xl bg-white dark:bg-[#141A22] border border-emerald-500/50 p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">Configure Workout Day</h3>
                <button
                  type="button"
                  onClick={() => setEditingDay(null)}
                  className="text-xs font-medium text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <label className="block">
                  <span className="text-xs font-medium text-slate-500">Day</span>
                  <select
                    value={editingDay.dayOfWeek}
                    onChange={(e) => setEditingDay({ ...editingDay, dayOfWeek: Number(e.target.value) })}
                    className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm"
                  >
                    {[1, 2, 3, 4, 5, 6, 7].map((d) => (
                      <option key={d} value={d}>
                        {DAY_NAMES[d]}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-slate-500">Session Title</span>
                  <input
                    type="text"
                    value={editingDay.title}
                    onChange={(e) => setEditingDay({ ...editingDay, title: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm"
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-slate-500">Difficulty</span>
                  <select
                    value={editingDay.difficulty}
                    onChange={(e) =>
                      setEditingDay({ ...editingDay, difficulty: e.target.value as DifficultyLevel })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm"
                  >
                    <option value="BEGINNER">Beginner</option>
                    <option value="INTERMEDIATE">Intermediate</option>
                    <option value="ADVANCED">Advanced</option>
                  </select>
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-slate-500">Duration (min)</span>
                  <input
                    type="number"
                    min={10}
                    max={120}
                    value={editingDay.durationMinutes}
                    onChange={(e) =>
                      setEditingDay({ ...editingDay, durationMinutes: Number(e.target.value) || 30 })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm font-mono-num"
                  />
                </label>
              </div>

              <div>
                <span className="text-xs font-medium text-slate-500 block mb-2">Target Muscle Groups</span>
                <div className="flex flex-wrap gap-1.5">
                  {ALL_MUSCLES.map((m) => {
                    const active = editingDay.muscleGroups.includes(m);
                    return (
                      <button
                        key={m}
                        type="button"
                        onClick={() => {
                          const next = active
                            ? editingDay.muscleGroups.filter((x) => x !== m)
                            : [...editingDay.muscleGroups, m];
                          setEditingDay({
                            ...editingDay,
                            muscleGroups: next.length ? next : ['FULL_BODY'],
                          });
                        }}
                        className={`min-h-[36px] px-3 rounded-xl text-xs font-medium border cursor-pointer ${
                          active
                            ? 'bg-emerald-600 text-white border-transparent'
                            : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {m.replace('_', ' ')}
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingDay.isRecoveryDay}
                  onChange={(e) =>
                    setEditingDay({
                      ...editingDay,
                      isRecoveryDay: e.target.checked,
                      category: e.target.checked ? 'FLEXIBILITY' : editingDay.category,
                    })
                  }
                  className="accent-emerald-600 w-4 h-4"
                />
                Schedule as Active Recovery Day
              </label>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => {
                    onUpsertPlanDay(editingDay);
                    setEditingDay(null);
                  }}
                  className="min-h-[44px] px-5 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold cursor-pointer"
                >
                  Save Session
                </button>
              </div>
            </div>
          )}

          <div className="grid md:grid-cols-2 gap-4">
            {weeklyPlan.map((day) => (
              <div
                key={day.id}
                className="rounded-2xl bg-white dark:bg-[#141A22] border border-slate-200/80 dark:border-slate-800 p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                    {DAY_NAMES[day.dayOfWeek]} · {day.durationMinutes} min · {day.difficulty}
                  </p>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white mt-1">{day.title}</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Muscles: {day.muscleGroups.join(', ').replace(/_/g, ' ')}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onStartWorkout(day)}
                    className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    Start
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingDay(day)}
                    className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onUpsertPlanDay({
                        ...day,
                        isRecoveryDay: !day.isRecoveryDay,
                        title: !day.isRecoveryDay ? 'Active Recovery & Mobility' : 'Strength & Conditioning',
                        category: !day.isRecoveryDay ? 'FLEXIBILITY' : 'CALISTHENICS',
                      })
                    }
                    className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    {day.isRecoveryDay ? 'Make Active' : 'Set Recovery'}
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${day.title}`}
                    onClick={() => onDeletePlanDay(day.id)}
                    className="min-h-[40px] min-w-[40px] rounded-xl border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-rose-600 inline-flex items-center justify-center cursor-pointer ml-auto"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. CALISTHENICS PROGRESSION SYSTEM */}
      {subTab === 'progression' && (
        <div className="space-y-5">
          <div className="rounded-2xl bg-white dark:bg-[#141A22] border border-slate-200/80 dark:border-slate-800 p-5">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Adaptive Form-First Calisthenics Progression</h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
              Difficulty scales automatically from verified performance. You will never advance unless full target volume is completed with proper form and zero joint pain.
            </p>
          </div>

          {lastEval && (
            <div className="rounded-2xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 p-4 flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-bold text-slate-900 dark:text-white">{lastEval.decisionTitle}</p>
                <p className="text-sm text-slate-700 dark:text-slate-300 mt-0.5">{lastEval.decisionReason}</p>
              </div>
            </div>
          )}

          <div className="grid lg:grid-cols-3 gap-5">
            {progressions.map((prog) => {
              const stages = stagesForTrack(prog.trackKey);
              const currentStage = stages[Math.min(prog.currentStageIndex, stages.length - 1)];
              const formState = trackInputs[prog.trackKey];

              return (
                <div
                  key={prog.trackKey}
                  className="rounded-3xl bg-white dark:bg-[#141A22] border border-slate-200/80 dark:border-slate-800 p-6 flex flex-col justify-between gap-5"
                >
                  <div className="space-y-4">
                    <div>
                      <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                        {prog.trackKey.replace('_', '-')} · Stage {currentStage.index + 1} of {stages.length}
                      </p>
                      <h3 className="text-xl font-bold text-slate-900 dark:text-white mt-0.5">
                        {currentStage.name}
                      </h3>
                      <p className="text-xs font-mono-num text-slate-500 dark:text-slate-400 mt-1">
                        Target: {currentStage.targetLabel}
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-2">{currentStage.formCue}</p>
                    </div>

                    <div className="space-y-1.5 border-t border-slate-100 dark:border-slate-800 pt-3">
                      {stages.map((st) => {
                        const completed = st.index < prog.currentStageIndex;
                        const active = st.index === prog.currentStageIndex;
                        return (
                          <div
                            key={st.index}
                            className={`flex items-center justify-between text-xs py-1 px-2 rounded-lg ${
                              active
                                ? 'bg-emerald-50 dark:bg-emerald-950/40 font-semibold text-emerald-700 dark:text-emerald-300'
                                : completed
                                ? 'text-slate-500 dark:text-slate-400 line-through'
                                : 'text-slate-500 dark:text-slate-500'
                            }`}
                          >
                            <span>
                              {st.index + 1}. {st.name}
                            </span>
                            <span className="font-mono-num">{st.targetThreshold}{st.isTimeBased ? 's' : 'r'}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-3 border-t border-slate-100 dark:border-slate-800 pt-4">
                    <label className="block">
                      <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                        {currentStage.isTimeBased ? 'Clean Hold (seconds)' : 'Clean Reps Completed'}
                      </span>
                      <input
                        type="number"
                        min={0}
                        max={300}
                        value={formState.value}
                        onChange={(e) =>
                          setTrackInputs((prev) => ({
                            ...prev,
                            [prog.trackKey]: { ...prev[prog.trackKey], value: e.target.value },
                          }))
                        }
                        className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm font-mono-num"
                      />
                    </label>

                    <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formState.cleanForm}
                        onChange={(e) =>
                          setTrackInputs((prev) => ({
                            ...prev,
                            [prog.trackKey]: { ...prev[prog.trackKey], cleanForm: e.target.checked },
                          }))
                        }
                        className="accent-emerald-600 w-4 h-4"
                      />
                      Proper form maintained on every rep
                    </label>

                    <label className="flex items-center gap-2 text-xs text-rose-600 dark:text-rose-400 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formState.pain}
                        onChange={(e) =>
                          setTrackInputs((prev) => ({
                            ...prev,
                            [prog.trackKey]: { ...prev[prog.trackKey], pain: e.target.checked },
                          }))
                        }
                        className="accent-rose-600 w-4 h-4"
                      />
                      Joint pain or discomfort felt
                    </label>

                    <button
                      type="button"
                      onClick={() =>
                        onEvaluateProgression(
                          prog.trackKey,
                          Number(formState.value) || 0,
                          formState.cleanForm,
                          formState.pain
                        )
                      }
                      className="w-full min-h-[44px] rounded-xl bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      Log &amp; Evaluate Stage
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 4. EXERCISE DATABASE */}
      {subTab === 'library' && (
        <div className="space-y-4">
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search by exercise, muscle group, or equipment..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#141A22] pl-10 pr-4 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as WorkoutCategory | 'ALL')}
              className="min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#141A22] px-3.5 text-sm"
            >
              <option value="ALL">All Categories</option>
              <option value="CALISTHENICS">Calisthenics</option>
              <option value="STRENGTH">Strength Training</option>
              <option value="CARDIO">Cardio</option>
              <option value="FLEXIBILITY">Flexibility</option>
            </select>

            <select
              value={difficultyFilter}
              onChange={(e) => setDifficultyFilter(e.target.value as DifficultyLevel | 'ALL')}
              className="min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#141A22] px-3.5 text-sm"
            >
              <option value="ALL">All Difficulties</option>
              <option value="BEGINNER">Beginner</option>
              <option value="INTERMEDIATE">Intermediate</option>
              <option value="ADVANCED">Advanced</option>
            </select>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400">
            Showing <span className="font-mono-num">{filteredExercises.length}</span> exercises stored locally
          </p>

          <div className="grid md:grid-cols-2 gap-4">
            {filteredExercises.map((ex) => (
              <div
                key={ex.id}
                className="rounded-3xl bg-white dark:bg-[#141A22] border border-slate-200/80 dark:border-slate-800 overflow-hidden flex flex-col sm:flex-row"
              >
                <div className="sm:w-40 h-44 sm:h-auto shrink-0 bg-slate-100 dark:bg-slate-900 relative">
                  <img
                    src={ex.imageUrl}
                    alt={ex.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div className="hidden fallback-icon absolute inset-0 items-center justify-center">
                    <Dumbbell className="w-8 h-8 text-slate-400" />
                  </div>
                </div>

                <div className="p-5 space-y-2 flex-1">
                  <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                    {ex.category} · {ex.primaryMuscleGroup.replace('_', ' ')} · {ex.difficulty} · {ex.equipment.replace('_', ' ')}
                  </p>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">{ex.name}</h3>
                  <p className="text-xs font-mono-num text-slate-500 dark:text-slate-400">
                    {ex.defaultSets} sets · {ex.defaultRepsOrSeconds} · Rest {ex.restSeconds}s
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{ex.instructions}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    <strong className="text-slate-700 dark:text-slate-200">Common mistakes:</strong> {ex.commonMistakes}
                  </p>
                  <p className="text-xs text-rose-600 dark:text-rose-400">
                    <strong>Safety:</strong> {ex.safetyPrecautions}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
