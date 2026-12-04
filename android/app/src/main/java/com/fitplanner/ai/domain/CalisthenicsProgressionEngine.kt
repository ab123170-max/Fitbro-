package com.fitplanner.ai.domain

import com.fitplanner.ai.data.local.entity.CalisthenicsProgressEntity

data class ProgressionStage(
    val index: Int,
    val name: String,
    val targetLabel: String,
    val targetThreshold: Int,
    val isTimeBased: Boolean,
    val formCue: String
)

data class ProgressionEvaluation(
    val updatedProgress: CalisthenicsProgressEntity,
    val decisionTitle: String,
    val decisionReason: String,
    val advanced: Boolean,
    val deloaded: Boolean
)

object CalisthenicsProgressionEngine {

    val chinUpStages = listOf(
        ProgressionStage(0, "Dead Hangs", "3 x 30s hang", 30, true, "Depress shoulders away from ears, full grip, zero swinging."),
        ProgressionStage(1, "Scapular Pull-Ups", "3 x 10 reps", 10, false, "Keep arms straight while pulling shoulder blades down and back."),
        ProgressionStage(2, "Assisted Chin-Ups", "3 x 8 reps", 8, false, "Use band or foot support only enough to control full range."),
        ProgressionStage(3, "Negative Chin-Ups", "3 x 5 reps (4s descent)", 5, false, "Lower slowly over 4 full seconds to full elbow extension."),
        ProgressionStage(4, "Full Chin-Ups", "3 x 3-5 clean reps", 4, false, "Chin clears bar cleanly without kipping or neck craning."),
        ProgressionStage(5, "Multiple Chin-Ups", "3 x 8-12 clean reps", 8, false, "Controlled tempo on every rep with zero hip swing.")
    )

    val pushUpStages = listOf(
        ProgressionStage(0, "Wall Push-Ups", "3 x 15 reps", 15, false, "Body straight from heels to head; elbows angled 45 degrees."),
        ProgressionStage(1, "Incline Push-Ups", "3 x 12 reps", 12, false, "Hands on sturdy bench; chest touches edge cleanly."),
        ProgressionStage(2, "Knee Push-Ups", "3 x 12 reps", 12, false, "Hips extended in line with knees and shoulders—never pike."),
        ProgressionStage(3, "Standard Push-Ups", "3 x 10 reps", 10, false, "Full chest depth, braced glutes and core, clean lockout."),
        ProgressionStage(4, "Diamond Push-Ups", "3 x 8 reps", 8, false, "Index fingers and thumbs near center, elbows track close."),
        ProgressionStage(5, "Advanced Push-Up Variations", "3 x 8+ reps (Decline / Archer)", 8, false, "Explosive press or archer shift with rock-solid trunk stability.")
    )

    val plankStages = listOf(
        ProgressionStage(0, "15s Forearm Plank", "3 x 15 sec", 15, true, "Neutral spine, posterior pelvic tilt, steady breathing."),
        ProgressionStage(1, "20s Forearm Plank", "3 x 20 sec", 20, true, "Squeeze quads and glutes; keep ribs tucked."),
        ProgressionStage(2, "30s Forearm Plank", "3 x 30 sec", 30, true, "Zero lower-back sag; elbows stacked under shoulders."),
        ProgressionStage(3, "45s Forearm Plank", "3 x 45 sec", 45, true, "Maintain full-body tension without breath holding."),
        ProgressionStage(4, "60s Forearm Plank", "3 x 60 sec", 60, true, "Consistent hip alignment from start to finish."),
        ProgressionStage(5, "90s Forearm Plank", "2 x 90 sec", 90, true, "Control shoulder endurance without shrugging."),
        ProgressionStage(6, "120s Forearm Plank", "2 x 120 sec", 120, true, "Brace deep core; halt immediately if lumbar spine dips."),
        ProgressionStage(7, "180s Mastery Plank", "1 x 180 sec", 180, true, "Elite isometric midline stability.")
    )

    fun stagesForTrack(trackKey: String): List<ProgressionStage> = when (trackKey) {
        "CHIN_UP" -> chinUpStages
        "PUSH_UP" -> pushUpStages
        "PLANK" -> plankStages
        else -> pushUpStages
    }

