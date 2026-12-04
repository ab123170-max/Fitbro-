package com.fitplanner.ai.ui.navigation

import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.FitnessCenter
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.Psychology
import androidx.compose.material.icons.filled.ShowChart
import androidx.compose.material3.Icon
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import com.fitplanner.ai.data.local.entity.WorkoutPlanDayEntity
import com.fitplanner.ai.ui.screens.AiCoachScreen
import com.fitplanner.ai.ui.screens.HomeDashboardScreen
import com.fitplanner.ai.ui.screens.OnboardingScreen
import com.fitplanner.ai.ui.screens.ProfileScreen
import com.fitplanner.ai.ui.screens.ProgressScreen
import com.fitplanner.ai.ui.screens.WorkoutExecutionScreen
import com.fitplanner.ai.ui.screens.WorkoutsScreen
import com.fitplanner.ai.ui.viewmodel.FitPlannerViewModel

sealed class Dest(val route: String, val label: String, val icon: ImageVector) {
    data object Home : Dest("home", "Home", Icons.Filled.Home)
    data object Workouts : Dest("workouts", "Workouts", Icons.Filled.FitnessCenter)
    data object Progress : Dest("progress", "Progress", Icons.Filled.ShowChart)
    data object Coach : Dest("coach", "AI Coach", Icons.Filled.Psychology)
    data object Profile : Dest("profile", "Profile", Icons.Filled.Person)
}

@Composable
fun FitPlannerNavHost(viewModel: FitPlannerViewModel) {
    val onboardingComplete by viewModel.onboardingComplete.collectAsState()
    val profile by viewModel.userProfile.collectAsState()
    val weeklyPlan by viewModel.weeklyPlan.collectAsState()
    val exercises by viewModel.exercises.collectAsState()
    val sessions by viewModel.sessions.collectAsState()
    val measurements by viewModel.measurements.collectAsState()
    val weightHistory by viewModel.weightHistory.collectAsState()
    val progressions by viewModel.progressions.collectAsState()
    val plankRecords by viewModel.plankRecords.collectAsState()
    val cardioRecords by viewModel.cardioRecords.collectAsState()
    val milestones by viewModel.milestones.collectAsState()
    val progressPhotos by viewModel.progressPhotos.collectAsState()
    val personalGoals by viewModel.personalGoals.collectAsState()
    val reminders by viewModel.reminders.collectAsState()
    val darkMode by viewModel.darkMode.collectAsState()
    val onlineCoachEnabled by viewModel.onlineCoachEnabled.collectAsState()
    val lastBackupEpoch by viewModel.lastBackupEpoch.collectAsState()
    val coachMessages by viewModel.coachMessages.collectAsState()
    val coachBusy by viewModel.coachBusy.collectAsState()
    val lastEval by viewModel.lastProgressionEval.collectAsState()

    var activeExecutionDay by remember { mutableStateOf<WorkoutPlanDayEntity?>(null) }

    if (!onboardingComplete) {
        OnboardingScreen(onComplete = { viewModel.saveProfile(it, regeneratePlan = true) })
        return
    }

    if (activeExecutionDay != null) {
        WorkoutExecutionScreen(
            planDay = activeExecutionDay!!,
            allExercises = exercises,
            profile = profile,
            onSessionFinished = { session, setLogs, cardio ->
                viewModel.logCompletedSession(session, setLogs, cardio)
                activeExecutionDay = null
            },
            onCancel = { activeExecutionDay = null }
        )
        return
    }

    val navController = rememberNavController()
    val bottomTabs = listOf(Dest.Home, Dest.Workouts, Dest.Progress, Dest.Coach, Dest.Profile)
    val navBackStackEntry by navController.currentBackStackEntryAsState()
    val currentRoute = navBackStackEntry?.destination?.route

    Scaffold(
        bottomBar = {
            NavigationBar {
                bottomTabs.forEach { dest ->
                    NavigationBarItem(
                        selected = currentRoute == dest.route,
                        onClick = {
                            navController.navigate(dest.route) {
                                popUpTo(Dest.Home.route) { saveState = true }
                                launchSingleTop = true
                                restoreState = true
                            }
                        },
                        icon = { Icon(dest.icon, contentDescription = dest.label) },
                        label = { Text(dest.label) }
                    )
                }
            }
        }
    ) { innerPadding ->
        NavHost(
            navController = navController,
            startDestination = Dest.Home.route,
            modifier = Modifier.padding(innerPadding)
        ) {
            composable(Dest.Home.route) {
                HomeDashboardScreen(
                    profile = profile,
                    weeklyPlan = weeklyPlan,
                    sessions = sessions,
                    onStartTodayWorkout = { activeExecutionDay = it }
                )
            }
            composable(Dest.Workouts.route) {
                WorkoutsScreen(
                    exercises = exercises,
                    weeklyPlan = weeklyPlan,
                    progressions = progressions,
                    lastEval = lastEval,
                    onStartDay = { activeExecutionDay = it },
                    onRegeneratePlan = { viewModel.regenerateWeeklyPlan() },
                    onDeletePlanDay = { viewModel.deletePlanDay(it) },
                    onToggleRecoveryDay = { day ->
                        viewModel.savePlanDay(
                            day.copy(
                                isRecoveryDay = !day.isRecoveryDay,
                                title = if (!day.isRecoveryDay) "Active Recovery & Mobility" else "Custom Training Session"
                            )
                        )
                    },
                    onEvaluateProgression = { track, value, clean, pain ->
                        viewModel.evaluateCalisthenics(track, value, clean, pain)
                    }
                )
            }
            composable(Dest.Progress.route) {
                ProgressScreen(
                    profile = profile,
                    measurements = measurements,
                    weightHistory = weightHistory,
                    sessions = sessions,
                    plankRecords = plankRecords,
                    cardioRecords = cardioRecords,
                    milestones = milestones,
                    progressPhotos = progressPhotos,
                    personalGoals = personalGoals,
                    onLogMeasurement = { m, uri -> viewModel.logMeasurement(m, uri) },
                    onLogCardio = { viewModel.logCardio(it) },
                    onSaveGoal = { viewModel.saveGoal(it) }
                )
            }
            composable(Dest.Coach.route) {
                AiCoachScreen(
                    messages = coachMessages,
                    isBusy = coachBusy,
                    onSendPrompt = { viewModel.askAiCoach(it) }
                )
            }
            composable(Dest.Profile.route) {
                ProfileScreen(
                    profile = profile,
                    darkMode = darkMode,
                    onlineCoachEnabled = onlineCoachEnabled,
                    lastBackupEpoch = lastBackupEpoch,
                    reminders = reminders,
                    onToggleDarkMode = { viewModel.toggleDarkMode(it) },
                    onToggleOnlineCoach = { viewModel.toggleOnlineCoach(it) },
                    onSaveProfile = { viewModel.saveProfile(it, regeneratePlan = false) },
                    onToggleReminder = { rem, enabled -> viewModel.toggleReminder(rem, enabled) },
                    onExportFullJson = { viewModel.exportBackupJson() },
                    onExportHistoryJson = { viewModel.exportWorkoutHistoryJson() },
                    onRestoreJson = { viewModel.restoreBackupJson(it) }
                )
            }
        }
    }
}
