package com.fitplanner.ai.domain

import com.fitplanner.ai.data.local.entity.ExerciseEntity
import com.fitplanner.ai.data.local.entity.UserProfileEntity
import com.fitplanner.ai.data.local.entity.WorkoutPlanDayEntity

object WorkoutPlannerEngine {

    val dayNames = mapOf(
        1 to "Monday",
        2 to "Tuesday",
        3 to "Wednesday",
        4 to "Thursday",
        5 to "Friday",
        6 to "Saturday",
        7 to "Sunday"
    )

    fun warmupGuidance(category: String): List<String> = when (category) {
        "CALISTHENICS", "STRENGTH" -> listOf(
            "2 min brisk march or jumping jacks to elevate core temperature",
            "10 arm circles forward/backward + 10 scapular wall slides",
            "10 bodyweight squats + 8 world's greatest stretches (4/side)"
        )
        "CARDIO" -> listOf(
            "3 min easy pace walk or light spin",
            "10 ankle circles and calf pumps per side",
            "10 leg swings front-to-back and side-to-side"
        )
        else -> listOf(
            "2 min slow diaphragmatic nasal breathing",
            "Gentle neck, shoulder, and thoracic spine rotations"
        )
    }

    fun cooldownGuidance(): List<String> = listOf(
        "2 min slow walking or resting nasal breaths (4s inhale, 6s exhale)",
        "45s chest doorway or floor opener stretch",
        "45s hip flexor & hamstring stretch per side"
    )

