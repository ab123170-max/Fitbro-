import React, { useMemo, useState } from 'react';
import { Camera, CheckCircle2, Info, Plus, Scale } from 'lucide-react';
import { stagesForTrack } from '../engine/progressionEngine';
import {
  BodyMeasurement,
  CalisthenicsProgress,
  CardioRecord,
  ExerciseSetLog,
  FitnessMilestone,
  PersonalFitnessGoal,
  PlankRecord,
  ProgressPhotoMeta,
  UserProfile,
  WeightHistoryEntry,
  WorkoutSession,
} from '../types/fitness';

interface ProgressViewProps {
  profile: UserProfile;
  measurements: BodyMeasurement[];
  weightHistory: WeightHistoryEntry[];
  sessions: WorkoutSession[];
  setLogs: ExerciseSetLog[];
  progressions: CalisthenicsProgress[];
  plankRecords: PlankRecord[];
  cardioRecords: CardioRecord[];
  milestones: FitnessMilestone[];
  progressPhotos: ProgressPhotoMeta[];
  personalGoals: PersonalFitnessGoal[];
  onAddMeasurement: (entry: Omit<BodyMeasurement, 'id' | 'recordedAt'>) => void;
  onLogCardio: (record: Omit<CardioRecord, 'id' | 'recordedAt'>) => void;
  onAddGoal: (goal: Omit<PersonalFitnessGoal, 'id' | 'createdAt'>) => void;
}

