package com.fitplanner.ai.data.local

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase
import androidx.room.migration.Migration
import androidx.sqlite.db.SupportSQLiteDatabase
import com.fitplanner.ai.data.local.dao.BodyMeasurementDao
import com.fitplanner.ai.data.local.dao.CalisthenicsProgressDao
import com.fitplanner.ai.data.local.dao.CardioRecordDao
import com.fitplanner.ai.data.local.dao.ChinUpProgressionDao
import com.fitplanner.ai.data.local.dao.ExerciseDao
import com.fitplanner.ai.data.local.dao.ExerciseSetLogDao
import com.fitplanner.ai.data.local.dao.FitnessMilestoneDao
import com.fitplanner.ai.data.local.dao.PersonalFitnessGoalDao
import com.fitplanner.ai.data.local.dao.PlankRecordDao
import com.fitplanner.ai.data.local.dao.ProgressPhotoDao
import com.fitplanner.ai.data.local.dao.PushUpProgressionDao
import com.fitplanner.ai.data.local.dao.ReminderPreferenceDao
import com.fitplanner.ai.data.local.dao.UserProfileDao
import com.fitplanner.ai.data.local.dao.WorkoutPlanDao
import com.fitplanner.ai.data.local.dao.WorkoutSessionDao
import com.fitplanner.ai.data.local.entity.BodyMeasurementEntity
import com.fitplanner.ai.data.local.entity.CalisthenicsProgressEntity
import com.fitplanner.ai.data.local.entity.CardioRecordEntity
import com.fitplanner.ai.data.local.entity.ChinUpProgressionEntity
import com.fitplanner.ai.data.local.entity.ExerciseEntity
import com.fitplanner.ai.data.local.entity.ExerciseSetLogEntity
import com.fitplanner.ai.data.local.entity.FitnessMilestoneEntity
import com.fitplanner.ai.data.local.entity.PersonalFitnessGoalEntity
import com.fitplanner.ai.data.local.entity.PlankRecordEntity
import com.fitplanner.ai.data.local.entity.ProgressPhotoEntity
import com.fitplanner.ai.data.local.entity.PushUpProgressionEntity
import com.fitplanner.ai.data.local.entity.ReminderPreferenceEntity
import com.fitplanner.ai.data.local.entity.UserProfileEntity
import com.fitplanner.ai.data.local.entity.WeightHistoryEntity
import com.fitplanner.ai.data.local.entity.WorkoutPlanDayEntity
import com.fitplanner.ai.data.local.entity.WorkoutSessionEntity
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch

@Database(
    entities = [
        UserProfileEntity::class,
        BodyMeasurementEntity::class,
        WeightHistoryEntity::class,
        WorkoutPlanDayEntity::class,
        ExerciseEntity::class,
        WorkoutSessionEntity::class,
        ExerciseSetLogEntity::class,
        CalisthenicsProgressEntity::class,
        ChinUpProgressionEntity::class,
        PushUpProgressionEntity::class,
        PlankRecordEntity::class,
        CardioRecordEntity::class,
        FitnessMilestoneEntity::class,
        ProgressPhotoEntity::class,
        PersonalFitnessGoalEntity::class,
        ReminderPreferenceEntity::class
    ],
    version = 2,
    exportSchema = false
)
abstract class FitPlannerDatabase : RoomDatabase() {
    abstract fun userProfileDao(): UserProfileDao
    abstract fun bodyMeasurementDao(): BodyMeasurementDao
    abstract fun weightHistoryDao(): WeightHistoryDao
    abstract fun workoutPlanDao(): WorkoutPlanDao
    abstract fun exerciseDao(): ExerciseDao
    abstract fun workoutSessionDao(): WorkoutSessionDao
    abstract fun exerciseSetLogDao(): ExerciseSetLogDao
    abstract fun calisthenicsProgressDao(): CalisthenicsProgressDao
    abstract fun chinUpProgressionDao(): ChinUpProgressionDao
    abstract fun pushUpProgressionDao(): PushUpProgressionDao
    abstract fun plankRecordDao(): PlankRecordDao
    abstract fun cardioRecordDao(): CardioRecordDao
    abstract fun fitnessMilestoneDao(): FitnessMilestoneDao
    abstract fun progressPhotoDao(): ProgressPhotoDao
    abstract fun personalFitnessGoalDao(): PersonalFitnessGoalDao
    abstract fun reminderPreferenceDao(): ReminderPreferenceDao

