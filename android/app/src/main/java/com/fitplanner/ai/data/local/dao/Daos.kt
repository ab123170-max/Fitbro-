package com.fitplanner.ai.data.local.dao

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import androidx.room.Update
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
import kotlinx.coroutines.flow.Flow

@Dao
interface UserProfileDao {
    @Query("SELECT * FROM user_profile WHERE id = 1")
    fun observeProfile(): Flow<UserProfileEntity?>

    @Query("SELECT * FROM user_profile WHERE id = 1")
    suspend fun getProfileOnce(): UserProfileEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(profile: UserProfileEntity)
}

@Dao
interface ExerciseDao {
    @Query("SELECT * FROM exercises ORDER BY category, name")
    fun observeAll(): Flow<List<ExerciseEntity>>

    @Query("SELECT * FROM exercises")
    suspend fun getAllOnce(): List<ExerciseEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertAll(exercises: List<ExerciseEntity>)
}

@Dao
interface WorkoutPlanDao {
    @Query("SELECT * FROM workout_plan_days ORDER BY dayOfWeek")
    fun observeWeeklyPlan(): Flow<List<WorkoutPlanDayEntity>>

    @Query("SELECT * FROM workout_plan_days ORDER BY dayOfWeek")
    suspend fun getWeeklyPlanOnce(): List<WorkoutPlanDayEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertAll(days: List<WorkoutPlanDayEntity>)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertDay(day: WorkoutPlanDayEntity)

    @Query("DELETE FROM workout_plan_days WHERE id = :id")
    suspend fun deleteDay(id: Long)

    @Query("DELETE FROM workout_plan_days")
    suspend fun clearAll()
}

@Dao
interface WorkoutSessionDao {
    @Query("SELECT * FROM workout_sessions ORDER BY completedAtEpochMs DESC")
    fun observeSessions(): Flow<List<WorkoutSessionEntity>>

    @Query("SELECT * FROM workout_sessions ORDER BY completedAtEpochMs DESC")
    suspend fun getAllOnce(): List<WorkoutSessionEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insert(session: WorkoutSessionEntity): Long

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertAll(sessions: List<WorkoutSessionEntity>)

    @Query("DELETE FROM workout_sessions")
    suspend fun clearAll()
}

@Dao
interface ExerciseSetLogDao {
    @Query("SELECT * FROM exercise_set_logs ORDER BY loggedAtEpochMs DESC")
    fun observeAll(): Flow<List<ExerciseSetLogEntity>>

    @Query("SELECT * FROM exercise_set_logs ORDER BY loggedAtEpochMs DESC")
    suspend fun getAllOnce(): List<ExerciseSetLogEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insert(setLog: ExerciseSetLogEntity): Long

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertAll(logs: List<ExerciseSetLogEntity>)

    @Query("DELETE FROM exercise_set_logs")
    suspend fun clearAll()
}

@Dao
interface BodyMeasurementDao {
    @Query("SELECT * FROM body_measurements ORDER BY recordedAtEpochMs DESC")
    fun observeAll(): Flow<List<BodyMeasurementEntity>>

    @Query("SELECT * FROM body_measurements ORDER BY recordedAtEpochMs DESC")
    suspend fun getAllOnce(): List<BodyMeasurementEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insert(measurement: BodyMeasurementEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertAll(measurements: List<BodyMeasurementEntity>)

    @Query("DELETE FROM body_measurements")
    suspend fun clearAll()
}

@Dao
interface WeightHistoryDao {
    @Query("SELECT * FROM weight_history ORDER BY recordedAtEpochMs DESC")
    fun observeAll(): Flow<List<WeightHistoryEntity>>

    @Query("SELECT * FROM weight_history ORDER BY recordedAtEpochMs DESC")
    suspend fun getAllOnce(): List<WeightHistoryEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insert(entry: WeightHistoryEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertAll(entries: List<WeightHistoryEntity>)

    @Query("DELETE FROM weight_history")
    suspend fun clearAll()
}

@Dao
interface CalisthenicsProgressDao {
    @Query("SELECT * FROM calisthenics_progress")
    fun observeAll(): Flow<List<CalisthenicsProgressEntity>>

    @Query("SELECT * FROM calisthenics_progress WHERE trackKey = :key")
    suspend fun getByTrack(key: String): CalisthenicsProgressEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(progress: CalisthenicsProgressEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertAll(items: List<CalisthenicsProgressEntity>)
}

@Dao
interface ChinUpProgressionDao {
    @Query("SELECT * FROM chin_up_progression ORDER BY recordedAtEpochMs DESC")
    fun observeAll(): Flow<List<ChinUpProgressionEntity>>

