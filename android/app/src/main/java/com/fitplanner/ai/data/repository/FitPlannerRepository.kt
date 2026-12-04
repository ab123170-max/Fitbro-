package com.fitplanner.ai.data.repository

import android.content.Context
import android.net.Uri
import com.fitplanner.ai.data.local.ExerciseSeedData
import com.fitplanner.ai.data.local.FitPlannerDatabase
import com.fitplanner.ai.data.local.InternalPhotoStorage
import com.fitplanner.ai.data.local.UserPreferencesDataStore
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
import com.fitplanner.ai.domain.CalisthenicsProgressionEngine
import com.fitplanner.ai.domain.ProgressionEvaluation
import com.fitplanner.ai.domain.WorkoutPlannerEngine
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject

class FitPlannerRepository(private val appContext: Context) {
    private val db = FitPlannerDatabase.getInstance(appContext)
    val prefs = UserPreferencesDataStore(appContext)

    val userProfile: Flow<UserProfileEntity?> = db.userProfileDao().observeProfile()
    val exercises: Flow<List<ExerciseEntity>> = db.exerciseDao().observeAll()
    val weeklyPlan: Flow<List<WorkoutPlanDayEntity>> = db.workoutPlanDao().observeWeeklyPlan()
    val workoutSessions: Flow<List<WorkoutSessionEntity>> = db.workoutSessionDao().observeSessions()
    val setLogs: Flow<List<ExerciseSetLogEntity>> = db.exerciseSetLogDao().observeAll()
    val bodyMeasurements: Flow<List<BodyMeasurementEntity>> = db.bodyMeasurementDao().observeAll()
    val weightHistory: Flow<List<WeightHistoryEntity>> = db.weightHistoryDao().observeAll()
    val calisthenicsProgress: Flow<List<CalisthenicsProgressEntity>> = db.calisthenicsProgressDao().observeAll()
    val chinUpProgressionLogs: Flow<List<ChinUpProgressionEntity>> = db.chinUpProgressionDao().observeAll()
    val pushUpProgressionLogs: Flow<List<PushUpProgressionEntity>> = db.pushUpProgressionDao().observeAll()
    val plankRecords: Flow<List<PlankRecordEntity>> = db.plankRecordDao().observeAll()
    val cardioRecords: Flow<List<CardioRecordEntity>> = db.cardioRecordDao().observeAll()
    val milestones: Flow<List<FitnessMilestoneEntity>> = db.fitnessMilestoneDao().observeAll()
    val progressPhotos: Flow<List<ProgressPhotoEntity>> = db.progressPhotoDao().observeAll()
    val personalGoals: Flow<List<PersonalFitnessGoalEntity>> = db.personalFitnessGoalDao().observeAll()
    val reminders: Flow<List<ReminderPreferenceEntity>> = db.reminderPreferenceDao().observeAll()

