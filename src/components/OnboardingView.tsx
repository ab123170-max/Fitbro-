import React, { useState } from 'react';
import { HERO_IMAGE } from '../data/exercises';
import { DAY_SHORT } from '../engine/progressionEngine';
import { EquipmentType, ExperienceLevel, FitnessGoal, UserProfile } from '../types/fitness';

interface OnboardingViewProps {
  onComplete: (profile: UserProfile) => void;
}

const GOALS: { value: FitnessGoal; label: string; detail: string }[] = [
  { value: 'LOSE_FAT', label: 'Lose Body Fat', detail: 'Caloric output & lean preservation' },
  { value: 'BUILD_MUSCLE', label: 'Build Muscle', detail: 'Hypertrophy & structured volume' },
  { value: 'STRENGTH', label: 'Improve Strength', detail: 'Compound force & control' },
  { value: 'CALISTHENICS', label: 'Master Calisthenics', detail: 'Push-ups, chin-ups & planks' },
  { value: 'ENDURANCE', label: 'Cardio Endurance', detail: 'Aerobic pacing & stamina' },
  { value: 'FLEXIBILITY', label: 'Develop Flexibility', detail: 'Mobility & joint recovery' },
];

const EQUIPMENT_OPTIONS: { value: EquipmentType; label: string }[] = [
  { value: 'NONE', label: 'No Equipment' },
  { value: 'MAT', label: 'Exercise Mat' },
  { value: 'PULL_UP_BAR', label: 'Pull-up Bar' },
  { value: 'DIP_BARS', label: 'Dip Bars' },
  { value: 'DUMBBELLS', label: 'Dumbbells' },
  { value: 'RESISTANCE_BAND', label: 'Resistance Band' },
  { value: 'JUMP_ROPE', label: 'Jump Rope' },
  { value: 'BIKE', label: 'Bicycle / Stationary Bike' },
];

