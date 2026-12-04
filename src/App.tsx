import { useState } from 'react';
import {
  Activity,
  Dumbbell,
  Home,
  Play,
  Sparkles,
  User,
} from 'lucide-react';
import { AiCoachView } from './components/AiCoachView';
import { AndroidSourceModal } from './components/AndroidSourceModal';
import { DashboardView } from './components/DashboardView';
import { OnboardingView } from './components/OnboardingView';
import { ProfileView } from './components/ProfileView';
import { ProgressView } from './components/ProgressView';
import { WorkoutExecutionView } from './components/WorkoutExecutionView';
import { WorkoutsView } from './components/WorkoutsView';
import { useFitPlannerStore } from './store/useFitPlannerStore';
import { AppTab, WorkoutPlanDay } from './types/fitness';

export default function App() {
  const {
    state,
    exercises,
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
  } = useFitPlannerStore();

  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [executionDay, setExecutionDay] = useState<WorkoutPlanDay | null>(null);
  const [androidModalOpen, setAndroidModalOpen] = useState(false);

  if (!state.onboardingComplete) {
    return <OnboardingView onComplete={completeOnboarding} />;
  }

  if (executionDay) {
    return (
      <WorkoutExecutionView
        planDay={executionDay}
        allExercises={exercises}
        profile={state.profile}
        onLogSet={recordSetLog}
        onCompleteSession={(session, cardioEntries) => {
          recordSession(session, cardioEntries);
          setExecutionDay(null);
          setActiveTab('progress');
        }}
        onExit={() => setExecutionDay(null)}
      />
    );
  }

  const jsDay = new Date().getDay();
  const todayMon1 = jsDay === 0 ? 7 : jsDay;
  const todayPlan =
    state.weeklyPlan.find((d) => d.dayOfWeek === todayMon1) ?? state.weeklyPlan[0];

  const navItems: { key: AppTab; label: string; icon: typeof Home }[] = [
    { key: 'home', label: 'Home', icon: Home },
    { key: 'workouts', label: 'Workouts', icon: Dumbbell },
    { key: 'progress', label: 'Progress', icon: Activity },
    { key: 'coach', label: 'AI Coach', icon: Sparkles },
    { key: 'profile', label: 'Profile', icon: User },
  ];

  return (
    <div className="min-h-screen bg-[#F6F7F9] dark:bg-[#0B0F14] text-slate-900 dark:text-slate-100 pb-20 md:pb-10">
      <header className="sticky top-0 z-30 h-14 bg-white/90 dark:bg-[#141A22]/90 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800">
        <div className="mx-auto max-w-7xl h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className="text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 cursor-pointer font-display"
          >
            FitPlanner AI
          </button>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
            {navItems.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveTab(item.key)}
                className={`whitespace-nowrap shrink-0 py-1 transition-colors cursor-pointer ${
                  activeTab === item.key
                    ? 'text-emerald-600 dark:text-emerald-400 font-semibold border-b-2 border-emerald-600 dark:border-emerald-400'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <button
            type="button"
            onClick={() => todayPlan && setExecutionDay(todayPlan)}
            disabled={!todayPlan}
            className="min-h-[38px] px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            Start Workout
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 sm:px-6 py-6 sm:py-8">
        {activeTab === 'home' && (
          <DashboardView
            profile={state.profile}
            weeklyPlan={state.weeklyPlan}
            sessions={state.sessions}
            measurements={state.measurements}
            progressions={state.progressions}
            onStartWorkout={(day) => setExecutionDay(day)}
            onNavigateTab={(tab) => setActiveTab(tab)}
          />
        )}

        {activeTab === 'workouts' && (
          <WorkoutsView
            exercises={exercises}
            weeklyPlan={state.weeklyPlan}
            progressions={state.progressions}
            lastEval={lastEval}
            onStartWorkout={(day) => setExecutionDay(day)}
            onRegeneratePlan={regenerateSmartPlan}
            onUpsertPlanDay={upsertPlanDay}
            onDeletePlanDay={deletePlanDay}
            onEvaluateProgression={evaluateProgression}
          />
        )}

        {activeTab === 'progress' && (
          <ProgressView
            profile={state.profile}
            measurements={state.measurements}
            weightHistory={state.weightHistory}
            sessions={state.sessions}
            setLogs={state.setLogs}
            progressions={state.progressions}
            plankRecords={state.plankRecords}
            cardioRecords={state.cardioRecords}
            milestones={state.milestones}
            progressPhotos={state.progressPhotos}
            personalGoals={state.personalGoals}
            onAddMeasurement={addBodyMeasurement}
            onLogCardio={logCardioRecord}
            onAddGoal={addPersonalGoal}
          />
        )}

        {activeTab === 'coach' && (
          <AiCoachView
            messages={state.coachMessages}
            busy={coachBusy}
            onlineCoachEnabled={state.onlineCoachEnabled}
            onToggleOnlineCoach={toggleOnlineCoach}
            onSendMessage={askCoach}
            onGenerateWeeklyPlan={generateAiWeeklyPlan}
          />
        )}

        {activeTab === 'profile' && (
          <ProfileView
            profile={state.profile}
            darkMode={state.darkMode}
            onlineCoachEnabled={state.onlineCoachEnabled}
            reminders={state.reminders}
            lastBackupAt={state.lastBackupAt}
            onToggleDarkMode={toggleDarkMode}
            onToggleOnlineCoach={toggleOnlineCoach}
            onUpdateProfile={updateProfile}
            onUpdateReminder={updateReminder}
            onExportBackup={exportBackupJson}
            onExportHistory={exportWorkoutHistoryJson}
            onRestoreBackup={restoreBackupJson}
            onOpenAndroidExplorer={() => setAndroidModalOpen(true)}
          />
        )}
      </main>

      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 dark:bg-[#141A22]/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 grid grid-cols-5 items-center">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setActiveTab(item.key)}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
                active
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] font-medium tracking-tight">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <AndroidSourceModal open={androidModalOpen} onClose={() => setAndroidModalOpen(false)} />
    </div>
  );
}
