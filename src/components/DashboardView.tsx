import React from 'react';
import { Flame, Play, CalendarDays, Scale, Target, TrendingUp } from 'lucide-react';
import { HERO_IMAGE } from '../data/exercises';
import { DAY_NAMES, DAY_SHORT, stagesForTrack } from '../engine/progressionEngine';
import {
  BodyMeasurement,
  CalisthenicsProgress,
  UserProfile,
  WorkoutPlanDay,
  WorkoutSession,
} from '../types/fitness';

interface DashboardViewProps {
  profile: UserProfile;
  weeklyPlan: WorkoutPlanDay[];
  sessions: WorkoutSession[];
  measurements: BodyMeasurement[];
  progressions: CalisthenicsProgress[];
  onStartWorkout: (day: WorkoutPlanDay) => void;
  onNavigateTab: (tab: 'workouts' | 'progress' | 'coach') => void;
}

const GOAL_LABEL_MAP: Record<string, string> = {
  LOSE_FAT: 'Lose Body Fat',
  BUILD_MUSCLE: 'Build Muscle',
  STRENGTH: 'Improve Strength',
  CALISTHENICS: 'Master Calisthenics',
  ENDURANCE: 'Cardio Endurance',
  FLEXIBILITY: 'Develop Flexibility',
};