export const ProgressView: React.FC<ProgressViewProps> = ({
  profile,
  measurements,
  weightHistory,
  sessions,
  setLogs,
  progressions,
  plankRecords,
  cardioRecords,
  milestones,
  progressPhotos,
  personalGoals,
  onAddMeasurement,
  onLogCardio,
  onAddGoal,
}) => {
  const [reportPeriod, setReportPeriod] = useState<'weekly' | 'monthly'>('weekly');
  const latest = measurements[0];
  const currentWeight = weightHistory[0]?.weightKg ?? latest?.weightKg ?? profile.weightKg;
  const currentHeight = latest?.heightCm ?? profile.heightCm;
  const bmi = currentWeight / Math.pow(currentHeight / 100, 2);

  const [weightInput, setWeightInput] = useState(String(currentWeight));
  const [waistInput, setWaistInput] = useState(latest?.waistCm ? String(latest.waistCm) : '');
  const [chestInput, setChestInput] = useState(latest?.chestCm ? String(latest.chestCm) : '');
  const [armInput, setArmInput] = useState(latest?.armCm ? String(latest.armCm) : '');
  const [thighInput, setThighInput] = useState(latest?.thighCm ? String(latest.thighCm) : '');
  const [photoDataUrl, setPhotoDataUrl] = useState<string | undefined>(undefined);

  const [cardioName, setCardioName] = useState('Brisk Power Walking');
  const [cardioDurationInput, setCardioDurationInput] = useState('20');
  const [cardioDistance, setCardioDistance] = useState('');
  const [goalTitle, setGoalTitle] = useState('');
  const [goalTarget, setGoalTarget] = useState('30');
  const [goalUnit, setGoalUnit] = useState('reps');

  const weekMs = 7 * 24 * 60 * 60 * 1000;
  const monthMs = 30 * 24 * 60 * 60 * 1000;

  const weeklyWeightChange = useMemo(() => {
    const baseline =
      weightHistory.find((w) => Date.now() - w.recordedAt >= weekMs * 0.5) ??
      weightHistory[weightHistory.length - 1];
    return baseline ? currentWeight - baseline.weightKg : 0;
  }, [weightHistory, currentWeight, weekMs]);

  const monthlyWeightChange = useMemo(() => {
    const baseline =
      weightHistory.find((w) => Date.now() - w.recordedAt >= monthMs * 0.5) ??
      weightHistory[weightHistory.length - 1];
    return baseline ? currentWeight - baseline.weightKg : 0;
  }, [weightHistory, currentWeight, monthMs]);

  const periodCutoff = Date.now() - (reportPeriod === 'weekly' ? weekMs : monthMs);
  const periodSessions = useMemo(
    () => sessions.filter((s) => s.completedAt >= periodCutoff),
    [sessions, periodCutoff]
  );

  const totalTrainingMinutes = periodSessions.reduce((acc, s) => acc + s.durationMinutes, 0);
  const cardioMinutes = periodSessions
    .filter((s) => s.category === 'CARDIO')
    .reduce((acc, s) => acc + s.durationMinutes, 0);
  const strengthSets = periodSessions
    .filter((s) => s.category === 'CALISTHENICS' || s.category === 'STRENGTH')
    .reduce((acc, s) => acc + s.completedSets, 0);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveMeasurement = (e: React.FormEvent) => {
    e.preventDefault();
    onAddMeasurement({
      weightKg: Number(weightInput) || currentWeight,
      heightCm: currentHeight,
      waistCm: waistInput ? Number(waistInput) : undefined,
      chestCm: chestInput ? Number(chestInput) : undefined,
      armCm: armInput ? Number(armInput) : undefined,
      thighCm: thighInput ? Number(thighInput) : undefined,
      photoDataUrl,
    });
    setPhotoDataUrl(undefined);
  };

  const handleSaveCardio = (e: React.FormEvent) => {
    e.preventDefault();
    const mins = Math.max(1, Number(cardioDurationInput) || 20);
    const kcal = Math.round(((6.0 * 3.5 * currentWeight) / 200) * mins);
    onLogCardio({
      exerciseId: 'car_custom',
      activityName: cardioName.trim() || 'Cardio',
      durationSeconds: mins * 60,
      distanceKm: cardioDistance ? Number(cardioDistance) : undefined,
      caloriesEstimate: kcal,
    });
    setCardioDistance('');
  };

  const handleSaveGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!goalTitle.trim()) return;
    onAddGoal({
      goalType: profile.primaryGoal,
      title: goalTitle.trim(),
      targetValue: Number(goalTarget) || 30,
      currentValue: 0,
      unit: goalUnit.trim() || 'units',
      isActive: true,
    });
    setGoalTitle('');
  };

  const orderedWeights = useMemo(() => {
    const list = [...weightHistory].reverse().map((w) => w.weightKg);
    return list.length >= 2 ? list : [currentWeight, currentWeight];
  }, [weightHistory, currentWeight]);

  const minW = Math.min(...orderedWeights) - 1.5;
  const maxW = Math.max(...orderedWeights) + 1.5;
  const rangeW = Math.max(1, maxW - minW);

  const chartPoints = orderedWeights
    .map((w, idx) => {
      const x = (idx / Math.max(1, orderedWeights.length - 1)) * 300;
      const y = 90 - ((w - minW) / rangeW) * 76;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const last7DaysBars = useMemo(() => {
    const bars: { label: string; minutes: number }[] = [];
    for (let offset = 6; offset >= 0; offset--) {
      const d = new Date();
      d.setDate(d.getDate() - offset);
      const start = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
      const end = start + 24 * 60 * 60 * 1000;
      const mins = sessions
        .filter((s) => s.completedAt >= start && s.completedAt < end)
        .reduce((sum, s) => sum + s.durationMinutes, 0);
      bars.push({
        label: d.toLocaleDateString('en-US', { weekday: 'short' }),
        minutes: mins,
      });
    }
    return bars;
  }, [sessions]);

  const maxBarMin = Math.max(30, ...last7DaysBars.map((b) => b.minutes));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Body Progress &amp; Local Records</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            All measurements, weight history, sets, cardio, plank holds, goals, and milestones are saved locally.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-900 w-fit">
          {(['weekly', 'monthly'] as const).map((period) => (
            <button
              key={period}
              type="button"
              onClick={() => setReportPeriod(period)}
              className={`min-h-[38px] px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                reportPeriod === period
                  ? 'bg-white dark:bg-[#141A22] text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {period === 'weekly' ? 'Weekly Report' : 'Monthly Report'}
            </button>
          ))}
        </div>
      </div>

      {/* Analytics KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white dark:bg-[#141A22] border border-slate-200/80 dark:border-slate-800 p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Workout Frequency</p>
          <p className="text-2xl font-bold font-mono-num text-slate-900 dark:text-white mt-2">
            {periodSessions.length} <span className="text-sm font-normal text-slate-500">sessions</span>
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            <span className="font-mono-num">{setLogs.length}</span> set logs stored
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#141A22] border border-slate-200/80 dark:border-slate-800 p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Training Time</p>
          <p className="text-2xl font-bold font-mono-num text-slate-900 dark:text-white mt-2">
            {totalTrainingMinutes} <span className="text-sm font-normal text-slate-500">min</span>
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Cardio share: <span className="font-mono-num">{cardioMinutes} min</span>
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#141A22] border border-slate-200/80 dark:border-slate-800 p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Strength Sets Logged</p>
          <p className="text-2xl font-bold font-mono-num text-slate-900 dark:text-white mt-2">{strengthSets}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Plank records: <span className="font-mono-num">{plankRecords.length}</span> · Cardio:{' '}
            <span className="font-mono-num">{cardioRecords.length}</span>
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#141A22] border border-slate-200/80 dark:border-slate-800 p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">BMI Estimate</p>
          <p className="text-2xl font-bold font-mono-num text-slate-900 dark:text-white mt-2">{bmi.toFixed(1)}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            7d: <span className="font-mono-num">{weeklyWeightChange >= 0 ? '+' : ''}{weeklyWeightChange.toFixed(1)} kg</span> · 30d:{' '}
            <span className="font-mono-num">{monthlyWeightChange >= 0 ? '+' : ''}{monthlyWeightChange.toFixed(1)} kg</span>
          </p>
        </div>
      </div>

      {/* BMI Limitation Notice */}
      <div className="rounded-2xl bg-white dark:bg-[#141A22] border border-slate-200/80 dark:border-slate-800 p-4 flex items-start gap-3 text-xs text-slate-600 dark:text-slate-300">
        <Info className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
        <span>
          <strong>BMI Limitations:</strong> BMI is a broad weight-to-height ratio and does not distinguish lean muscle mass from body fat, frame size, or hydration fluctuations. Combine BMI with waist circumference and strength performance trends.
        </span>
      </div>

      {/* Charts Grid */}
      <div className="grid lg:grid-cols-2 gap-5">
        <div className="rounded-3xl bg-white dark:bg-[#141A22] border border-slate-200/80 dark:border-slate-800 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Weight History Trajectory</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Current: <span className="font-mono-num">{currentWeight.toFixed(1)} kg</span> ·{' '}
                <span className="font-mono-num">{weightHistory.length}</span> entries logged
              </p>
            </div>
            <Scale className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>

          <svg viewBox="0 0 300 100" className="w-full h-36 overflow-visible">
            <polyline
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="text-emerald-600 dark:text-emerald-400"
              points={chartPoints}
            />
            {orderedWeights.map((w, idx) => {
              const x = (idx / Math.max(1, orderedWeights.length - 1)) * 300;
              const y = 90 - ((w - minW) / rangeW) * 76;
              return <circle key={idx} cx={x} cy={y} r="4" className="fill-emerald-600 dark:fill-emerald-400" />;
            })}
          </svg>
        </div>

        <div className="rounded-3xl bg-white dark:bg-[#141A22] border border-slate-200/80 dark:border-slate-800 p-6 space-y-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">7-Day Activity Duration</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">Daily minutes trained across the past week</p>
          </div>
          <div className="grid grid-cols-7 gap-2 items-end h-36 pt-4">
            {last7DaysBars.map((b, i) => {
              const pct = Math.max(6, Math.round((b.minutes / maxBarMin) * 100));
              return (
                <div key={i} className="flex flex-col items-center justify-end h-full gap-1.5">
                  <span className="text-[10px] font-mono-num text-slate-500">{b.minutes}m</span>
                  <div className="w-full max-w-[32px] flex-1 flex items-end">
                    <div
                      className={`w-full rounded-t-lg transition-all ${
                        b.minutes > 0 ? 'bg-emerald-600 dark:bg-emerald-500' : 'bg-slate-200 dark:bg-slate-800'
                      }`}
                      style={{ height: `${pct}%` }}
                    />
                  </div>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">{b.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Measurements & Cardio Logger */}
      <div className="grid lg:grid-cols-12 gap-5">
        <form
          onSubmit={handleSaveMeasurement}
          className="lg:col-span-7 rounded-3xl bg-white dark:bg-[#141A22] border border-slate-200/80 dark:border-slate-800 p-6 space-y-4"
        >
          <h2 className="text-base font-bold text-slate-900 dark:text-white">Log Body Measurements &amp; Photo</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <label className="block">
              <span className="text-xs text-slate-500">Weight (kg)</span>
              <input
                type="number"
                step="0.1"
                value={weightInput}
                onChange={(e) => setWeightInput(e.target.value)}
                required
                className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm font-mono-num"
              />
            </label>
            <label className="block">
              <span className="text-xs text-slate-500">Waist (cm)</span>
              <input
                type="number"
                step="0.1"
                placeholder="Optional"
                value={waistInput}
                onChange={(e) => setWaistInput(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm font-mono-num"
              />
            </label>
            <label className="block">
              <span className="text-xs text-slate-500">Chest (cm)</span>
              <input
                type="number"
                step="0.1"
                placeholder="Optional"
                value={chestInput}
                onChange={(e) => setChestInput(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm font-mono-num"
              />
            </label>
            <label className="block">
              <span className="text-xs text-slate-500">Arm (cm)</span>
              <input
                type="number"
                step="0.1"
                placeholder="Optional"
                value={armInput}
                onChange={(e) => setArmInput(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm font-mono-num"
              />
            </label>
            <label className="block">
              <span className="text-xs text-slate-500">Thigh (cm)</span>
              <input
                type="number"
                step="0.1"
                placeholder="Optional"
                value={thighInput}
                onChange={(e) => setThighInput(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm font-mono-num"
              />
            </label>

            <label className="flex flex-col justify-end">
              <span className="min-h-[38px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center justify-center gap-1.5 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800">
                <Camera className="w-4 h-4" />
                {photoDataUrl ? 'Photo Ready' : 'Progress Photo'}
              </span>
              <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
            </label>
          </div>

          <button
            type="submit"
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Save Measurement Entry
          </button>
        </form>

        <form
          onSubmit={handleSaveCardio}
          className="lg:col-span-5 rounded-3xl bg-white dark:bg-[#141A22] border border-slate-200/80 dark:border-slate-800 p-6 space-y-4"
        >
          <h2 className="text-base font-bold text-slate-900 dark:text-white">Log Cardio Record</h2>
          <div className="space-y-3">
            <label className="block">
              <span className="text-xs text-slate-500">Activity</span>
              <input
                type="text"
                value={cardioName}
                onChange={(e) => setCardioName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm"
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="text-xs text-slate-500">Duration (min)</span>
                <input
                  type="number"
                  min={1}
                  value={cardioDurationInput}
                  onChange={(e) => setCardioDurationInput(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm font-mono-num"
                />
              </label>
              <label className="block">
                <span className="text-xs text-slate-500">Distance (km, opt.)</span>
                <input
                  type="number"
                  step="0.1"
                  placeholder="Optional"
                  value={cardioDistance}
                  onChange={(e) => setCardioDistance(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm font-mono-num"
                />
              </label>
            </div>
          </div>
          <button
            type="submit"
            className="min-h-[44px] w-full px-5 py-2.5 rounded-xl bg-slate-900 dark:bg-emerald-600 text-white text-sm font-semibold cursor-pointer"
          >
            Save Cardio Record
          </button>

          {cardioRecords.length > 0 && (
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1">
              {cardioRecords.slice(0, 3).map((c) => (
                <p key={c.id} className="text-xs text-slate-600 dark:text-slate-300 font-mono-num">
                  · {c.activityName}: {Math.round(c.durationSeconds / 60)}m ({c.caloriesEstimate} kcal)
                </p>
              ))}
            </div>
          )}
        </form>
      </div>

      {/* Personal Fitness Goals + Milestones */}
      <div className="grid lg:grid-cols-12 gap-5">
        <form
          onSubmit={handleSaveGoal}
          className="lg:col-span-6 rounded-3xl bg-white dark:bg-[#141A22] border border-slate-200/80 dark:border-slate-800 p-6 space-y-4"
        >
          <h2 className="text-base font-bold text-slate-900 dark:text-white">Personal Fitness Goals</h2>
          <div className="space-y-2">
            {personalGoals.map((g) => (
              <div
                key={g.id}
                className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-800 text-sm"
              >
                <span className="font-medium text-slate-900 dark:text-white">{g.title}</span>
                <span className="font-mono-num text-xs text-emerald-600 dark:text-emerald-400">
                  Target: {g.targetValue} {g.unit}
                </span>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-3 gap-2">
            <input
              type="text"
              placeholder="Goal title (e.g. 10 Chin-Ups)"
              value={goalTitle}
              onChange={(e) => setGoalTitle(e.target.value)}
              className="col-span-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs"
            />
            <div className="flex gap-1">
              <input
                type="number"
                value={goalTarget}
                onChange={(e) => setGoalTarget(e.target.value)}
                className="w-16 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2 py-2 text-xs font-mono-num"
              />
              <input
                type="text"
                value={goalUnit}
                onChange={(e) => setGoalUnit(e.target.value)}
                className="w-16 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2 py-2 text-xs"
              />
            </div>
          </div>
          <button
            type="submit"
            className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer"
          >
            Add Personal Goal
          </button>
        </form>

        <div className="lg:col-span-6 rounded-3xl bg-white dark:bg-[#141A22] border border-slate-200/80 dark:border-slate-800 p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">Strength &amp; Fitness Milestones</h2>
          <div className="space-y-3">
            {progressions.map((p) => {
              const stages = stagesForTrack(p.trackKey);
              const stage = stages[Math.min(p.currentStageIndex, stages.length - 1)];
              const pct = Math.round(((stage.index + 1) / stages.length) * 100);
              return (
                <div key={p.trackKey} className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {p.trackKey.replace('_', '-')}: {stage.name}
                    </span>
                    <span className="font-mono-num text-emerald-600 dark:text-emerald-400">
                      Stage {stage.index + 1}/{stages.length}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div className="h-full bg-emerald-600 rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
            {milestones.map((m) => (
              <div key={m.id} className="flex items-center gap-2 text-xs">
                <CheckCircle2
                  className={`w-4 h-4 shrink-0 ${
                    m.achieved ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-300 dark:text-slate-700'
                  }`}
                />
                <span className={m.achieved ? 'text-slate-900 dark:text-white font-medium' : 'text-slate-500'}>
                  {m.title} — {m.description}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Progress Photos Gallery */}
      {progressPhotos.length > 0 && (
        <div className="rounded-3xl bg-white dark:bg-[#141A22] border border-slate-200/80 dark:border-slate-800 p-6 space-y-3">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Progress Photographs (Private Local Storage)
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {progressPhotos.map((ph) => (
              <div key={ph.id} className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800">
                {ph.previewDataUrl && (
                  <img src={ph.previewDataUrl} alt={ph.fileName} className="w-full h-40 object-cover" />
                )}
                <div className="p-2 text-[11px] font-mono-num text-slate-600 dark:text-slate-300">
                  <div className="flex justify-between">
                    <span>{new Date(ph.capturedAt).toLocaleDateString()}</span>
                    <span>{ph.weightKgAtCapture ? `${ph.weightKgAtCapture.toFixed(1)} kg` : ''}</span>
                  </div>
                  <p className="text-[10px] text-slate-400 truncate mt-0.5">{ph.internalPath}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
