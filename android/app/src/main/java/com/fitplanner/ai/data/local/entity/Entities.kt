package com.fitplanner.ai.data.local.entity

import androidx.room.Entity
import androidx.room.ForeignKey
import androidx.room.Index
import androidx.room.PrimaryKey

// 1. User profile
@Entity(tableName = "user_profile")
data class UserProfileEntity(
    @PrimaryKey val id: Int = 1,
    val name: String,
    val age: Int,
    val gender: String?,
    val heightCm: Float,
    val weightKg: Float,
    val experienceLevel: String,
    val primaryGoal: String,
    val availableEquipmentCsv: String,
    val workoutDaysCsv: String,
    val dailyMinutes: Int,
    val updatedAtEpochMs: Long = System.currentTimeMillis()
)

// 2. Body measurements
@Entity(tableName = "body_measurements")
data class BodyMeasurementEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val recordedAtEpochMs: Long,
    val weightKg: Float,
    val heightCm: Float,
    val waistCm: Float?,
    val chestCm: Float?,
    val armCm: Float?,
    val thighCm: Float?,
    val photoUri: String?
)

// 3. Weight history
@Entity(tableName = "weight_history")
data class WeightHistoryEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val weightKg: Float,
    val recordedAtEpochMs: Long,
    val note: String? = null
)

// 4. Workout schedules
@Entity(tableName = "workout_plan_days")
data class WorkoutPlanDayEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val dayOfWeek: Int, // 1 = Monday .. 7 = Sunday
    val title: String,
    val category: String,
    val muscleGroupsCsv: String,
    val difficulty: String,
    val durationMinutes: Int,
    val isRecoveryDay: Boolean,
    val exerciseIdsCsv: String,
    val isCustom: Boolean = false
)

// 5. Exercise library
@Entity(tableName = "exercises")
data class ExerciseEntity(
    @PrimaryKey val id: String,
    val name: String,
    val category: String,
    val primaryMuscleGroup: String,
    val difficulty: String,
    val equipment: String,
    val instructions: String,
    val defaultSets: Int,
    val defaultRepsOrSeconds: String,
    val isTimeBased: Boolean,
    val targetSeconds: Int,
    val restSeconds: Int,
    val commonMistakes: String,
    val safetyPrecautions: String,
    val demonstrationRef: String,
    val estimatedMet: Float
)

// 6. Completed workouts
@Entity(tableName = "workout_sessions")
data class WorkoutSessionEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val planTitle: String,
    val category: String,
    val startedAtEpochMs: Long,
    val completedAtEpochMs: Long,
    val durationMinutes: Int,
    val completedSets: Int,
    val targetSets: Int,
    val caloriesBurnedEstimate: Int,
    val exercisesCompletedCsv: String,
    val averageRpe: Int,
    val painReported: Boolean
)

// 7. Exercise sets and repetitions
@Entity(
    tableName = "exercise_set_logs",
    foreignKeys = [
        ForeignKey(
            entity = WorkoutSessionEntity::class,
            parentColumns = ["id"],
            childColumns = ["sessionId"],
            onDelete = ForeignKey.CASCADE
        )
    ],
    indices = [Index("sessionId")]
)
data class ExerciseSetLogEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val sessionId: Long,
    val exerciseId: String,
    val exerciseName: String,
    val setNumber: Int,
    val targetRepsOrSeconds: String,
    val completedValue: Int,
    val isTimeBased: Boolean,
    val cleanForm: Boolean,
    val loggedAtEpochMs: Long
)

// Shared compatibility track table + dedicated progression & record tables (8, 9, 10)
@Entity(tableName = "calisthenics_progress")
data class CalisthenicsProgressEntity(
    @PrimaryKey val trackKey: String,
    val currentStageIndex: Int,
    val lastRepsOrSeconds: Int,
    val cleanFormConfirmed: Boolean,
    val consecutiveCleanSessions: Int,
    val updatedAtEpochMs: Long = System.currentTimeMillis()
)

// 8. Chin-up progression log
@Entity(tableName = "chin_up_progression")
data class ChinUpProgressionEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val stageIndex: Int,
    val stageName: String,
    val achievedValue: Int,
    val cleanForm: Boolean,
    val painReported: Boolean,
    val recordedAtEpochMs: Long
)

// 9. Push-up progression log
@Entity(tableName = "push_up_progression")
data class PushUpProgressionEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val stageIndex: Int,
    val stageName: String,
    val achievedReps: Int,
    val cleanForm: Boolean,
    val painReported: Boolean,
    val recordedAtEpochMs: Long
)

// 10. Plank records
@Entity(tableName = "plank_records")
data class PlankRecordEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val stageIndex: Int,
    val stageName: String,
    val holdSeconds: Int,
    val cleanForm: Boolean,
    val recordedAtEpochMs: Long
)

// 11. Cardio records
@Entity(tableName = "cardio_records")
data class CardioRecordEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val exerciseId: String,
    val activityName: String,
    val durationSeconds: Int,
    val distanceKm: Float?,
    val caloriesEstimate: Int,
    val recordedAtEpochMs: Long
)

// 12. Fitness milestones
@Entity(tableName = "fitness_milestones")
data class FitnessMilestoneEntity(
    @PrimaryKey val id: String,
    val title: String,
    val description: String,
    val category: String,
    val achieved: Boolean,
    val achievedAtEpochMs: Long?
)

// 13. Progress photographs metadata (points to app-specific internal storage filesDir)
@Entity(tableName = "progress_photos")
data class ProgressPhotoEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val internalFilePath: String,
    val fileName: String,
    val capturedAtEpochMs: Long,
    val weightKgAtCapture: Float?,
    val note: String?
)

// 14. Personal fitness goals
@Entity(tableName = "personal_fitness_goals")
data class PersonalFitnessGoalEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val goalType: String,
    val title: String,
    val targetValue: Float,
    val currentValue: Float,
    val unit: String,
    val isActive: Boolean,
    val createdAtEpochMs: Long,
    val completedAtEpochMs: Long?
)

@Entity(tableName = "reminder_preferences")
data class ReminderPreferenceEntity(
    @PrimaryKey val reminderKey: String,
    val title: String,
    val message: String,
    val hourOfDay: Int,
    val minute: Int,
    val enabled: Boolean
)