    suspend fun ensureSeeded() = withContext(Dispatchers.IO) {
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

    suspend fun saveProfileAndGeneratePlan(profile: UserProfileEntity, regeneratePlan: Boolean) = withContext(Dispatchers.IO) {
        ensureSeeded()
        db.userProfileDao().upsert(profile)
        if (db.weightHistoryDao().getAllOnce().isEmpty()) {
            db.weightHistoryDao().insert(
                WeightHistoryEntity(
                    weightKg = profile.weightKg,
                    recordedAtEpochMs = System.currentTimeMillis(),
                    note = "Initial profile baseline"
                )
            )
        }
        if (db.bodyMeasurementDao().getAllOnce().isEmpty()) {
            db.bodyMeasurementDao().insert(
                BodyMeasurementEntity(
                    recordedAtEpochMs = System.currentTimeMillis(),
                    weightKg = profile.weightKg,
                    heightCm = profile.heightCm,
                    waistCm = null,
                    chestCm = null,
                    armCm = null,
                    thighCm = null,
                    photoUri = null
                )
            )
        }
        if (db.personalFitnessGoalDao().getAllOnce().isEmpty()) {
            db.personalFitnessGoalDao().upsert(
                PersonalFitnessGoalEntity(
                    goalType = profile.primaryGoal,
                    title = "Primary Goal: ${profile.primaryGoal.replace("_", " ")}",
                    targetValue = profile.dailyMinutes.toFloat(),
                    currentValue = 0f,
                    unit = "min/day",
                    isActive = true,
                    createdAtEpochMs = System.currentTimeMillis(),
                    completedAtEpochMs = null
                )
            )
        }
        if (regeneratePlan || db.workoutPlanDao().getWeeklyPlanOnce().isEmpty()) {
            val allExercises = db.exerciseDao().getAllOnce()
            val schedule = WorkoutPlannerEngine.generateWeeklySchedule(profile, allExercises)
            db.workoutPlanDao().clearAll()
            db.workoutPlanDao().insertAll(schedule)
        }
        prefs.setOnboardingComplete(true)
    }

    suspend fun regenerateSmartPlan() = withContext(Dispatchers.IO) {
        val profile = db.userProfileDao().getProfileOnce() ?: return@withContext
        val allExercises = db.exerciseDao().getAllOnce()
        val schedule = WorkoutPlannerEngine.generateWeeklySchedule(profile, allExercises)
        db.workoutPlanDao().clearAll()
        db.workoutPlanDao().insertAll(schedule)
    }

    suspend fun upsertPlanDay(day: WorkoutPlanDayEntity) = withContext(Dispatchers.IO) {
        db.workoutPlanDao().upsertDay(day)
    }

    suspend fun deletePlanDay(id: Long) = withContext(Dispatchers.IO) {
        db.workoutPlanDao().deleteDay(id)
    }

    /**
     * Immediately creates or updates a WorkoutSession row in SQLite and saves every ExerciseSetLog row.
     */
    suspend fun recordWorkoutSessionWithSets(
        session: WorkoutSessionEntity,
        pendingSets: List<ExerciseSetLogEntity>,
        cardioEntries: List<CardioRecordEntity>
    ): Long = withContext(Dispatchers.IO) {
        val sessionId = db.workoutSessionDao().insert(session)
        if (pendingSets.isNotEmpty()) {
            db.exerciseSetLogDao().insertAll(pendingSets.map { it.copy(sessionId = sessionId) })
        }
        if (cardioEntries.isNotEmpty()) {
            db.cardioRecordDao().insertAll(cardioEntries)
        }
        checkAndUnlockMilestones()
        sessionId
    }

    suspend fun logCardioRecord(record: CardioRecordEntity) = withContext(Dispatchers.IO) {
        db.cardioRecordDao().insert(record)
        checkAndUnlockMilestones()
    }

    suspend fun savePersonalGoal(goal: PersonalFitnessGoalEntity) = withContext(Dispatchers.IO) {
        db.personalFitnessGoalDao().upsert(goal)
    }

    suspend fun deletePersonalGoal(id: Long) = withContext(Dispatchers.IO) {
        db.personalFitnessGoalDao().deleteById(id)
    }

    suspend fun logBodyMeasurement(
        measurement: BodyMeasurementEntity,
        pickedPhotoUri: Uri?,
        note: String? = null
    ) = withContext(Dispatchers.IO) {
        var savedInternalPath: String? = measurement.photoUri
        if (pickedPhotoUri != null) {
            val saved = InternalPhotoStorage.savePhotoToInternalStorage(appContext, pickedPhotoUri)
            if (saved != null) {
                savedInternalPath = saved.first
                db.progressPhotoDao().insert(
                    ProgressPhotoEntity(
                        internalFilePath = saved.first,
                        fileName = saved.second,
                        capturedAtEpochMs = measurement.recordedAtEpochMs,
                        weightKgAtCapture = measurement.weightKg,
                        note = note
                    )
                )
            }
        }
        db.bodyMeasurementDao().insert(measurement.copy(photoUri = savedInternalPath))
        db.weightHistoryDao().insert(
            WeightHistoryEntity(
                weightKg = measurement.weightKg,
                recordedAtEpochMs = measurement.recordedAtEpochMs,
                note = note
            )
        )
        db.userProfileDao().getProfileOnce()?.let { existing ->
            db.userProfileDao().upsert(
                existing.copy(
                    weightKg = measurement.weightKg,
                    heightCm = measurement.heightCm,
                    updatedAtEpochMs = System.currentTimeMillis()
                )
            )
        }
        checkAndUnlockMilestones()
    }

    suspend fun evaluateAndSaveCalisthenics(
        trackKey: String,
        achievedValue: Int,
        cleanForm: Boolean,
        painReported: Boolean
    ): ProgressionEvaluation = withContext(Dispatchers.IO) {
        val current = db.calisthenicsProgressDao().getByTrack(trackKey)
            ?: CalisthenicsProgressEntity(trackKey, 0, 0, false, 0)
        val eval = CalisthenicsProgressionEngine.evaluatePerformance(current, achievedValue, cleanForm, painReported)
        db.calisthenicsProgressDao().upsert(eval.updatedProgress)

        val stages = CalisthenicsProgressionEngine.stagesForTrack(trackKey)
        val stage = stages[eval.updatedProgress.currentStageIndex.coerceIn(0, stages.lastIndex)]
        val now = System.currentTimeMillis()

        when (trackKey) {
            "CHIN_UP" -> db.chinUpProgressionDao().insert(
                ChinUpProgressionEntity(
                    stageIndex = stage.index,
                    stageName = stage.name,
                    achievedValue = achievedValue,
                    cleanForm = cleanForm,
                    painReported = painReported,
                    recordedAtEpochMs = now
                )
            )
            "PUSH_UP" -> db.pushUpProgressionDao().insert(
                PushUpProgressionEntity(
                    stageIndex = stage.index,
                    stageName = stage.name,
                    achievedReps = achievedValue,
                    cleanForm = cleanForm,
                    painReported = painReported,
                    recordedAtEpochMs = now
                )
            )
            "PLANK" -> db.plankRecordDao().insert(
                PlankRecordEntity(
                    stageIndex = stage.index,
                    stageName = stage.name,
                    holdSeconds = achievedValue,
                    cleanForm = cleanForm,
                    recordedAtEpochMs = now
                )
            )
        }
        checkAndUnlockMilestones()
        eval
    }

    private suspend fun checkAndUnlockMilestones() {
        val sessions = db.workoutSessionDao().getAllOnce()
        val measurements = db.bodyMeasurementDao().getAllOnce()
        val plankBest = db.plankRecordDao().getAllOnce().maxOfOrNull { it.holdSeconds } ?: 0
        val now = System.currentTimeMillis()

        if (sessions.isNotEmpty()) {
            db.fitnessMilestoneDao().upsert(
                FitnessMilestoneEntity("m_first_workout", "First Workout Complete", "Logged your first completed workout offline.", "CONSISTENCY", true, now)
            )
        }
        if (sessions.size >= 5) {
            db.fitnessMilestoneDao().upsert(
                FitnessMilestoneEntity("m_five_workouts", "5 Sessions Strong", "Completed 5 structured workout sessions.", "CONSISTENCY", true, now)
            )
        }
        if (measurements.size >= 2) {
            db.fitnessMilestoneDao().upsert(
                FitnessMilestoneEntity("m_measurement_habit", "Progress Tracking Habit", "Logged multiple body check-ins in local storage.", "TRACKING", true, now)
            )
        }
        if (plankBest >= 60) {
            db.fitnessMilestoneDao().upsert(
                FitnessMilestoneEntity("m_plank_60", "60-Second Core Hold", "Held a clean 60+ second forearm plank.", "CALISTHENICS", true, now)
            )
        }
    }

    suspend fun updateReminder(reminder: ReminderPreferenceEntity) = withContext(Dispatchers.IO) {
        db.reminderPreferenceDao().update(reminder)
    }

    suspend fun exportWorkoutHistoryJson(): String = withContext(Dispatchers.IO) {
        val sessions = db.workoutSessionDao().getAllOnce()
        val setLogs = db.exerciseSetLogDao().getAllOnce()
        val cardio = db.cardioRecordDao().getAllOnce()
        val planks = db.plankRecordDao().getAllOnce()
        val now = System.currentTimeMillis()
        prefs.setLastBackupEpoch(now)

        JSONObject().apply {
            put("app", "FitPlanner AI")
            put("exportType", "workout_history")
            put("exportedAtEpochMs", now)
            put("sessions", JSONArray().apply {
                sessions.forEach { s ->
                    put(JSONObject().apply {
                        put("id", s.id)
                        put("planTitle", s.planTitle)
                        put("category", s.category)
                        put("startedAtEpochMs", s.startedAtEpochMs)
                        put("completedAtEpochMs", s.completedAtEpochMs)
                        put("durationMinutes", s.durationMinutes)
                        put("completedSets", s.completedSets)
                        put("targetSets", s.targetSets)
                        put("caloriesBurnedEstimate", s.caloriesBurnedEstimate)
                        put("exercisesCompletedCsv", s.exercisesCompletedCsv)
                        put("averageRpe", s.averageRpe)
                        put("painReported", s.painReported)
                    })
                }
            })
            put("exerciseSetLogs", JSONArray().apply {
                setLogs.forEach { l ->
                    put(JSONObject().apply {
                        put("sessionId", l.sessionId)
                        put("exerciseId", l.exerciseId)
                        put("exerciseName", l.exerciseName)
                        put("setNumber", l.setNumber)
                        put("targetRepsOrSeconds", l.targetRepsOrSeconds)
                        put("completedValue", l.completedValue)
                        put("isTimeBased", l.isTimeBased)
                        put("cleanForm", l.cleanForm)
                        put("loggedAtEpochMs", l.loggedAtEpochMs)
                    })
                }
            })
            put("cardioRecords", JSONArray().apply {
                cardio.forEach { c ->
                    put(JSONObject().apply {
                        put("exerciseId", c.exerciseId)
                        put("activityName", c.activityName)
                        put("durationSeconds", c.durationSeconds)
                        put("distanceKm", c.distanceKm ?: JSONObject.NULL)
                        put("caloriesEstimate", c.caloriesEstimate)
                        put("recordedAtEpochMs", c.recordedAtEpochMs)
                    })
                }
            })
            put("plankRecords", JSONArray().apply {
                planks.forEach { p ->
                    put(JSONObject().apply {
                        put("stageIndex", p.stageIndex)
                        put("stageName", p.stageName)
                        put("holdSeconds", p.holdSeconds)
                        put("cleanForm", p.cleanForm)
                        put("recordedAtEpochMs", p.recordedAtEpochMs)
                    })
                }
            })
        }.toString(2)
    }

    suspend fun exportBackupJson(): String = withContext(Dispatchers.IO) {
        val profile = db.userProfileDao().getProfileOnce()
        val sessions = db.workoutSessionDao().getAllOnce()
        val setLogs = db.exerciseSetLogDao().getAllOnce()
        val measurements = db.bodyMeasurementDao().getAllOnce()
        val weights = db.weightHistoryDao().getAllOnce()
        val plan = db.workoutPlanDao().getWeeklyPlanOnce()
        val chinUps = db.chinUpProgressionDao().getAllOnce()
        val pushUps = db.pushUpProgressionDao().getAllOnce()
        val planks = db.plankRecordDao().getAllOnce()
        val cardio = db.cardioRecordDao().getAllOnce()
        val milestones = db.fitnessMilestoneDao().getAllOnce()
        val photos = db.progressPhotoDao().getAllOnce()
        val goals = db.personalFitnessGoalDao().getAllOnce()
        val progressions = listOfNotNull(
            db.calisthenicsProgressDao().getByTrack("CHIN_UP"),
            db.calisthenicsProgressDao().getByTrack("PUSH_UP"),
            db.calisthenicsProgressDao().getByTrack("PLANK")
        )

        val now = System.currentTimeMillis()
        prefs.setLastBackupEpoch(now)

        JSONObject().apply {
            put("app", "FitPlanner AI")
            put("schemaVersion", 2)
            put("exportType", "full_personal_backup")
            put("exportedAtEpochMs", now)
            if (profile != null) {
                put("profile", JSONObject().apply {
                    put("name", profile.name)
                    put("age", profile.age)
                    put("gender", profile.gender)
                    put("heightCm", profile.heightCm)
                    put("weightKg", profile.weightKg)
                    put("experienceLevel", profile.experienceLevel)
                    put("primaryGoal", profile.primaryGoal)
                    put("availableEquipmentCsv", profile.availableEquipmentCsv)
                    put("workoutDaysCsv", profile.workoutDaysCsv)
                    put("dailyMinutes", profile.dailyMinutes)
                })
            }
            put("weeklySchedule", JSONArray().apply {
                plan.forEach { d ->
                    put(JSONObject().apply {
                        put("dayOfWeek", d.dayOfWeek)
                        put("title", d.title)
                        put("category", d.category)
                        put("muscleGroupsCsv", d.muscleGroupsCsv)
                        put("difficulty", d.difficulty)
                        put("durationMinutes", d.durationMinutes)
                        put("isRecoveryDay", d.isRecoveryDay)
                        put("exerciseIdsCsv", d.exerciseIdsCsv)
                        put("isCustom", d.isCustom)
                    })
                }
            })
            put("sessions", JSONArray().apply {
                sessions.forEach { s ->
                    put(JSONObject().apply {
                        put("planTitle", s.planTitle)
                        put("category", s.category)
                        put("startedAtEpochMs", s.startedAtEpochMs)
                        put("completedAtEpochMs", s.completedAtEpochMs)
                        put("durationMinutes", s.durationMinutes)
                        put("completedSets", s.completedSets)
                        put("targetSets", s.targetSets)
                        put("caloriesBurnedEstimate", s.caloriesBurnedEstimate)
                        put("exercisesCompletedCsv", s.exercisesCompletedCsv)
                        put("averageRpe", s.averageRpe)
                        put("painReported", s.painReported)
                    })
                }
            })
            put("exerciseSetLogs", JSONArray().apply {
                setLogs.forEach { l ->
                    put(JSONObject().apply {
                        put("exerciseId", l.exerciseId)
                        put("exerciseName", l.exerciseName)
                        put("setNumber", l.setNumber)
                        put("targetRepsOrSeconds", l.targetRepsOrSeconds)
                        put("completedValue", l.completedValue)
                        put("isTimeBased", l.isTimeBased)
                        put("cleanForm", l.cleanForm)
                        put("loggedAtEpochMs", l.loggedAtEpochMs)
                    })
                }
            })
            put("measurements", JSONArray().apply {
                measurements.forEach { m ->
                    put(JSONObject().apply {
                        put("recordedAtEpochMs", m.recordedAtEpochMs)
                        put("weightKg", m.weightKg)
                        put("heightCm", m.heightCm)
                        put("waistCm", m.waistCm ?: JSONObject.NULL)
                        put("chestCm", m.chestCm ?: JSONObject.NULL)
                        put("armCm", m.armCm ?: JSONObject.NULL)
                        put("thighCm", m.thighCm ?: JSONObject.NULL)
                    })
                }
            })
            put("weightHistory", JSONArray().apply {
                weights.forEach { w ->
                    put(JSONObject().apply {
                        put("weightKg", w.weightKg)
                        put("recordedAtEpochMs", w.recordedAtEpochMs)
                        put("note", w.note ?: JSONObject.NULL)
                    })
                }
            })
            put("calisthenicsProgress", JSONArray().apply {
                progressions.forEach { p ->
                    put(JSONObject().apply {
                        put("trackKey", p.trackKey)
                        put("currentStageIndex", p.currentStageIndex)
                        put("lastRepsOrSeconds", p.lastRepsOrSeconds)
                        put("cleanFormConfirmed", p.cleanFormConfirmed)
                        put("consecutiveCleanSessions", p.consecutiveCleanSessions)
                    })
                }
            })
            put("chinUpRecords", JSONArray().apply {
                chinUps.forEach { c ->
                    put(JSONObject().apply {
                        put("stageIndex", c.stageIndex)
                        put("stageName", c.stageName)
                        put("achievedValue", c.achievedValue)
                        put("cleanForm", c.cleanForm)
                        put("painReported", c.painReported)
                        put("recordedAtEpochMs", c.recordedAtEpochMs)
                    })
                }
            })
            put("pushUpRecords", JSONArray().apply {
                pushUps.forEach { p ->
                    put(JSONObject().apply {
                        put("stageIndex", p.stageIndex)
                        put("stageName", p.stageName)
                        put("achievedReps", p.achievedReps)
                        put("cleanForm", p.cleanForm)
                        put("painReported", p.painReported)
                        put("recordedAtEpochMs", p.recordedAtEpochMs)
                    })
                }
            })
            put("plankRecords", JSONArray().apply {
                planks.forEach { p ->
                    put(JSONObject().apply {
                        put("stageIndex", p.stageIndex)
                        put("stageName", p.stageName)
                        put("holdSeconds", p.holdSeconds)
                        put("cleanForm", p.cleanForm)
                        put("recordedAtEpochMs", p.recordedAtEpochMs)
                    })
                }
            })
            put("cardioRecords", JSONArray().apply {
                cardio.forEach { c ->
                    put(JSONObject().apply {
                        put("exerciseId", c.exerciseId)
                        put("activityName", c.activityName)
                        put("durationSeconds", c.durationSeconds)
                        put("distanceKm", c.distanceKm ?: JSONObject.NULL)
                        put("caloriesEstimate", c.caloriesEstimate)
                        put("recordedAtEpochMs", c.recordedAtEpochMs)
                    })
                }
            })
            put("milestones", JSONArray().apply {
                milestones.forEach { m ->
                    put(JSONObject().apply {
                        put("id", m.id)
                        put("title", m.title)
                        put("description", m.description)
                        put("category", m.category)
                        put("achieved", m.achieved)
                        put("achievedAtEpochMs", m.achievedAtEpochMs ?: JSONObject.NULL)
                    })
                }
            })
            put("progressPhotosMetadata", JSONArray().apply {
                photos.forEach { ph ->
                    put(JSONObject().apply {
                        put("internalFilePath", ph.internalFilePath)
                        put("fileName", ph.fileName)
                        put("capturedAtEpochMs", ph.capturedAtEpochMs)
                        put("weightKgAtCapture", ph.weightKgAtCapture ?: JSONObject.NULL)
                        put("note", ph.note ?: JSONObject.NULL)
                    })
                }
            })
            put("personalGoals", JSONArray().apply {
                goals.forEach { g ->
                    put(JSONObject().apply {
                        put("goalType", g.goalType)
                        put("title", g.title)
                        put("targetValue", g.targetValue)
                        put("currentValue", g.currentValue)
                        put("unit", g.unit)
                        put("isActive", g.isActive)
                        put("createdAtEpochMs", g.createdAtEpochMs)
                        put("completedAtEpochMs", g.completedAtEpochMs ?: JSONObject.NULL)
                    })
                }
            })
        }.toString(2)
    }

    suspend fun restoreFromBackupJson(rawJson: String): Boolean = withContext(Dispatchers.IO) {
        return@withContext try {
            val root = JSONObject(rawJson)
            root.optJSONObject("profile")?.let { p ->
                db.userProfileDao().upsert(
                    UserProfileEntity(
                        id = 1,
                        name = p.optString("name", "Athlete"),
                        age = p.optInt("age", 28),
                        gender = p.optString("gender").takeIf { it.isNotBlank() },
                        heightCm = p.optDouble("heightCm", 172.0).toFloat(),
                        weightKg = p.optDouble("weightKg", 72.0).toFloat(),
                        experienceLevel = p.optString("experienceLevel", "BEGINNER"),
                        primaryGoal = p.optString("primaryGoal", "CALISTHENICS"),
                        availableEquipmentCsv = p.optString("availableEquipmentCsv", "NONE,MAT"),
                        workoutDaysCsv = p.optString("workoutDaysCsv", "1,3,5"),
                        dailyMinutes = p.optInt("dailyMinutes", 30)
                    )
                )
            }
            root.optJSONArray("weeklySchedule")?.let { arr ->
                val list = mutableListOf<WorkoutPlanDayEntity>()
                for (i in 0 until arr.length()) {
                    val o = arr.getJSONObject(i)
                    list.add(
                        WorkoutPlanDayEntity(
                            dayOfWeek = o.optInt("dayOfWeek", i + 1),
                            title = o.optString("title", "Workout"),
                            category = o.optString("category", "CALISTHENICS"),
                            muscleGroupsCsv = o.optString("muscleGroupsCsv", "FULL_BODY"),
                            difficulty = o.optString("difficulty", "BEGINNER"),
                            durationMinutes = o.optInt("durationMinutes", 30),
                            isRecoveryDay = o.optBoolean("isRecoveryDay", false),
                            exerciseIdsCsv = o.optString("exerciseIdsCsv", ""),
                            isCustom = o.optBoolean("isCustom", false)
                        )
                    )
                }
                if (list.isNotEmpty()) {
                    db.workoutPlanDao().clearAll()
                    db.workoutPlanDao().insertAll(list)
                }
            }
            root.optJSONArray("sessions")?.let { arr ->
                val list = mutableListOf<WorkoutSessionEntity>()
                for (i in 0 until arr.length()) {
                    val o = arr.getJSONObject(i)
                    list.add(
                        WorkoutSessionEntity(
                            planTitle = o.optString("planTitle", "Workout"),
                            category = o.optString("category", "CALISTHENICS"),
                            startedAtEpochMs = o.optLong("startedAtEpochMs", System.currentTimeMillis()),
                            completedAtEpochMs = o.optLong("completedAtEpochMs", System.currentTimeMillis()),
                            durationMinutes = o.optInt("durationMinutes", 25),
                            completedSets = o.optInt("completedSets", 6),
                            targetSets = o.optInt("targetSets", 6),
                            caloriesBurnedEstimate = o.optInt("caloriesBurnedEstimate", 180),
                            exercisesCompletedCsv = o.optString("exercisesCompletedCsv", ""),
                            averageRpe = o.optInt("averageRpe", 7),
                            painReported = o.optBoolean("painReported", false)
                        )
                    )
                }
                if (list.isNotEmpty()) {
                    db.workoutSessionDao().clearAll()
                    db.workoutSessionDao().insertAll(list)
                }
            }
            root.optJSONArray("measurements")?.let { arr ->
                val list = mutableListOf<BodyMeasurementEntity>()
                for (i in 0 until arr.length()) {
                    val o = arr.getJSONObject(i)
                    list.add(
                        BodyMeasurementEntity(
                            recordedAtEpochMs = o.optLong("recordedAtEpochMs", System.currentTimeMillis()),
                            weightKg = o.optDouble("weightKg", 72.0).toFloat(),
                            heightCm = o.optDouble("heightCm", 172.0).toFloat(),
                            waistCm = if (o.isNull("waistCm")) null else o.optDouble("waistCm").toFloat(),
                            chestCm = if (o.isNull("chestCm")) null else o.optDouble("chestCm").toFloat(),
                            armCm = if (o.isNull("armCm")) null else o.optDouble("armCm").toFloat(),
                            thighCm = if (o.isNull("thighCm")) null else o.optDouble("thighCm").toFloat(),
                            photoUri = null
                        )
                    )
                }
                if (list.isNotEmpty()) {
                    db.bodyMeasurementDao().clearAll()
                    db.bodyMeasurementDao().insertAll(list)
                }
            }
            root.optJSONArray("weightHistory")?.let { arr ->
                val list = mutableListOf<WeightHistoryEntity>()
                for (i in 0 until arr.length()) {
                    val o = arr.getJSONObject(i)
                    list.add(
                        WeightHistoryEntity(
                            weightKg = o.optDouble("weightKg", 72.0).toFloat(),
                            recordedAtEpochMs = o.optLong("recordedAtEpochMs", System.currentTimeMillis()),
                            note = if (o.isNull("note")) null else o.optString("note")
                        )
                    )
                }
                if (list.isNotEmpty()) {
                    db.weightHistoryDao().clearAll()
                    db.weightHistoryDao().insertAll(list)
                }
            }
            root.optJSONArray("calisthenicsProgress")?.let { arr ->
                val list = mutableListOf<CalisthenicsProgressEntity>()
                for (i in 0 until arr.length()) {
                    val o = arr.getJSONObject(i)
                    list.add(
                        CalisthenicsProgressEntity(
                            trackKey = o.optString("trackKey", "PUSH_UP"),
                            currentStageIndex = o.optInt("currentStageIndex", 0),
                            lastRepsOrSeconds = o.optInt("lastRepsOrSeconds", 0),
                            cleanFormConfirmed = o.optBoolean("cleanFormConfirmed", false),
                            consecutiveCleanSessions = o.optInt("consecutiveCleanSessions", 0)
                        )
                    )
                }
                if (list.isNotEmpty()) db.calisthenicsProgressDao().insertAll(list)
            }
            root.optJSONArray("plankRecords")?.let { arr ->
                val list = mutableListOf<PlankRecordEntity>()
                for (i in 0 until arr.length()) {
                    val o = arr.getJSONObject(i)
                    list.add(
                        PlankRecordEntity(
                            stageIndex = o.optInt("stageIndex", 0),
                            stageName = o.optString("stageName", "Plank"),
                            holdSeconds = o.optInt("holdSeconds", 30),
                            cleanForm = o.optBoolean("cleanForm", true),
                            recordedAtEpochMs = o.optLong("recordedAtEpochMs", System.currentTimeMillis())
                        )
                    )
                }
                if (list.isNotEmpty()) {
                    db.plankRecordDao().clearAll()
                    db.plankRecordDao().insertAll(list)
                }
            }
            root.optJSONArray("cardioRecords")?.let { arr ->
                val list = mutableListOf<CardioRecordEntity>()
                for (i in 0 until arr.length()) {
                    val o = arr.getJSONObject(i)
                    list.add(
                        CardioRecordEntity(
                            exerciseId = o.optString("exerciseId", "car_walking"),
                            activityName = o.optString("activityName", "Cardio"),
                            durationSeconds = o.optInt("durationSeconds", 600),
                            distanceKm = if (o.isNull("distanceKm")) null else o.optDouble("distanceKm").toFloat(),
                            caloriesEstimate = o.optInt("caloriesEstimate", 100),
                            recordedAtEpochMs = o.optLong("recordedAtEpochMs", System.currentTimeMillis())
                        )
                    )
                }
                if (list.isNotEmpty()) {
                    db.cardioRecordDao().clearAll()
                    db.cardioRecordDao().insertAll(list)
                }
            }
            root.optJSONArray("personalGoals")?.let { arr ->
                val list = mutableListOf<PersonalFitnessGoalEntity>()
                for (i in 0 until arr.length()) {
                    val o = arr.getJSONObject(i)
                    list.add(
                        PersonalFitnessGoalEntity(
                            goalType = o.optString("goalType", "CALISTHENICS"),
                            title = o.optString("title", "Personal Goal"),
                            targetValue = o.optDouble("targetValue", 30.0).toFloat(),
                            currentValue = o.optDouble("currentValue", 0.0).toFloat(),
                            unit = o.optString("unit", "min"),
                            isActive = o.optBoolean("isActive", true),
                            createdAtEpochMs = o.optLong("createdAtEpochMs", System.currentTimeMillis()),
                            completedAtEpochMs = if (o.isNull("completedAtEpochMs")) null else o.optLong("completedAtEpochMs")
                        )
                    )
                }
                if (list.isNotEmpty()) {
                    db.personalFitnessGoalDao().clearAll()
                    db.personalFitnessGoalDao().insertAll(list)
                }
            }
            prefs.setLastBackupEpoch(System.currentTimeMillis())
            prefs.setOnboardingComplete(true)
            true
        } catch (_: Exception) {
            false
        }
    }
}
