package com.fitplanner.ai.ui.viewmodel

import android.app.Application
import android.net.Uri
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import com.fitplanner.ai.ai.GeminiCoachService
import com.fitplanner.ai.data.local.entity.BodyMeasurementEntity
import com.fitplanner.ai.data.local.entity.CalisthenicsProgressEntity
import com.fitplanner.ai.data.local.entity.CardioRecordEntity
import com.fitplanner.ai.data.local.entity.ExerciseEntity
import com.fitplanner.ai.data.local.entity.ExerciseSetLogEntity
import com.fitplanner.ai.data.local.entity.FitnessMilestoneEntity
import com.fitplanner.ai.data.local.entity.PersonalFitnessGoalEntity
import com.fitplanner.ai.data.local.entity.PlankRecordEntity
import com.fitplanner.ai.data.local.entity.ProgressPhotoEntity
import com.fitplanner.ai.data.local.entity.ReminderPreferenceEntity
import com.fitplanner.ai.data.local.entity.UserProfileEntity
import com.fitplanner.ai.data.local.entity.WeightHistoryEntity
import com.fitplanner.ai.data.local.entity.WorkoutPlanDayEntity
import com.fitplanner.ai.data.local.entity.WorkoutSessionEntity
import com.fitplanner.ai.data.repository.FitPlannerRepository
import com.fitplanner.ai.domain.ProgressionEvaluation
import com.fitplanner.ai.worker.ReminderScheduler
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

data class CoachChatMessage(
    val id: Long = System.currentTimeMillis(),
    val isUser: Boolean,
    val text: String
)

