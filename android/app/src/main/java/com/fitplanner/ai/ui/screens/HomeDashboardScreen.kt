package com.fitplanner.ai.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.fitplanner.ai.data.local.entity.UserProfileEntity
import com.fitplanner.ai.data.local.entity.WorkoutPlanDayEntity
import com.fitplanner.ai.data.local.entity.WorkoutSessionEntity
import com.fitplanner.ai.data.model.FitnessGoal
import java.util.Calendar

@Composable
fun HomeDashboardScreen(
    profile: UserProfileEntity?,
    weeklyPlan: List<WorkoutPlanDayEntity>,
    sessions: List<WorkoutSessionEntity>,
    onStartTodayWorkout: (WorkoutPlanDayEntity) -> Unit
) {
    val cal = Calendar.getInstance()
    val hour = cal.get(Calendar.HOUR_OF_DAY)
    val greeting = when {
        hour < 12 -> "Good morning"
        hour < 17 -> "Good afternoon"
        else -> "Good evening"
    }
    val dayOfWeekMon1 = ((cal.get(Calendar.DAY_OF_WEEK) + 5) % 7) + 1
    val todayPlan = weeklyPlan.firstOrNull { it.dayOfWeek == dayOfWeekMon1 } ?: weeklyPlan.firstOrNull()

    val recent7DaysCutoff = System.currentTimeMillis() - 7L * 24 * 60 * 60 * 1000
    val weeklySessions = sessions.filter { it.completedAtEpochMs >= recent7DaysCutoff }
    val plannedActiveDays = weeklyPlan.count { !it.isRecoveryDay }.coerceAtLeast(1)
    val completionPct = ((weeklySessions.size.toFloat() / plannedActiveDays) * 100).toInt().coerceIn(0, 100)
    val estimatedCalories = weeklySessions.sumOf { it.caloriesBurnedEstimate }
    val weeklyMinutes = weeklySessions.sumOf { it.durationMinutes }

    val goalLabel = FitnessGoal.entries.firstOrNull { it.name == profile?.primaryGoal }?.label ?: "Master Calisthenics"

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        Text("$greeting, ${profile?.name ?: "Athlete"}", style = MaterialTheme.typography.headlineLarge)
        Text("Current Goal: $goalLabel", style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)

        // Hero Today's Workout Card
        Card(
            shape = RoundedCornerShape(24.dp),
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
            modifier = Modifier.fillMaxWidth()
        ) {
            Column(modifier = Modifier.padding(20.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text("Today's Workout", style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.primary)
                Text(todayPlan?.title ?: "Adaptive Bodyweight Session", style = MaterialTheme.typography.headlineMedium)
                Text(
                    "${todayPlan?.durationMinutes ?: 30} min · ${todayPlan?.category ?: "CALISTHENICS"} · ${todayPlan?.difficulty ?: "BEGINNER"}",
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
                LinearProgressIndicator(
                    progress = { completionPct / 100f },
                    modifier = Modifier.fillMaxWidth().height(8.dp)
                )
                Text("Weekly completion: $completionPct% (${weeklySessions.size}/$plannedActiveDays sessions)", style = MaterialTheme.typography.labelMedium)

                Spacer(Modifier.height(4.dp))
                Button(
                    onClick = { if (todayPlan != null) onStartTodayWorkout(todayPlan) },
                    enabled = todayPlan != null,
                    modifier = Modifier.fillMaxWidth().height(52.dp),
                    shape = RoundedCornerShape(16.dp)
                ) {
                    Text("START WORKOUT", fontWeight = FontWeight.Bold)
                }
            }
        }

        // Metrics Grid
        Row(horizontalArrangement = Arrangement.spacedBy(12.dp), modifier = Modifier.fillMaxWidth()) {
            DashboardMetricCard("Daily Activity", "${weeklyMinutes} min", "This week", Modifier.weight(1f))
            DashboardMetricCard("Calories (Est.)", "$estimatedCalories kcal", "Weekly burn", Modifier.weight(1f))
        }
        Row(horizontalArrangement = Arrangement.spacedBy(12.dp), modifier = Modifier.fillMaxWidth()) {
            DashboardMetricCard("Workout Streak", "${weeklySessions.size} days", "Active rhythm", Modifier.weight(1f))
            DashboardMetricCard("Current Weight", "${profile?.weightKg ?: 74f} kg", "Tracked locally", Modifier.weight(1f))
        }

        Card(
            shape = RoundedCornerShape(20.dp),
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
            modifier = Modifier.fillMaxWidth()
        ) {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                Text("Next Fitness Milestone", style = MaterialTheme.typography.titleMedium)
                Text(
                    "Complete ${plannedActiveDays} clean sessions this week with proper form to unlock progressive overload.",
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
        }
    }
}

@Composable
private fun DashboardMetricCard(
    title: String,
    value: String,
    subtitle: String,
    modifier: Modifier = Modifier
) {
    Card(
        shape = RoundedCornerShape(20.dp),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
        modifier = modifier
    ) {
        Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
            Text(title, style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
            Text(value, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
            Text(subtitle, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
    }
}
