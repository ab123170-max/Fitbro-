# FitPlanner AI — Native Android (Kotlin + Jetpack Compose)

FitPlanner AI is an exclusive device-storage, offline-first native Android fitness planner, calisthenics progression coach, and workout tracker targeting **Android 16 (API 36)** using **Kotlin**, **Jetpack Compose**, **Material 3**, **Room (SQLite)**, **DataStore**, **WorkManager**, and **Navigation Compose**.

## Local Database & Privacy Architecture
- **Exclusive Device Storage**: Room SQLite (`fitplanner.db`, schema v2) + DataStore Preferences (`fitplanner_prefs`). No external database, no Firebase, no Supabase, no account registration, and no automatic cloud uploads.
- **14 Persistent Room Tables**:
  1. `user_profile`
  2. `body_measurements`
  3. `weight_history`
  4. `workout_plan_days` (schedules)
  5. `exercises` (local exercise library)
  6. `workout_sessions` (completed workouts)
  7. `exercise_set_logs` (per-set & repetition logs linked to sessions)
  8. `chin_up_progression`
  9. `push_up_progression`
  10. `plank_records`
  11. `cardio_records`
  12. `fitness_milestones`
  13. `progress_photos` (metadata pointing to private `context.filesDir/progress_photos/`)
  14. `personal_fitness_goals`
- **Update Safety**: Uses explicit non-destructive `MIGRATION_1_2` so app updates preserve all user data, schedules, logs, measurements, and preferences.
- **Zero Storage Permissions**: Progress photos are copied privately into app-specific internal storage via `InternalPhotoStorage`.
- **Optional Online AI Coach**: Disabled by default (`onlineCoachEnabled = false`). Local tracking and offline coaching work with zero network access.

## Backup & Restore
- Export full personal data to JSON (`fitplanner-personal-backup.json`).
- Export workout history to JSON (`fitplanner-workout-history.json`).
- Import and restore previously exported JSON backups via Android Storage Access Framework.
- Displays the last backup creation date in Profile settings.

## Building the Debug APK Locally
> Note: The web-based preview sandbox does not include the Android SDK or JDK, so the `.apk` binary must be built locally with Android Studio or Gradle.

1. Open the `/android` directory in **Android Studio** (Meerkat / Narwhal or newer with Android 16 SDK API 36 installed).
2. Let Gradle sync `gradle/libs.versions.toml` dependencies.
3. Build the debug APK from terminal:
   ```bash
   cd android
   ./gradlew assembleDebug
   ```
4. Find the generated APK at:
   `android/app/build/outputs/apk/debug/app-debug.apk`