    companion object {
        @Volatile
        private var INSTANCE: FitPlannerDatabase? = null

        /**
         * Preserves all existing user data during app updates (never resets or drops tables).
         */
        val MIGRATION_1_2 = object : Migration(1, 2) {
            override fun migrate(db: SupportSQLiteDatabase) {
                db.execSQL(
                    """
                    CREATE TABLE IF NOT EXISTS weight_history (
                        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
                        weightKg REAL NOT NULL,
                        recordedAtEpochMs INTEGER NOT NULL,
                        note TEXT
                    )
                    """.trimIndent()
                )
                db.execSQL(
                    """
                    INSERT INTO weight_history (weightKg, recordedAtEpochMs, note)
                    SELECT weightKg, recordedAtEpochMs, 'Migrated from measurement log' FROM body_measurements
                    """.trimIndent()
                )
                db.execSQL(
                    """
                    CREATE TABLE IF NOT EXISTS exercise_set_logs (
                        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
                        sessionId INTEGER NOT NULL,
                        exerciseId TEXT NOT NULL,
                        exerciseName TEXT NOT NULL,
                        setNumber INTEGER NOT NULL,
                        targetRepsOrSeconds TEXT NOT NULL,
                        completedValue INTEGER NOT NULL,
                        isTimeBased INTEGER NOT NULL,
                        cleanForm INTEGER NOT NULL,
                        loggedAtEpochMs INTEGER NOT NULL,
                        FOREIGN KEY(sessionId) REFERENCES workout_sessions(id) ON DELETE CASCADE
                    )
                    """.trimIndent()
                )
                db.execSQL("CREATE INDEX IF NOT EXISTS index_exercise_set_logs_sessionId ON exercise_set_logs(sessionId)")
                db.execSQL(
                    """
                    CREATE TABLE IF NOT EXISTS chin_up_progression (
                        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
                        stageIndex INTEGER NOT NULL,
                        stageName TEXT NOT NULL,
                        achievedValue INTEGER NOT NULL,
                        cleanForm INTEGER NOT NULL,
                        painReported INTEGER NOT NULL,
                        recordedAtEpochMs INTEGER NOT NULL
                    )
                    """.trimIndent()
                )
                db.execSQL(
                    """
                    CREATE TABLE IF NOT EXISTS push_up_progression (
                        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
                        stageIndex INTEGER NOT NULL,
                        stageName TEXT NOT NULL,
                        achievedReps INTEGER NOT NULL,
                        cleanForm INTEGER NOT NULL,
                        painReported INTEGER NOT NULL,
                        recordedAtEpochMs INTEGER NOT NULL
                    )
                    """.trimIndent()
                )
                db.execSQL(
                    """
                    CREATE TABLE IF NOT EXISTS plank_records (
                        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
                        stageIndex INTEGER NOT NULL,
                        stageName TEXT NOT NULL,
                        holdSeconds INTEGER NOT NULL,
                        cleanForm INTEGER NOT NULL,
                        recordedAtEpochMs INTEGER NOT NULL
                    )
                    """.trimIndent()
                )
                db.execSQL(
                    """
                    CREATE TABLE IF NOT EXISTS cardio_records (
                        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
                        exerciseId TEXT NOT NULL,
                        activityName TEXT NOT NULL,
                        durationSeconds INTEGER NOT NULL,
                        distanceKm REAL,
                        caloriesEstimate INTEGER NOT NULL,
                        recordedAtEpochMs INTEGER NOT NULL
                    )
                    """.trimIndent()
                )
                db.execSQL(
                    """
                    CREATE TABLE IF NOT EXISTS fitness_milestones (
                        id TEXT PRIMARY KEY NOT NULL,
                        title TEXT NOT NULL,
                        description TEXT NOT NULL,
                        category TEXT NOT NULL,
                        achieved INTEGER NOT NULL,
                        achievedAtEpochMs INTEGER
                    )
                    """.trimIndent()
                )
                db.execSQL(
                    """
                    CREATE TABLE IF NOT EXISTS progress_photos (
                        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
                        internalFilePath TEXT NOT NULL,
                        fileName TEXT NOT NULL,
                        capturedAtEpochMs INTEGER NOT NULL,
                        weightKgAtCapture REAL,
                        note TEXT
                    )
                    """.trimIndent()
                )
                db.execSQL(
                    """
                    CREATE TABLE IF NOT EXISTS personal_fitness_goals (
                        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
                        goalType TEXT NOT NULL,
                        title TEXT NOT NULL,
                        targetValue REAL NOT NULL,
                        currentValue REAL NOT NULL,
                        unit TEXT NOT NULL,
                        isActive INTEGER NOT NULL,
                        createdAtEpochMs INTEGER NOT NULL,
                        completedAtEpochMs INTEGER
                    )
                    """.trimIndent()
                )
            }
        }

        fun getInstance(context: Context): FitPlannerDatabase {
            return INSTANCE ?: synchronized(this) {
                INSTANCE ?: Room.databaseBuilder(
                    context.applicationContext,
                    FitPlannerDatabase::class.java,
                    "fitplanner.db"
                )
                    .addMigrations(MIGRATION_1_2)
                    .build()
                    .also { db ->
                        INSTANCE = db
                        CoroutineScope(Dispatchers.IO).launch {
                            if (db.exerciseDao().getAllOnce().isEmpty()) {
                                db.exerciseDao().insertAll(ExerciseSeedData.defaultExercises())
                            }
                            if (db.reminderPreferenceDao().getAllOnce().isEmpty()) {
                                db.reminderPreferenceDao().insertAll(ExerciseSeedData.defaultReminders())
                            }
                            if (db.fitnessMilestoneDao().getAllOnce().isEmpty()) {
                                db.fitnessMilestoneDao().insertAll(ExerciseSeedData.defaultMilestones())
                            }
                            ExerciseSeedData.defaultCalisthenicsProgress().forEach { seed ->
                                if (db.calisthenicsProgressDao().getByTrack(seed.trackKey) == null) {
                                    db.calisthenicsProgressDao().upsert(seed)
                                }
                            }
                        }
                    }
            }
        }
    }
}
