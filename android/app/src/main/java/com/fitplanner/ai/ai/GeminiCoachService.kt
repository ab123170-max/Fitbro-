package com.fitplanner.ai.ai

import com.fitplanner.ai.BuildConfig
import com.fitplanner.ai.data.local.entity.BodyMeasurementEntity
import com.fitplanner.ai.data.local.entity.CalisthenicsProgressEntity
import com.fitplanner.ai.data.local.entity.UserProfileEntity
import com.fitplanner.ai.data.local.entity.WorkoutPlanDayEntity
import com.fitplanner.ai.data.local.entity.WorkoutSessionEntity
import com.fitplanner.ai.domain.CalisthenicsProgressionEngine
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONArray
import org.json.JSONObject
import java.util.concurrent.TimeUnit

class GeminiCoachService {

    private val client = OkHttpClient.Builder()
        .connectTimeout(12, TimeUnit.SECONDS)
        .readTimeout(25, TimeUnit.SECONDS)
        .build()

    suspend fun askCoach(
        userMessage: String,
        onlineCoachEnabled: Boolean,
        profile: UserProfileEntity?,
        sessions: List<WorkoutSessionEntity>,
        measurements: List<BodyMeasurementEntity>,
        progressions: List<CalisthenicsProgressEntity>,
        weeklyPlan: List<WorkoutPlanDayEntity>
    ): String = withContext(Dispatchers.IO) {
        val baseUrl = BuildConfig.COACH_BASE_URL.trim()
        if (onlineCoachEnabled && baseUrl.isNotEmpty()) {
            try {
                // Only send anonymized workout metrics when user explicitly opts in to online coaching
                val payload = JSONObject().apply {
                    put("message", userMessage)
                    put("context", buildAnonymizedContextJson(profile, sessions, measurements, progressions, weeklyPlan))
                }
                val request = Request.Builder()
                    .url("${baseUrl.trimEnd('/')}/api/coach")
                    .post(payload.toString().toRequestBody("application/json".toMediaType()))
                    .build()

                client.newCall(request).execute().use { response ->
                    if (response.isSuccessful) {
                        val bodyStr = response.body?.string().orEmpty()
                        val json = JSONObject(bodyStr)
                        val reply = json.optString("reply", "")
                        if (reply.isNotBlank()) return@withContext reply
                    }
                }
            } catch (_: Exception) {
                // Fall back seamlessly to local offline coach engine
            }
        }

        buildOfflineCoachReply(userMessage, profile, sessions, progressions, weeklyPlan)
    }

    private fun buildAnonymizedContextJson(
        profile: UserProfileEntity?,
        sessions: List<WorkoutSessionEntity>,
        measurements: List<BodyMeasurementEntity>,
        progressions: List<CalisthenicsProgressEntity>,
        weeklyPlan: List<WorkoutPlanDayEntity>
    ): JSONObject = JSONObject().apply {
        if (profile != null) {
            put("goal", profile.primaryGoal)
            put("experience", profile.experienceLevel)
            put("dailyMinutes", profile.dailyMinutes)
        }
        put("recentSessionsCount", sessions.size)
        put("painReportedRecently", sessions.take(5).any { it.painReported })
        put("plannedTrainingDays", weeklyPlan.count { !it.isRecoveryDay })
        put("hasMeasurements", measurements.isNotEmpty())
        put("progressions", JSONArray().apply {
            progressions.forEach {
                put(JSONObject().apply {
                    put("track", it.trackKey)
                    put("stageIndex", it.currentStageIndex)
                    put("cleanForm", it.cleanFormConfirmed)
                })
            }
        })
    }

    fun buildOfflineCoachReply(
        query: String,
        profile: UserProfileEntity?,
        sessions: List<WorkoutSessionEntity>,
        progressions: List<CalisthenicsProgressEntity>,
        weeklyPlan: List<WorkoutPlanDayEntity>
    ): String {
        val q = query.lowercase()
        val recentSessions = sessions.take(7)
        val painRecent = recentSessions.any { it.painReported }
        val completedThisWeek = recentSessions.size

        if (q.contains("pain") || q.contains("injur") || q.contains("hurt") || q.contains("doctor") || painRecent) {
            return "Safety Note: FitPlanner AI cannot diagnose medical conditions or injuries. If you are experiencing sharp, persistent, or radiating pain, pause the aggravating movement and consult a qualified physician or physical therapist. When pain-free, prioritize light mobility or low-impact walking."
        }

        if (q.contains("consistency") || q.contains("history") || q.contains("analy")) {
            return if (recentSessions.isEmpty()) {
                "You haven't logged any sessions yet—start with today's planned ${profile?.dailyMinutes ?: 30}-minute session so we can establish your baseline consistency and progressive overload."
            } else {
                val avgMinutes = recentSessions.map { it.durationMinutes }.average().toInt()
                if (completedThisWeek < 3) {
                    "Your recent frequency is below 3 sessions/week. Try anchoring shorter 20-minute workouts on fixed days to build consistency."
                } else {
                    "Strong consistency with $completedThisWeek logged sessions averaging $avgMinutes minutes. Keep at least 1–2 recovery days between high-intensity sessions."
                }
            }
        }

        if (q.contains("overload") || q.contains("progress") || q.contains("chin") || q.contains("push") || q.contains("plank")) {
            val summary = progressions.joinToString("\n") { p ->
                val stages = CalisthenicsProgressionEngine.stagesForTrack(p.trackKey)
                val currentStage = stages[p.currentStageIndex.coerceIn(0, stages.lastIndex)]
                "- ${p.trackKey.replace("_", "-")}: ${currentStage.name} (${currentStage.targetLabel}) — ${currentStage.formCue}"
            }
            return "Current Calisthenics Progression Status (Offline Coach):\n$summary\n\nRule: Only advance to the next variation after meeting the target cleanly for 2 consecutive sessions with zero form breakdown."
        }

        if (q.contains("recovery") || q.contains("rest")) {
            val recoveryDays = weeklyPlan.count { it.isRecoveryDay }
            return "Your current weekly plan includes $recoveryDays recovery days. Prioritize 7–9 hours of sleep, hydration, and light mobility flows on non-lifting days. Never force high-intensity sets when deeply fatigued."
        }

        return "Offline Coach Ready: Based on your ${profile?.primaryGoal?.lowercase()?.replace("_", " ") ?: "fitness"} goal (${profile?.dailyMinutes ?: 30} min/day), focus on textbook form first, warm up for 3–5 minutes before every session, and gradually increase reps only when the final rep remains controlled. All data remains strictly on your device."
    }
}