export const DashboardView: React.FC<DashboardViewProps> = ({
  profile,
  weeklyPlan,
  sessions,
  measurements,
  progressions,
  onStartWorkout,
  onNavigateTab,
}) => {
  const now = new Date();
  const hour = now.getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const jsDay = now.getDay(); // 0=Sun..6=Sat
  const todayMon1 = jsDay === 0 ? 7 : jsDay;
  const todayPlan = weeklyPlan.find((d) => d.dayOfWeek === todayMon1) ?? weeklyPlan[0];

  const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const weeklySessions = sessions.filter((s) => s.completedAt >= sevenDaysAgo);
  const plannedActiveDays = Math.max(1, weeklyPlan.filter((d) => !d.isRecoveryDay).length);
  const completionPct = Math.min(100, Math.round((weeklySessions.length / plannedActiveDays) * 100));
  const weeklyMinutes = weeklySessions.reduce((acc, s) => acc + s.durationMinutes, 0);
  const estimatedCalories = weeklySessions.reduce((acc, s) => acc + s.caloriesBurnedEstimate, 0);

  const todayCutoff = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const todayMinutes = sessions
    .filter((s) => s.completedAt >= todayCutoff)
    .reduce((acc, s) => acc + s.durationMinutes, 0);

  const currentWeight = measurements[0]?.weightKg ?? profile.weightKg;
  const pushStage = progressions.find((p) => p.trackKey === 'PUSH_UP');
  const nextMilestone = pushStage
    ? stagesForTrack('PUSH_UP')[Math.min(pushStage.currentStageIndex + 1, 5)]?.name ?? 'Advanced Push-Up Mastery'
    : 'Complete 3 clean sessions this week';

  // Ring geometry
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (completionPct / 100) * circumference;

  return (
    <div className="space-y-6">
      {/* Greeting Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {DAY_NAMES[todayMon1]} · {GOAL_LABEL_MAP[profile.primaryGoal] ?? profile.primaryGoal}
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight mt-0.5 text-balance">
            {greeting}, {profile.name}
          </h1>
        </div>

        <button
          type="button"
          onClick={() => todayPlan && onStartWorkout(todayPlan)}
          disabled={!todayPlan}
          className="min-h-[48px] px-6 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
        >
          <Play className="w-4 h-4 fill-current" />
          START WORKOUT
        </button>
      </div>

      {/* Main Hero & Completion Split */}
      <div className="grid lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-8 rounded-3xl overflow-hidden bg-white dark:bg-[#141A22] border border-slate-200/80 dark:border-slate-800 grid md:grid-cols-12">
          <div className="md:col-span-5 relative min-h-[210px] bg-slate-900">
            <img
              src={HERO_IMAGE}
              alt="Today's scheduled workout"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
            <div className="absolute bottom-4 left-4 right-4 text-white">
              <p className="text-xs text-emerald-300 font-medium">Today's Workout</p>
              <p className="text-lg font-bold leading-snug">{todayPlan?.title ?? 'Adaptive Session'}</p>
            </div>
          </div>

          <div className="md:col-span-7 p-6 flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {todayPlan?.category ?? 'CALISTHENICS'} · {todayPlan?.difficulty ?? profile.experienceLevel} ·{' '}
                  <span className="font-mono-num">{todayPlan?.durationMinutes ?? profile.dailyMinutes} min</span>
                </span>
              </div>

              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                {todayPlan?.isRecoveryDay ? 'Recovery & Joint Mobility Focus' : 'Structured Strength & Form Session'}
              </h2>

              <p className="text-sm text-slate-600 dark:text-slate-300">
                Target areas: {todayPlan?.muscleGroups.join(', ').replace(/_/g, ' ') ?? 'Full Body'}. Includes warm-up, rest timer alerts, and automatic progress saving.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => todayPlan && onStartWorkout(todayPlan)}
                disabled={!todayPlan}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-700 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                Begin Session
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab('workouts')}
                className="min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Edit Weekly Plan
              </button>
            </div>
          </div>
        </div>

        {/* Completion Ring Card */}
        <div className="lg:col-span-4 rounded-3xl bg-white dark:bg-[#141A22] border border-slate-200/80 dark:border-slate-800 p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Weekly Completion</p>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">Habit Consistency</h3>
            </div>
            <svg width="84" height="84" viewBox="0 0 84 84" className="shrink-0">
              <circle
                cx="42"
                cy="42"
                r={radius}
                fill="none"
                stroke="currentColor"
                className="text-slate-100 dark:text-slate-800"
                strokeWidth="8"
              />
              <circle
                cx="42"
                cy="42"
                r={radius}
                fill="none"
                stroke="currentColor"
                className="text-emerald-600 dark:text-emerald-400 transition-all duration-500"
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                transform="rotate(-90 42 42)"
              />
              <text
                x="42"
                y="46"
                textAnchor="middle"
                className="fill-slate-900 dark:fill-white text-sm font-bold font-mono-num"
              >
                {completionPct}%
              </text>
            </svg>
          </div>

          <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>
              <strong className="font-mono-num text-slate-900 dark:text-white">{weeklySessions.length}</strong> / {plannedActiveDays} sessions
            </span>
            <span>
              <strong className="font-mono-num text-slate-900 dark:text-white">{weeklyMinutes}</strong> min trained
            </span>
          </div>
        </div>
      </div>

      {/* 4-Column KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white dark:bg-[#141A22] border border-slate-200/80 dark:border-slate-800 p-5">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium">
            <span>Daily Activity</span>
            <TrendingUp className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <p className="text-2xl font-bold font-mono-num text-slate-900 dark:text-white mt-2">
            {todayMinutes} <span className="text-sm font-normal text-slate-500">min</span>
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Weekly total: <span className="font-mono-num">{weeklyMinutes} min</span>
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#141A22] border border-slate-200/80 dark:border-slate-800 p-5">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium">
            <span>Calories (Est.)</span>
            <Flame className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-2xl font-bold font-mono-num text-slate-900 dark:text-white mt-2">
            {estimatedCalories} <span className="text-sm font-normal text-slate-500">kcal</span>
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">MET-based weekly estimate</p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#141A22] border border-slate-200/80 dark:border-slate-800 p-5">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium">
            <span>Workout Streak</span>
            <CalendarDays className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          </div>
          <p className="text-2xl font-bold font-mono-num text-slate-900 dark:text-white mt-2">
            {weeklySessions.length} <span className="text-sm font-normal text-slate-500">days</span>
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Active 7-day window</p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#141A22] border border-slate-200/80 dark:border-slate-800 p-5">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium">
            <span>Current Weight</span>
            <Scale className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <p className="text-2xl font-bold font-mono-num text-slate-900 dark:text-white mt-2">
            {currentWeight.toFixed(1)} <span className="text-sm font-normal text-slate-500">kg</span>
          </p>
          <button
            type="button"
            onClick={() => onNavigateTab('progress')}
            className="text-xs text-emerald-600 dark:text-emerald-400 font-medium mt-1 hover:underline cursor-pointer"
          >
            Update measurements
          </button>
        </div>
      </div>

      {/* Weekly Workout Summary Strip + Next Milestone */}
      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 rounded-3xl bg-white dark:bg-[#141A22] border border-slate-200/80 dark:border-slate-800 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Weekly Workout Summary</h3>
            <button
              type="button"
              onClick={() => onNavigateTab('workouts')}
              className="text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
            >
              Manage schedule
            </button>
          </div>
          <div className="grid grid-cols-7 gap-2">
            {weeklyPlan.map((day) => {
              const isToday = day.dayOfWeek === todayMon1;
              return (
                <button
                  key={day.id}
                  type="button"
                  onClick={() => onStartWorkout(day)}
                  className={`min-h-[78px] rounded-2xl p-2.5 text-left border transition-colors cursor-pointer flex flex-col justify-between ${
                    isToday
                      ? 'border-emerald-600 bg-emerald-50/70 dark:bg-emerald-950/30'
                      : day.isRecoveryDay
                      ? 'border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60'
                      : 'border-slate-200/80 dark:border-slate-800 hover:border-emerald-500/50'
                  }`}
                >
                  <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    {DAY_SHORT[day.dayOfWeek]}
                  </span>
                  <span className="text-xs font-semibold text-slate-900 dark:text-white line-clamp-2 leading-tight">
                    {day.isRecoveryDay ? 'Recovery' : day.category.slice(0, 5)}
                  </span>
                  <span className="text-[11px] font-mono-num text-slate-500 dark:text-slate-400">
                    {day.durationMinutes}m
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-4 rounded-3xl bg-white dark:bg-[#141A22] border border-slate-200/80 dark:border-slate-800 p-6 flex flex-col justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 shrink-0">
              <Target className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Next Fitness Milestone</p>
              <h3 className="text-base font-bold text-slate-900 dark:text-white mt-0.5">{nextMilestone}</h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1.5">
                Advance only after meeting target sets cleanly with verified form across 2 sessions.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigateTab('coach')}
            className="min-h-[44px] w-full rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Ask AI Coach for Form Review
          </button>
        </div>
      </div>
    </div>
  );
};