export const OnboardingView: React.FC<OnboardingViewProps> = ({ onComplete }) => {
  const [name, setName] = useState('Alex');
  const [age, setAge] = useState('28');
  const [gender, setGender] = useState('');
  const [heightCm, setHeightCm] = useState('175');
  const [weightKg, setWeightKg] = useState('74');
  const [experience, setExperience] = useState<ExperienceLevel>('BEGINNER');
  const [goal, setGoal] = useState<FitnessGoal>('CALISTHENICS');
  const [equipment, setEquipment] = useState<EquipmentType[]>(['NONE', 'MAT', 'PULL_UP_BAR']);
  const [workoutDays, setWorkoutDays] = useState<number[]>([1, 3, 5, 6]);
  const [dailyMinutes, setDailyMinutes] = useState(30);

  const toggleEquipment = (item: EquipmentType) => {
    setEquipment((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
  };

  const toggleDay = (day: number) => {
    setWorkoutDays((prev) => {
      if (prev.includes(day)) {
        return prev.length > 1 ? prev.filter((d) => d !== day) : prev;
      }
      return [...prev, day].sort((a, b) => a - b);
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onComplete({
      name: name.trim() || 'Athlete',
      age: Math.max(13, Math.min(100, Number(age) || 28)),
      gender: gender.trim() || undefined,
      heightCm: Math.max(110, Math.min(240, Number(heightCm) || 175)),
      weightKg: Math.max(35, Math.min(280, Number(weightKg) || 74)),
      experienceLevel: experience,
      primaryGoal: goal,
      availableEquipment: equipment.length ? equipment : ['NONE'],
      workoutDays,
      dailyMinutes,
      updatedAt: Date.now(),
    });
  };

  return (
    <div className="min-h-screen bg-[#F6F7F9] dark:bg-[#0B0F14] px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-5xl grid gap-8 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-5 rounded-3xl overflow-hidden bg-white dark:bg-[#141A22] border border-slate-200/80 dark:border-slate-800 flex flex-col">
          <div className="relative h-64 lg:h-80 overflow-hidden bg-slate-900">
            <img
              src={HERO_IMAGE}
              alt="Calisthenics training setup"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent flex flex-col justify-end p-6">
              <p className="text-xs font-medium text-emerald-300">FitPlanner AI · Personal Coaching</p>
              <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight mt-1 text-balance">
                Train smarter, stay consistent, progress safely
              </h1>
            </div>
          </div>

          <div className="p-6 space-y-4 flex-1 flex flex-col justify-between">
            <div className="space-y-3 text-sm text-slate-600 dark:text-slate-300">
              <p>
                Every workout plan adapts to your schedule, available equipment, and verified exercise form—operating seamlessly offline without requiring an account.
              </p>
              <ul className="space-y-2 text-slate-700 dark:text-slate-300">
                <li>01. Anti-overtraining weekly muscle rotation</li>
                <li>02. Form-gated chin-up, push-up &amp; plank progressions</li>
                <li>03. Native Android Kotlin + Jetpack Compose project included</li>
              </ul>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400 border-t border-slate-200 dark:border-slate-800 pt-4">
              Safety note: Never exercise through sharp joint pain. Consult a healthcare professional if you have an injury or medical condition.
            </p>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 rounded-3xl bg-white dark:bg-[#141A22] border border-slate-200/80 dark:border-slate-800 p-6 sm:p-8 space-y-6"
        >
          <div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Personalize Your Profile</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              You can update any detail or regenerate your weekly schedule anytime.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Name</span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="mt-1.5 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Age</span>
                <input
                  type="number"
                  min={13}
                  max={100}
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 text-sm font-mono-num text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Gender (Optional)</span>
                <input
                  type="text"
                  placeholder="Optional"
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </label>
            </div>
            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Height (cm)</span>
              <input
                type="number"
                min={110}
                max={240}
                value={heightCm}
                onChange={(e) => setHeightCm(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 text-sm font-mono-num text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Weight (kg)</span>
              <input
                type="number"
                min={35}
                max={280}
                step="0.1"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 text-sm font-mono-num text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </label>
          </div>

          <div>
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300 block mb-2">Fitness Experience</span>
            <div className="grid grid-cols-3 gap-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-900">
              {(['BEGINNER', 'INTERMEDIATE', 'ADVANCED'] as ExperienceLevel[]).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setExperience(lvl)}
                  className={`min-h-[44px] rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                    experience === lvl
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {lvl.charAt(0) + lvl.slice(1).toLowerCase()}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300 block mb-2">Primary Fitness Goal</span>
            <div className="grid sm:grid-cols-2 gap-2">
              {GOALS.map((g) => (
                <button
                  key={g.value}
                  type="button"
                  onClick={() => setGoal(g.value)}
                  className={`min-h-[48px] text-left rounded-xl border px-3.5 py-2.5 transition-colors ${
                    goal === g.value
                      ? 'border-emerald-600 bg-emerald-50/70 dark:bg-emerald-950/40 text-slate-900 dark:text-white'
                      : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300'
                  }`}
                >
                  <div className="text-sm font-semibold">{g.label}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">{g.detail}</div>
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300 block mb-2">Available Equipment</span>
            <div className="flex flex-wrap gap-2">
              {EQUIPMENT_OPTIONS.map((eq) => {
                const active = equipment.includes(eq.value);
                return (
                  <button
                    key={eq.value}
                    type="button"
                    onClick={() => toggleEquipment(eq.value)}
                    className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-slate-900 dark:bg-emerald-600 text-white border-transparent'
                        : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {eq.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4 items-end">
            <div>
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300 block mb-2">Workout Days</span>
              <div className="flex flex-wrap gap-1.5">
                {[1, 2, 3, 4, 5, 6, 7].map((d) => {
                  const active = workoutDays.includes(d);
                  return (
                    <button
                      key={d}
                      type="button"
                      onClick={() => toggleDay(d)}
                      className={`min-h-[44px] min-w-[44px] rounded-xl text-xs font-semibold transition-colors ${
                        active
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {DAY_SHORT[d]}
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="block">
              <div className="flex justify-between text-xs font-medium text-slate-600 dark:text-slate-300">
                <span>Daily Workout Time</span>
                <span className="font-mono-num text-emerald-600 dark:text-emerald-400">{dailyMinutes} min</span>
              </div>
              <input
                type="range"
                min={15}
                max={75}
                step={5}
                value={dailyMinutes}
                onChange={(e) => setDailyMinutes(Number(e.target.value))}
                className="mt-3 w-full accent-emerald-600"
              />
            </label>
          </div>

          <button
            type="submit"
            className="w-full min-h-[48px] rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm transition-colors cursor-pointer"
          >
            Save Profile &amp; Generate Smart Weekly Plan
          </button>
        </form>
      </div>
    </div>
  );
};