    @Query("SELECT * FROM chin_up_progression ORDER BY recordedAtEpochMs DESC")
    suspend fun getAllOnce(): List<ChinUpProgressionEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insert(record: ChinUpProgressionEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertAll(records: List<ChinUpProgressionEntity>)

    @Query("DELETE FROM chin_up_progression")
    suspend fun clearAll()
}

@Dao
interface PushUpProgressionDao {
    @Query("SELECT * FROM push_up_progression ORDER BY recordedAtEpochMs DESC")
    fun observeAll(): Flow<List<PushUpProgressionEntity>>

    @Query("SELECT * FROM push_up_progression ORDER BY recordedAtEpochMs DESC")
    suspend fun getAllOnce(): List<PushUpProgressionEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insert(record: PushUpProgressionEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertAll(records: List<PushUpProgressionEntity>)

    @Query("DELETE FROM push_up_progression")
    suspend fun clearAll()
}

@Dao
interface PlankRecordDao {
    @Query("SELECT * FROM plank_records ORDER BY recordedAtEpochMs DESC")
    fun observeAll(): Flow<List<PlankRecordEntity>>

    @Query("SELECT * FROM plank_records ORDER BY recordedAtEpochMs DESC")
    suspend fun getAllOnce(): List<PlankRecordEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insert(record: PlankRecordEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertAll(records: List<PlankRecordEntity>)

    @Query("DELETE FROM plank_records")
    suspend fun clearAll()
}

@Dao
interface CardioRecordDao {
    @Query("SELECT * FROM cardio_records ORDER BY recordedAtEpochMs DESC")
    fun observeAll(): Flow<List<CardioRecordEntity>>

    @Query("SELECT * FROM cardio_records ORDER BY recordedAtEpochMs DESC")
    suspend fun getAllOnce(): List<CardioRecordEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insert(record: CardioRecordEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertAll(records: List<CardioRecordEntity>)

    @Query("DELETE FROM cardio_records")
    suspend fun clearAll()
}

@Dao
interface FitnessMilestoneDao {
    @Query("SELECT * FROM fitness_milestones ORDER BY achieved DESC, id ASC")
    fun observeAll(): Flow<List<FitnessMilestoneEntity>>

    @Query("SELECT * FROM fitness_milestones")
    suspend fun getAllOnce(): List<FitnessMilestoneEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(milestone: FitnessMilestoneEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertAll(items: List<FitnessMilestoneEntity>)
}

@Dao
interface ProgressPhotoDao {
    @Query("SELECT * FROM progress_photos ORDER BY capturedAtEpochMs DESC")
    fun observeAll(): Flow<List<ProgressPhotoEntity>>

    @Query("SELECT * FROM progress_photos ORDER BY capturedAtEpochMs DESC")
    suspend fun getAllOnce(): List<ProgressPhotoEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insert(photo: ProgressPhotoEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertAll(photos: List<ProgressPhotoEntity>)

    @Query("DELETE FROM progress_photos")
    suspend fun clearAll()
}

@Dao
interface PersonalFitnessGoalDao {
    @Query("SELECT * FROM personal_fitness_goals ORDER BY isActive DESC, createdAtEpochMs DESC")
    fun observeAll(): Flow<List<PersonalFitnessGoalEntity>>

    @Query("SELECT * FROM personal_fitness_goals")
    suspend fun getAllOnce(): List<PersonalFitnessGoalEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(goal: PersonalFitnessGoalEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertAll(goals: List<PersonalFitnessGoalEntity>)

    @Query("DELETE FROM personal_fitness_goals WHERE id = :id")
    suspend fun deleteById(id: Long)

    @Query("DELETE FROM personal_fitness_goals")
    suspend fun clearAll()
}

@Dao
interface ReminderPreferenceDao {
    @Query("SELECT * FROM reminder_preferences ORDER BY hourOfDay, minute")
    fun observeAll(): Flow<List<ReminderPreferenceEntity>>

    @Query("SELECT * FROM reminder_preferences")
    suspend fun getAllOnce(): List<ReminderPreferenceEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertAll(items: List<ReminderPreferenceEntity>)

    @Update
    suspend fun update(item: ReminderPreferenceEntity)
}