    /**
     * Form-first adaptive progression:
     * - NEVER advances if cleanForm == false or painReported == true.
     * - Requires meeting target reps/seconds with confirmed proper form for 2 consecutive sessions (or exceeding target cleanly).
     * - Automatically steps down 1 stage if user reports pain or achieves < 50% of target.
     */
    fun evaluatePerformance(
        current: CalisthenicsProgressEntity,
        achievedValue: Int,
        cleanForm: Boolean,
        painReported: Boolean
    ): ProgressionEvaluation {
        val stages = stagesForTrack(current.trackKey)
        val safeIdx = current.currentStageIndex.coerceIn(0, stages.lastIndex)
        val stage = stages[safeIdx]

        if (painReported) {
            val regressedIdx = (safeIdx - 1).coerceAtLeast(0)
            val updated = current.copy(
                currentStageIndex = regressedIdx,
                lastRepsOrSeconds = achievedValue,
                cleanFormConfirmed = false,
                consecutiveCleanSessions = 0,
                updatedAtEpochMs = System.currentTimeMillis()
            )
            return ProgressionEvaluation(
                updatedProgress = updated,
                decisionTitle = "Safety Step-Down Applied",
                decisionReason = "Pain or joint discomfort was reported. Difficulty is stepped down to ${stages[regressedIdx].name}. Stop training through pain and consult a healthcare professional if discomfort persists.",
                advanced = false,
                deloaded = regressedIdx < safeIdx
            )
        }

        if (!cleanForm) {
            val shouldDeload = achievedValue < (stage.targetThreshold / 2).coerceAtLeast(1) && safeIdx > 0
            val nextIdx = if (shouldDeload) safeIdx - 1 else safeIdx
            val updated = current.copy(
                currentStageIndex = nextIdx,
                lastRepsOrSeconds = achievedValue,
                cleanFormConfirmed = false,
                consecutiveCleanSessions = 0,
                updatedAtEpochMs = System.currentTimeMillis()
            )
            return ProgressionEvaluation(
                updatedProgress = updated,
                decisionTitle = if (shouldDeload) "Adjusted for Form Mastery" else "Hold Current Stage",
                decisionReason = if (shouldDeload) {
                    "Form broke down below half the target volume. Stepping back to ${stages[nextIdx].name} builds safer strength."
                } else {
                    "Form quality comes first. Stay on ${stage.name} until every rep or second is completed with strict posture."
                },
                advanced = false,
                deloaded = shouldDeload
            )
        }

        val metTarget = achievedValue >= stage.targetThreshold
        if (!metTarget) {
            val updated = current.copy(
                lastRepsOrSeconds = achievedValue,
                cleanFormConfirmed = true,
                consecutiveCleanSessions = 0,
                updatedAtEpochMs = System.currentTimeMillis()
            )
            return ProgressionEvaluation(
                updatedProgress = updated,
                decisionTitle = "Solid Form — Build Volume",
                decisionReason = "Good technique! Continue at ${stage.name} until you reach ${stage.targetLabel} cleanly.",
                advanced = false,
                deloaded = false
            )
        }

        val newStreak = current.consecutiveCleanSessions + 1
        val canAdvance = (newStreak >= 2 || achievedValue >= (stage.targetThreshold * 1.25f).toInt()) && safeIdx < stages.lastIndex

        return if (canAdvance) {
            val nextStage = stages[safeIdx + 1]
            val updated = current.copy(
                currentStageIndex = nextStage.index,
                lastRepsOrSeconds = achievedValue,
                cleanFormConfirmed = true,
                consecutiveCleanSessions = 0,
                updatedAtEpochMs = System.currentTimeMillis()
            )
            ProgressionEvaluation(
                updatedProgress = updated,
                decisionTitle = "Level Up: ${nextStage.name}",
                decisionReason = "Target met with verified clean form! Unlocked ${nextStage.name} (${nextStage.targetLabel}).",
                advanced = true,
                deloaded = false
            )
        } else {
            val updated = current.copy(
                lastRepsOrSeconds = achievedValue,
                cleanFormConfirmed = true,
                consecutiveCleanSessions = newStreak,
                updatedAtEpochMs = System.currentTimeMillis()
            )
            ProgressionEvaluation(
                updatedProgress = updated,
                decisionTitle = if (safeIdx == stages.lastIndex) "Mastery Maintained" else "1 More Clean Session to Advance",
                decisionReason = if (safeIdx == stages.lastIndex) {
                    "Top progression stage mastered with clean form. Focus on smooth tempo and consistency."
                } else {
                    "Target achieved with proper form! Complete one more clean session at ${stage.name} to advance safely."
                },
                advanced = false,
                deloaded = false
            )
        }
    }
}
