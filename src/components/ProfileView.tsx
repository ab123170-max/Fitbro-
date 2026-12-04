import React, { useState } from 'react';
import {
  Bell,
  Code2,
  Download,
  Lock,
  Moon,
  ShieldAlert,
  Sun,
  Upload,
} from 'lucide-react';
import { DAY_SHORT } from '../engine/progressionEngine';
import {
  ExperienceLevel,
  FitnessGoal,
  ReminderPreference,
  UserProfile,
} from '../types/fitness';

interface ProfileViewProps {
  profile: UserProfile;
  darkMode: boolean;
  onlineCoachEnabled: boolean;
  reminders: ReminderPreference[];
  lastBackupAt: number | null;
  onToggleDarkMode: (enabled: boolean) => void;
  onToggleOnlineCoach: (enabled: boolean) => void;
  onUpdateProfile: (profile: UserProfile, regeneratePlan: boolean) => void;
  onUpdateReminder: (key: string, patch: Partial<ReminderPreference>) => void;
  onExportBackup: () => string;
  onExportHistory: () => string;
  onRestoreBackup: (json: string) => boolean;
  onOpenAndroidExplorer: () => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  profile,
  darkMode,
  onlineCoachEnabled,
  reminders,
  lastBackupAt,
  onToggleDarkMode,
  onToggleOnlineCoach,
  onUpdateProfile,
  onUpdateReminder,
  onExportBackup,
  onExportHistory,
  onRestoreBackup,
  onOpenAndroidExplorer,
}) => {
  const [name, setName] = useState(profile.name);
  const [heightCm, setHeightCm] = useState(String(profile.heightCm));
  const [weightKg, setWeightKg] = useState(String(profile.weightKg));
  const [goal, setGoal] = useState<FitnessGoal>(profile.primaryGoal);
  const [experience, setExperience] = useState<ExperienceLevel>(profile.experienceLevel);
  const [dailyMinutes, setDailyMinutes] = useState(profile.dailyMinutes);
  const [workoutDays, setWorkoutDays] = useState<number[]>(profile.workoutDays);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const handleSaveProfile = (regenerate: boolean) => {
    onUpdateProfile(
      {
        ...profile,
        name: name.trim() || 'Athlete',
        heightCm: Number(heightCm) || profile.heightCm,
        weightKg: Number(weightKg) || profile.weightKg,
        primaryGoal: goal,
        experienceLevel: experience,
        dailyMinutes,
        workoutDays,
        updatedAt: Date.now(),
      },
      regenerate
    );
    setStatusMessage(regenerate ? 'Profile saved and weekly schedule updated.' : 'Profile updated locally.');
  };

  const triggerDownload = (content: string, filename: string) => {
    const blob = new Blob([content], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadFullBackup = () => {
    const json = onExportBackup();
    triggerDownload(json, `fitplanner-personal-backup-${new Date().toISOString().slice(0, 10)}.json`);
    setStatusMessage('Full personal fitness data exported to JSON.');
  };

  const handleDownloadWorkoutHistory = () => {
    const json = onExportHistory();
    triggerDownload(json, `fitplanner-workout-history-${new Date().toISOString().slice(0, 10)}.json`);
    setStatusMessage('Workout history exported to JSON.');
  };

  const handleRestoreFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const ok = onRestoreBackup(reader.result);
        setStatusMessage(ok ? 'Fitness records restored to local storage.' : 'Invalid backup JSON format.');
      }
    };
    reader.readAsText(file);
  };

  const handleTestReminder = async (rem: ReminderPreference) => {
    if ('Notification' in window) {
      const perm = await Notification.requestPermission();
      if (perm === 'granted') {
        new Notification(rem.title, { body: rem.message });
        setStatusMessage(`Notification sent for "${rem.title}".`);
        return;
      }
    }
    setStatusMessage(`Reminder "${rem.title}" saved for ${rem.timeHHMM}.`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Profile, Device Storage &amp; Export</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Exclusive local device storage with zero cloud sync, JSON backup/restore, and Android Kotlin source export.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onToggleDarkMode(!darkMode)}
          className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#141A22] text-sm font-medium inline-flex items-center gap-2 cursor-pointer w-fit"
        >
          {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-600" />}
          {darkMode ? 'Light Mode' : 'Dark Mode'}
        </button>
      </div>

      {statusMessage && (
        <div className="rounded-2xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-3 text-sm text-emerald-900 dark:text-emerald-200">
          {statusMessage}
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 rounded-3xl bg-white dark:bg-[#141A22] border border-slate-200/80 dark:border-slate-800 p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">Personal Training Profile</h2>
          <div className="grid sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs text-slate-500">Name</span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm"
              />
            </label>
            <label className="block">
              <span className="text-xs text-slate-500">Primary Goal</span>
              <select
                value={goal}
                onChange={(e) => setGoal(e.target.value as FitnessGoal)}
                className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm"
              >
                <option value="LOSE_FAT">Lose Body Fat</option>
                <option value="BUILD_MUSCLE">Build Muscle</option>
                <option value="STRENGTH">Improve Strength</option>
                <option value="CALISTHENICS">Master Calisthenics</option>
                <option value="ENDURANCE">Cardio Endurance</option>
                <option value="FLEXIBILITY">Develop Flexibility</option>
              </select>
            </label>
            <label className="block">
              <span className="text-xs text-slate-500">Height (cm)</span>
              <input
                type="number"
                value={heightCm}
                onChange={(e) => setHeightCm(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm font-mono-num"
              />
            </label>
            <label className="block">
              <span className="text-xs text-slate-500">Weight (kg)</span>
              <input
                type="number"
                step="0.1"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm font-mono-num"
              />
            </label>
            <label className="block">
              <span className="text-xs text-slate-500">Experience Level</span>
              <select
                value={experience}
                onChange={(e) => setExperience(e.target.value as ExperienceLevel)}
                className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm"
              >
                <option value="BEGINNER">Beginner</option>
                <option value="INTERMEDIATE">Intermediate</option>
                <option value="ADVANCED">Advanced</option>
              </select>
            </label>
            <label className="block">
              <span className="text-xs text-slate-500">Daily Duration (min)</span>
              <input
                type="number"
                min={15}
                max={90}
                value={dailyMinutes}
                onChange={(e) => setDailyMinutes(Number(e.target.value) || 30)}
                className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm font-mono-num"
              />
            </label>
          </div>

          <div>
            <span className="text-xs text-slate-500 block mb-2">Training Days</span>
            <div className="flex flex-wrap gap-1.5">
              {[1, 2, 3, 4, 5, 6, 7].map((d) => {
                const active = workoutDays.includes(d);
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() =>
                      setWorkoutDays((prev) =>
                        prev.includes(d)
                          ? prev.length > 1
                            ? prev.filter((x) => x !== d)
                            : prev
                          : [...prev, d].sort((a, b) => a - b)
                      )
                    }
                    className={`min-h-[40px] min-w-[44px] rounded-xl text-xs font-semibold cursor-pointer ${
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

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={() => handleSaveProfile(false)}
              className="min-h-[44px] px-5 py-2 rounded-xl bg-slate-900 dark:bg-emerald-600 text-white text-sm font-semibold cursor-pointer"
            >
              Save Changes
            </button>
            <button
              type="button"
              onClick={() => handleSaveProfile(true)}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium cursor-pointer"
            >
              Save &amp; Rebuild Weekly Plan
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 space-y-5">
          {/* Backup & Restore */}
          <div className="rounded-3xl bg-white dark:bg-[#141A22] border border-slate-200/80 dark:border-slate-800 p-6 space-y-3">
            <div className="flex items-center gap-2">
              <Lock className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Device-Only Backup &amp; Restore
              </h2>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              No cloud uploads, no Supabase/Firebase, and no account required.
            </p>
            <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400 font-mono-num">
              {lastBackupAt
                ? `Last backup created: ${new Date(lastBackupAt).toLocaleString()}`
                : 'Backup creation date: No backup exported yet'}
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={handleDownloadFullBackup}
                className="min-h-[40px] px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-emerald-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                Export Personal Data
              </button>
              <button
                type="button"
                onClick={handleDownloadWorkoutHistory}
                className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                Export Workout History
              </button>
              <label className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer">
                <Upload className="w-4 h-4" />
                Import &amp; Restore JSON
                <input type="file" accept="application/json" onChange={handleRestoreFile} className="hidden" />
              </label>
            </div>
          </div>

          {/* Native Android Project */}
          <div className="rounded-3xl bg-white dark:bg-[#141A22] border border-slate-200/80 dark:border-slate-800 p-6 space-y-3">
            <div className="flex items-center gap-2.5">
              <Code2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Native Android Room + Compose Source
              </h2>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Includes 14 Room SQLite tables, non-destructive <code className="font-mono-num">MIGRATION_1_2</code>, internal photo storage (<code className="font-mono-num">filesDir</code>), DataStore preferences, and WorkManager reminders.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <a
                href="/api/android-project.zip"
                download="FitPlannerAI-Android-Kotlin.zip"
                className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Download className="w-4 h-4" />
                Download Android ZIP
              </a>
              <button
                type="button"
                onClick={onOpenAndroidExplorer}
                className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium cursor-pointer"
              >
                Browse Kotlin Source
              </button>
            </div>
          </div>

          {/* Privacy Toggle */}
          <div className="rounded-3xl bg-white dark:bg-[#141A22] border border-slate-200/80 dark:border-slate-800 p-5 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-bold text-slate-900 dark:text-white">Optional Online AI Coach</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Off by default. Local tracking never uses network requests.
              </p>
            </div>
            <input
              type="checkbox"
              checked={onlineCoachEnabled}
              onChange={(e) => onToggleOnlineCoach(e.target.checked)}
              className="accent-emerald-600 w-5 h-5 cursor-pointer"
            />
          </div>
        </div>
      </div>

      {/* Customizable Notifications */}
      <div className="rounded-3xl bg-white dark:bg-[#141A22] border border-slate-200/80 dark:border-slate-800 p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Bell className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          <h2 className="text-base font-bold text-slate-900 dark:text-white">Customizable Reminders</h2>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {reminders.map((rem) => (
            <div key={rem.key} className="py-3 flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-[200px] flex-1">
                <p className="text-sm font-semibold text-slate-900 dark:text-white">{rem.title}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{rem.message}</p>
              </div>
              <div className="flex items-center gap-3">
                <input
                  type="time"
                  value={rem.timeHHMM}
                  onChange={(e) => onUpdateReminder(rem.key, { timeHHMM: e.target.value })}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-1.5 text-xs font-mono-num"
                />
                <button
                  type="button"
                  onClick={() => handleTestReminder(rem)}
                  className="min-h-[36px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium cursor-pointer"
                >
                  Test
                </button>
                <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rem.enabled}
                    onChange={(e) => onUpdateReminder(rem.key, { enabled: e.target.checked })}
                    className="accent-emerald-600 w-4 h-4"
                  />
                  {rem.enabled ? 'On' : 'Off'}
                </label>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Safety Notice */}
      <div className="rounded-2xl bg-white dark:bg-[#141A22] border border-slate-200/80 dark:border-slate-800 p-5 flex items-start gap-3 text-xs text-slate-600 dark:text-slate-300">
        <ShieldAlert className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
        <span>
          <strong>Privacy &amp; Safety Disclaimer:</strong> All personal fitness records remain exclusively on your device. Never push through sharp joint pain, and consult a licensed medical professional for injuries or pre-existing conditions.
        </span>
      </div>
    </div>
  );
};
