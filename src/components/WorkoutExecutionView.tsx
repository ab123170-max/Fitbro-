import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronRight,
  Pause,
  Play,
  SkipForward,
  Timer,
  Volume2,
  X,
} from 'lucide-react';
import { cooldownGuidance, warmupGuidance } from '../engine/progressionEngine';
import { playFeedbackToneAndVibrate } from '../store/useFitPlannerStore';
import {
  CardioRecord,
  Exercise,
  ExerciseSetLog,
  UserProfile,
  WorkoutPlanDay,
  WorkoutSession,
} from '../types/fitness';

interface WorkoutExecutionViewProps {
  planDay: WorkoutPlanDay;
  allExercises: Exercise[];
  profile: UserProfile;
  onLogSet: (setLog: ExerciseSetLog) => void;
  onCompleteSession: (session: WorkoutSession, cardioEntries: CardioRecord[]) => void;
  onExit: () => void;
}

function formatClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const WorkoutExecutionView: React.FC<WorkoutExecutionViewProps> = ({
  planDay,
  allExercises,
  profile,
  onLogSet,
  onCompleteSession,
  onExit,
}) => {
  const queue = useMemo(() => {
    const mapped = planDay.exerciseIds
      .map((id) => allExercises.find((e) => e.id === id))
      .filter((e): e is Exercise => Boolean(e));
    return mapped.length > 0 ? mapped : allExercises.slice(0, 3);
  }, [planDay, allExercises]);

  const [sessionId] = useState(() => `sess-${Date.now()}`);
  const [startedAt] = useState(() => Date.now());
  const [isStarted, setIsStarted] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [completedSetsCurrent, setCompletedSetsCurrent] = useState(0);
  const [totalCompletedSets, setTotalCompletedSets] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [restSeconds, setRestSeconds] = useState(0);
  const [isResting, setIsResting] = useState(false);
  const [painReported, setPainReported] = useState(false);
  const [completedNames, setCompletedNames] = useState<string[]>([]);
  const [cardioLogs, setCardioLogs] = useState<CardioRecord[]>([]);

  const currentExercise = queue[currentIdx];
  const totalTargetSets = useMemo(
    () => Math.max(1, queue.reduce((sum, e) => sum + e.defaultSets, 0)),
    [queue]
  );

  useEffect(() => {
    if (!isStarted || isPaused) return;
    const timer = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
      setRestSeconds((prevRest) => {
        if (prevRest <= 0) return 0;
        if (prevRest === 1) {
          setIsResting(false);
          playFeedbackToneAndVibrate();
        }
        return prevRest - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isStarted, isPaused]);

  const finishAndSave = (
    finalSets = totalCompletedSets,
    finalNames = completedNames,
    finalCardio = cardioLogs
  ) => {
    const minutes = Math.max(1, Math.round(elapsedSeconds / 60));
    const avgMet =
      queue.reduce((acc, e) => acc + e.estimatedMet, 0) / Math.max(1, queue.length);
    const kcal = Math.max(12, Math.round(((avgMet * 3.5 * profile.weightKg) / 200) * minutes));

    playFeedbackToneAndVibrate();
    onCompleteSession(
      {
        id: sessionId,
        planTitle: planDay.title,
        category: planDay.category,
        startedAt,
        completedAt: Date.now(),
        durationMinutes: minutes,
        completedSets: finalSets,
        targetSets: totalTargetSets,
        caloriesBurnedEstimate: kcal,
        exercisesCompleted: finalNames,
        averageRpe: painReported ? 9 : 7,
        painReported,
      },
      finalCardio
    );
  };

  const handleCompleteSetOrExercise = () => {
    if (!currentExercise) return;
    playFeedbackToneAndVibrate();
    const nextSetCount = completedSetsCurrent + 1;
    const nextTotalSets = totalCompletedSets + 1;

    // Persist set & rep log immediately to device storage
    onLogSet({
      id: `set-${Date.now()}-${nextTotalSets}`,
      sessionId,
      exerciseId: currentExercise.id,
      exerciseName: currentExercise.name,
      setNumber: nextSetCount,
      targetRepsOrSeconds: currentExercise.defaultRepsOrSeconds,
      completedValue: currentExercise.isTimeBased
        ? Math.max(30, currentExercise.targetSeconds)
        : 10,
      isTimeBased: currentExercise.isTimeBased,
      cleanForm: !painReported,
      loggedAt: Date.now(),
    });

    setTotalCompletedSets(nextTotalSets);

    let updatedCardio = cardioLogs;
    if (currentExercise.category === 'CARDIO' && nextSetCount >= currentExercise.defaultSets) {
      const durSec = Math.max(60, currentExercise.targetSeconds * currentExercise.defaultSets);
      const kcal = Math.max(
        10,
        Math.round(((currentExercise.estimatedMet * 3.5 * profile.weightKg) / 200) * (durSec / 60))
      );
      updatedCardio = [
        {
          id: `cardio-${Date.now()}`,
          exerciseId: currentExercise.id,
          activityName: currentExercise.name,
          durationSeconds: durSec,
          caloriesEstimate: kcal,
          recordedAt: Date.now(),
        },
        ...cardioLogs,
      ];
      setCardioLogs(updatedCardio);
    }

    if (nextSetCount >= currentExercise.defaultSets) {
      const nextNames = Array.from(new Set([...completedNames, currentExercise.name]));
      setCompletedNames(nextNames);
      setIsResting(false);
      setRestSeconds(0);
      if (currentIdx < queue.length - 1) {
        setCurrentIdx((i) => i + 1);
        setCompletedSetsCurrent(0);
      } else {
        finishAndSave(nextTotalSets, nextNames, updatedCardio);
      }
    } else {
      setCompletedSetsCurrent(nextSetCount);
      setRestSeconds(currentExercise.restSeconds);
      setIsResting(true);
    }
  };

  const handleSkipExercise = () => {
    setIsResting(false);
    setRestSeconds(0);
    if (currentIdx < queue.length - 1) {
      setCurrentIdx((i) => i + 1);
      setCompletedSetsCurrent(0);
    } else {
      finishAndSave();
    }
  };

  const progressPct = Math.round(((currentIdx + (isStarted ? 0.5 : 0)) / queue.length) * 100);

  return (
    <div className="min-h-screen bg-[#F6F7F9] dark:bg-[#0B0F14] px-4 py-6 sm:px-8">
      <div className="mx-auto max-w-4xl space-y-5">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
              Live Workout · {planDay.category}
            </p>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">{planDay.title}</h1>
          </div>

          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-white dark:bg-[#141A22] border border-slate-200 dark:border-slate-800 px-3.5 py-2 flex items-center gap-2">
              <Timer className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span className="font-mono-num text-sm font-bold text-slate-900 dark:text-white">
                {formatClock(elapsedSeconds)}
              </span>
            </div>
            <button
              type="button"
              onClick={() => (totalCompletedSets > 0 ? finishAndSave() : onExit())}
              aria-label="Exit workout"
              className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#141A22] inline-flex items-center justify-center text-slate-600 dark:text-slate-300 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
          <div
            className="h-full bg-emerald-600 transition-all duration-300"
            style={{ width: `${Math.min(100, progressPct)}%` }}
          />
        </div>

        {!isStarted && (
          <div className="rounded-3xl bg-white dark:bg-[#141A22] border border-slate-200/80 dark:border-slate-800 p-6 space-y-3">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Recommended Warm-Up (3–5 min)</h2>
            <ul className="space-y-1.5 text-sm text-slate-600 dark:text-slate-300">
              {warmupGuidance(planDay.category).map((w, i) => (
                <li key={i}>· {w}</li>
              ))}
            </ul>
          </div>
        )}

        {currentExercise && (
          <div className="rounded-3xl bg-white dark:bg-[#141A22] border border-slate-200/80 dark:border-slate-800 overflow-hidden grid md:grid-cols-12">
            <div className="md:col-span-5 bg-slate-900 min-h-[220px] relative">
              <img
                src={currentExercise.imageUrl}
                alt={currentExercise.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute bottom-3 left-3 bg-black/70 backdrop-blur-sm text-white text-xs px-2.5 py-1 rounded-lg font-mono-num">
                Exercise {currentIdx + 1} / {queue.length}
              </div>
            </div>

            <div className="md:col-span-7 p-6 space-y-4">
              <div>
                <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                  {currentExercise.primaryMuscleGroup.replace('_', ' ')} · {currentExercise.difficulty}
                </p>
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white mt-0.5">
                  {currentExercise.name}
                </h2>
              </div>

              <div className="grid grid-cols-3 gap-3 py-3 border-y border-slate-100 dark:border-slate-800 text-center">
                <div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Target Sets</p>
                  <p className="text-lg font-bold font-mono-num text-slate-900 dark:text-white">
                    {currentExercise.defaultSets}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Target Volume</p>
                  <p className="text-sm sm:text-base font-bold font-mono-num text-slate-900 dark:text-white">
                    {currentExercise.defaultRepsOrSeconds}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Completed Sets</p>
                  <p className="text-lg font-bold font-mono-num text-emerald-600 dark:text-emerald-400">
                    {completedSetsCurrent} / {currentExercise.defaultSets}
                  </p>
                </div>
              </div>

              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                {currentExercise.instructions}
              </p>

              <p className="text-xs text-rose-600 dark:text-rose-400">
                <strong>Safety cue:</strong> {currentExercise.safetyPrecautions}
              </p>

              {isResting && (
                <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 p-4 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <Volume2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                    <div>
                      <p className="text-xs font-medium text-emerald-700 dark:text-emerald-300">Rest Timer Active</p>
                      <p className="text-xl font-bold font-mono-num text-slate-900 dark:text-white">
                        {formatClock(restSeconds)}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setIsResting(false);
                      setRestSeconds(0);
                    }}
                    className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-white dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white cursor-pointer"
                  >
                    End Rest
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        <label className="rounded-2xl bg-white dark:bg-[#141A22] border border-slate-200/80 dark:border-slate-800 p-4 flex items-center gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={painReported}
            onChange={(e) => setPainReported(e.target.checked)}
            className="accent-rose-600 w-4 h-4 shrink-0"
          />
          <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
          <span className="text-xs sm:text-sm text-slate-700 dark:text-slate-300">
            Flag joint pain or discomfort (every completed set is saved immediately to device storage)
          </span>
        </label>

        <div className="rounded-3xl bg-white dark:bg-[#141A22] border border-slate-200/80 dark:border-slate-800 p-5 space-y-3">
          {!isStarted ? (
            <button
              type="button"
              onClick={() => {
                setIsStarted(true);
                playFeedbackToneAndVibrate();
              }}
              className="w-full min-h-[52px] rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              START WORKOUT
            </button>
          ) : (
            <div className="grid sm:grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() => setIsPaused((p) => !p)}
                className="min-h-[48px] rounded-2xl border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 font-semibold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                {isPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                {isPaused ? 'RESUME' : 'PAUSE'}
              </button>

              <button
                type="button"
                onClick={handleSkipExercise}
                className="min-h-[48px] rounded-2xl border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 font-semibold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <SkipForward className="w-4 h-4" />
                SKIP
              </button>

              <button
                type="button"
                onClick={handleCompleteSetOrExercise}
                className="min-h-[48px] rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                {currentExercise && completedSetsCurrent + 1 >= currentExercise.defaultSets
                  ? 'COMPLETE EXERCISE'
                  : 'COMPLETE SET'}
              </button>
            </div>
          )}

          {totalCompletedSets > 0 && (
            <button
              type="button"
              onClick={() => finishAndSave()}
              className="w-full min-h-[44px] rounded-xl text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 inline-flex items-center justify-center gap-1 cursor-pointer"
            >
              Finish &amp; Save Workout Session ({totalCompletedSets} sets saved)
              <ChevronRight className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="rounded-3xl bg-white dark:bg-[#141A22] border border-slate-200/80 dark:border-slate-800 p-5 space-y-2">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">Cooldown Recommendations</h3>
          <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-300">
            {cooldownGuidance().map((c, i) => (
              <li key={i}>· {c}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};