    /**
     * Generates a balanced 7-day weekly schedule that:
     * - Respects user-selected workout days & daily available time
     * - Prevents training the exact same primary muscle group on consecutive days
     * - Automatically assigns recovery/mobility on non-training days
     */
    fun generateWeeklySchedule(
        profile: UserProfileEntity,
        allExercises: List<ExerciseEntity>
    ): List<WorkoutPlanDayEntity> {
        val selectedDays = profile.workoutDaysCsv
            .split(",")
            .mapNotNull { it.trim().toIntOrNull() }
            .filter { it in 1..7 }
            .toSet()
            .ifEmpty { setOf(1, 3, 5) }

        val equipmentSet = profile.availableEquipmentCsv
            .split(",")
            .map { it.trim() }
            .filter { it.isNotEmpty() }
            .toSet() + "NONE" + "MAT"

        val eligible = allExercises.filter { it.equipment in equipmentSet }

        val focusCycle = when (profile.primaryGoal) {
            "CALISTHENICS" -> listOf(
                Triple("Upper Push & Core", "CALISTHENICS", listOf("CHEST", "TRICEPS", "CORE")),
                Triple("Pull & Posterior Chain", "CALISTHENICS", listOf("BACK", "BICEPS")),
                Triple("Legs & Conditioning", "CALISTHENICS", listOf("LEGS", "FULL_BODY")),
                Triple("Mobility & Skill Control", "FLEXIBILITY", listOf("MOBILITY", "CORE"))
            )
            "LOSE_FAT", "ENDURANCE" -> listOf(
                Triple("Metabolic Cardio & Core", "CARDIO", listOf("CARDIO_SYSTEM", "CORE")),
                Triple("Full-Body Strength Circuit", "CALISTHENICS", listOf("CHEST", "LEGS", "BACK")),
                Triple("Endurance Conditioning", "CARDIO", listOf("CARDIO_SYSTEM", "FULL_BODY")),
                Triple("Active Mobility Flow", "FLEXIBILITY", listOf("MOBILITY"))
            )
            "FLEXIBILITY" -> listOf(
                Triple("Full-Body Mobility & Hips", "FLEXIBILITY", listOf("MOBILITY")),
                Triple("Postural Core & Stability", "CALISTHENICS", listOf("CORE", "BACK")),
                Triple("Shoulders & Spine Recovery", "FLEXIBILITY", listOf("MOBILITY"))
            )
            else -> listOf(
                Triple("Push Strength (Chest & Shoulders)", "STRENGTH", listOf("CHEST", "SHOULDERS", "TRICEPS")),
                Triple("Pull Strength (Back & Biceps)", "STRENGTH", listOf("BACK", "BICEPS")),
                Triple("Lower Body & Core", "STRENGTH", listOf("LEGS", "CORE")),
                Triple("Cardio & Mobility", "CARDIO", listOf("CARDIO_SYSTEM", "MOBILITY"))
            )
        }

        var cycleIdx = 0
        var previousMuscles = emptySet<String>()
        val maxExercises = when {
            profile.dailyMinutes <= 20 -> 3
            profile.dailyMinutes <= 35 -> 4
            else -> 5
        }

        return (1..7).map { day ->
            if (day !in selectedDays) {
                previousMuscles = emptySet()
                val recoveryIds = eligible.filter { it.category == "FLEXIBILITY" }.take(2).map { it.id }
                WorkoutPlanDayEntity(
                    dayOfWeek = day,
                    title = "Active Recovery & Mobility",
                    category = "FLEXIBILITY",
                    muscleGroupsCsv = "MOBILITY",
                    difficulty = "BEGINNER",
                    durationMinutes = 15,
                    isRecoveryDay = true,
                    exerciseIdsCsv = recoveryIds.joinToString(",")
                )
            } else {
                // Pick next focus avoiding overlap with yesterday's primary muscle groups
                var candidate = focusCycle[cycleIdx % focusCycle.size]
                for (attempt in focusCycle.indices) {
                    val tryCandidate = focusCycle[(cycleIdx + attempt) % focusCycle.size]
                    if (tryCandidate.third.none { it in previousMuscles }) {
                        candidate = tryCandidate
                        cycleIdx = cycleIdx + attempt + 1
                        break
                    }
                }
                if (candidate == focusCycle[(cycleIdx - 1).coerceAtLeast(0) % focusCycle.size]) {
                    // already advanced
                } else {
                    cycleIdx++
                }

                val targetMuscles = candidate.third
                previousMuscles = targetMuscles.toSet()

                val chosen = eligible
                    .filter { it.primaryMuscleGroup in targetMuscles || it.category == candidate.second }
                    .sortedBy {
                        when {
                            it.primaryMuscleGroup in targetMuscles -> 0
                            else -> 1
                        }
                    }
                    .take(maxExercises)

                WorkoutPlanDayEntity(
                    dayOfWeek = day,
                    title = candidate.first,
                    category = candidate.second,
                    muscleGroupsCsv = targetMuscles.joinToString(","),
                    difficulty = profile.experienceLevel,
                    durationMinutes = profile.dailyMinutes,
                    isRecoveryDay = false,
                    exerciseIdsCsv = chosen.joinToString(",") { it.id }
                )
            }
        }
    }

    /**
     * Checks if editing/adding a workout creates back-to-back overload on the same muscle group.
     */
    fun detectOvertrainingWarning(days: List<WorkoutPlanDayEntity>): String? {
        val sorted = days.sortedBy { it.dayOfWeek }
        for (i in 0 until sorted.lastIndex) {
            val today = sorted[i]
            val tomorrow = sorted[i + 1]
            if (today.isRecoveryDay || tomorrow.isRecoveryDay) continue
            val m1 = today.muscleGroupsCsv.split(",").map { it.trim() }.filter { it.isNotEmpty() && it != "MOBILITY" && it != "CARDIO_SYSTEM" }.toSet()
            val m2 = tomorrow.muscleGroupsCsv.split(",").map { it.trim() }.filter { it.isNotEmpty() && it != "MOBILITY" && it != "CARDIO_SYSTEM" }.toSet()
            val overlap = m1.intersect(m2)
            if (overlap.isNotEmpty()) {
                return "Consecutive ${overlap.joinToString("/")} load detected between ${dayNames[today.dayOfWeek]} and ${dayNames[tomorrow.dayOfWeek]}. Consider inserting a recovery day or rotating muscle groups."
            }
        }
        val activeCount = sorted.count { !it.isRecoveryDay }
        if (activeCount >= 7) {
            return "7 consecutive training days scheduled. At least 1–2 recovery days per week helps prevent overtraining and tendon strain."
        }
        return null
    }
}
