package com.fitplanner.ai.data.model

enum class FitnessGoal(val label: String, val summary: String) {
    LOSE_FAT("Lose Body Fat", "Preserve lean mass while sustaining an active caloric deficit."),
    BUILD_MUSCLE("Build Muscle", "Progressive hypertrophy across push, pull, and lower-body patterns."),
    STRENGTH("Improve Strength", "Controlled mechanical tension and compound movement mastery."),
    CALISTHENICS("Master Calisthenics", "Relative bodyweight strength from foundational holds to full skills."),
    ENDURANCE("Cardio Endurance", "Aerobic capacity, work-to-rest stamina, and heart-health pacing."),
    FLEXIBILITY("Develop Flexibility", "Joint range of motion, mobility, and active recovery.")
}

enum class ExperienceLevel(val label: String) {
    BEGINNER("Beginner"),
    INTERMEDIATE("Intermediate"),
    ADVANCED("Advanced")
}

enum class WorkoutCategory(val label: String) {
    CALISTHENICS("Calisthenics"),
    STRENGTH("Strength Training"),
    CARDIO("Cardio"),
    FLEXIBILITY("Flexibility")
}

enum class DifficultyLevel(val label: String, val rank: Int) {
    BEGINNER("Beginner", 1),
    INTERMEDIATE("Intermediate", 2),
    ADVANCED("Advanced", 3)
}

enum class MuscleGroup(val label: String) {
    CHEST("Chest"),
    BACK("Back"),
    SHOULDERS("Shoulders"),
    BICEPS("Biceps"),
    TRICEPS("Triceps"),
    LEGS("Legs"),
    CORE("Core"),
    FULL_BODY("Full Body"),
    CARDIO_SYSTEM("Cardiovascular"),
    MOBILITY("Mobility & Recovery")
}

enum class EquipmentType(val label: String) {
    NONE("No Equipment"),
    PULL_UP_BAR("Pull-up Bar"),
    DIP_BARS("Parallel / Dip Bars"),
    DUMBBELLS("Dumbbells"),
    RESISTANCE_BAND("Resistance Band"),
    JUMP_ROPE("Jump Rope"),
    BIKE("Bicycle / Stationary Bike"),
    MAT("Exercise Mat")
}

enum class ProgressionTrack(val label: String) {
    CHIN_UP("Chin-Up Progression"),
    PUSH_UP("Push-Up Progression"),
    PLANK("Plank Progression")
}