class FitPlannerViewModel(
    private val app: Application,
    private val repo: FitPlannerRepository
) : AndroidViewModel(app) {

    private val coachService = GeminiCoachService()

    val onboardingComplete: StateFlow<Boolean> = repo.prefs.onboardingComplete
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), false)

    val darkMode: StateFlow<Boolean> = repo.prefs.darkMode
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), false)

    val lastBackupEpoch: StateFlow<Long> = repo.prefs.lastBackupEpoch
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), 0L)

    val onlineCoachEnabled: StateFlow<Boolean> = repo.prefs.onlineCoachEnabled
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), false)

    val userProfile: StateFlow<UserProfileEntity?> = repo.userProfile
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), null)

    val exercises: StateFlow<List<ExerciseEntity>> = repo.exercises
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val weeklyPlan: StateFlow<List<WorkoutPlanDayEntity>> = repo.weeklyPlan
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val sessions: StateFlow<List<WorkoutSessionEntity>> = repo.workoutSessions
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val setLogs: StateFlow<List<ExerciseSetLogEntity>> = repo.setLogs
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val measurements: StateFlow<List<BodyMeasurementEntity>> = repo.bodyMeasurements
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val weightHistory: StateFlow<List<WeightHistoryEntity>> = repo.weightHistory
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val progressions: StateFlow<List<CalisthenicsProgressEntity>> = repo.calisthenicsProgress
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val plankRecords: StateFlow<List<PlankRecordEntity>> = repo.plankRecords
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val cardioRecords: StateFlow<List<CardioRecordEntity>> = repo.cardioRecords
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val milestones: StateFlow<List<FitnessMilestoneEntity>> = repo.milestones
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val progressPhotos: StateFlow<List<ProgressPhotoEntity>> = repo.progressPhotos
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val personalGoals: StateFlow<List<PersonalFitnessGoalEntity>> = repo.personalGoals
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val reminders: StateFlow<List<ReminderPreferenceEntity>> = repo.reminders
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    private val _coachMessages = MutableStateFlow(
        listOf(
            CoachChatMessage(
                isUser = false,
                text = "Welcome to FitPlanner AI Coach. All workout logs, body metrics, and plans are stored exclusively on your device. Ask me for workout adjustments, progressive overload tips, or form cues."
            )
        )
    )
    val coachMessages: StateFlow<List<CoachChatMessage>> = _coachMessages.asStateFlow()

    private val _coachBusy = MutableStateFlow(false)
    val coachBusy: StateFlow<Boolean> = _coachBusy.asStateFlow()

    private val _lastProgressionEval = MutableStateFlow<ProgressionEvaluation?>(null)
    val lastProgressionEval: StateFlow<ProgressionEvaluation?> = _lastProgressionEval.asStateFlow()

    fun toggleDarkMode(enabled: Boolean) {
        viewModelScope.launch { repo.prefs.setDarkMode(enabled) }
    }

    fun toggleOnlineCoach(enabled: Boolean) {
        viewModelScope.launch { repo.prefs.setOnlineCoachEnabled(enabled) }
    }

    fun saveProfile(profile: UserProfileEntity, regeneratePlan: Boolean) {
        viewModelScope.launch { repo.saveProfileAndGeneratePlan(profile, regeneratePlan) }
    }

    fun regenerateWeeklyPlan() {
        viewModelScope.launch { repo.regenerateSmartPlan() }
    }

    fun savePlanDay(day: WorkoutPlanDayEntity) {
        viewModelScope.launch { repo.upsertPlanDay(day) }
    }

    fun deletePlanDay(dayId: Long) {
        viewModelScope.launch { repo.deletePlanDay(dayId) }
    }

    fun logCompletedSession(
        session: WorkoutSessionEntity,
        setLogs: List<ExerciseSetLogEntity>,
        cardioEntries: List<CardioRecordEntity>
    ) {
        viewModelScope.launch { repo.recordWorkoutSessionWithSets(session, setLogs, cardioEntries) }
    }

    fun logMeasurement(measurement: BodyMeasurementEntity, photoUri: Uri?, note: String? = null) {
        viewModelScope.launch { repo.logBodyMeasurement(measurement, photoUri, note) }
    }

    fun logCardio(record: CardioRecordEntity) {
        viewModelScope.launch { repo.logCardioRecord(record) }
    }

    fun saveGoal(goal: PersonalFitnessGoalEntity) {
        viewModelScope.launch { repo.savePersonalGoal(goal) }
    }

    fun evaluateCalisthenics(trackKey: String, value: Int, cleanForm: Boolean, painReported: Boolean) {
        viewModelScope.launch {
            _lastProgressionEval.value = repo.evaluateAndSaveCalisthenics(trackKey, value, cleanForm, painReported)
        }
    }

    fun toggleReminder(item: ReminderPreferenceEntity, enabled: Boolean) {
        viewModelScope.launch {
            val updated = item.copy(enabled = enabled)
            repo.updateReminder(updated)
            val all = reminders.value.map { if (it.reminderKey == item.reminderKey) updated else it }
            ReminderScheduler.syncReminders(app, all)
        }
    }

    fun askAiCoach(prompt: String) {
        if (prompt.isBlank()) return
        val userMsg = CoachChatMessage(isUser = true, text = prompt.trim())
        _coachMessages.value = _coachMessages.value + userMsg
        _coachBusy.value = true

        viewModelScope.launch {
            val reply = coachService.askCoach(
                userMessage = prompt.trim(),
                onlineCoachEnabled = onlineCoachEnabled.value,
                profile = userProfile.value,
                sessions = sessions.value,
                measurements = measurements.value,
                progressions = progressions.value,
                weeklyPlan = weeklyPlan.value
            )
            _coachMessages.value = _coachMessages.value + CoachChatMessage(isUser = false, text = reply)
            _coachBusy.value = false
        }
    }

    suspend fun exportBackupJson(): String = repo.exportBackupJson()

    suspend fun exportWorkoutHistoryJson(): String = repo.exportWorkoutHistoryJson()

    suspend fun restoreBackupJson(json: String): Boolean = repo.restoreFromBackupJson(json)
}

class FitPlannerViewModelFactory(
    private val app: Application,
    private val repo: FitPlannerRepository
) : ViewModelProvider.Factory {
    @Suppress("UNCHECKED_CAST")
    override fun <T : ViewModel> create(modelClass: Class<T>): T {
        return FitPlannerViewModel(app, repo) as T
    }
}
