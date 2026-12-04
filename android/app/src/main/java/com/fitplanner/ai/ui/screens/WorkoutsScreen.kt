package com.fitplanner.ai.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Checkbox
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Tab
import androidx.compose.material3.TabRow
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.fitplanner.ai.data.local.entity.CalisthenicsProgressEntity
import com.fitplanner.ai.data.local.entity.ExerciseEntity
import com.fitplanner.ai.data.local.entity.WorkoutPlanDayEntity
import com.fitplanner.ai.data.model.WorkoutCategory
import com.fitplanner.ai.domain.CalisthenicsProgressionEngine
import com.fitplanner.ai.domain.ProgressionEvaluation
import com.fitplanner.ai.domain.WorkoutPlannerEngine

@Composable
fun WorkoutsScreen(
    exercises: List<ExerciseEntity>,
    weeklyPlan: List<WorkoutPlanDayEntity>,
    progressions: List<CalisthenicsProgressEntity>,
    lastEval: ProgressionEvaluation?,
    onStartDay: (WorkoutPlanDayEntity) -> Unit,
    onRegeneratePlan: () -> Unit,
    onDeletePlanDay: (Long) -> Unit,
    onToggleRecoveryDay: (WorkoutPlanDayEntity) -> Unit,
    onEvaluateProgression: (trackKey: String, value: Int, cleanForm: Boolean, painReported: Boolean) -> Unit
) {
    var selectedTab by remember { mutableIntStateOf(0) }
    val tabs = listOf("Planner", "Progression", "Exercises")

    Column(modifier = Modifier.fillMaxSize()) {
        TabRow(selectedTabIndex = selectedTab) {
            tabs.forEachIndexed { idx, title ->
                Tab(selected = selectedTab == idx, onClick = { selectedTab = idx }, text = { Text(title) })
            }
        }

        when (selectedTab) {
            0 -> PlannerTab(weeklyPlan, onStartDay, onRegeneratePlan, onDeletePlanDay, onToggleRecoveryDay)
            1 -> ProgressionTab(progressions, lastEval, onEvaluateProgression)
            else -> ExerciseLibraryTab(exercises)
        }
    }
}

@Composable
private fun PlannerTab(
    weeklyPlan: List<WorkoutPlanDayEntity>,
    onStartDay: (WorkoutPlanDayEntity) -> Unit,
    onRegeneratePlan: () -> Unit,
    onDeletePlanDay: (Long) -> Unit,
    onToggleRecoveryDay: (WorkoutPlanDayEntity) -> Unit
) {
    val overtrainingWarning = WorkoutPlannerEngine.detectOvertrainingWarning(weeklyPlan)

    LazyColumn(
        modifier = Modifier.fillMaxSize().padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item {
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                Text("Weekly Smart Calendar", style = MaterialTheme.typography.titleLarge)
                OutlinedButton(onClick = onRegeneratePlan) { Text("Auto-Balance") }
            }
        }
        if (overtrainingWarning != null) {
            item {
                Card(colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.errorContainer)) {
                    Text(overtrainingWarning, modifier = Modifier.padding(14.dp), style = MaterialTheme.typography.bodyMedium)
                }
            }
        }
        items(weeklyPlan, key = { it.id }) { day ->
            Card(shape = RoundedCornerShape(20.dp), colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text(
                        "${WorkoutPlannerEngine.dayNames[day.dayOfWeek] ?: "Day ${day.dayOfWeek}"} · ${day.durationMinutes} min · ${day.difficulty}",
                        style = MaterialTheme.typography.labelMedium,
                        color = MaterialTheme.colorScheme.primary
                    )
                    Text(day.title, style = MaterialTheme.typography.titleMedium)
                    Text("Target: ${day.muscleGroupsCsv}", style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Button(onClick = { onStartDay(day) }) { Text("Start") }
                        OutlinedButton(onClick = { onToggleRecoveryDay(day) }) {
                            Text(if (day.isRecoveryDay) "Make Active" else "Set Recovery")
                        }
                        OutlinedButton(onClick = { onDeletePlanDay(day.id) }) { Text("Remove") }
                    }
                }
            }
        }
    }
}

@Composable
private fun ProgressionTab(
    progressions: List<CalisthenicsProgressEntity>,
    lastEval: ProgressionEvaluation?,
    onEvaluate: (String, Int, Boolean, Boolean) -> Unit
) {
    LazyColumn(
        modifier = Modifier.fillMaxSize().padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item {
            Text("Calisthenics Progression System", style = MaterialTheme.typography.titleLarge)
            Text(
                "Form-first progression: never advances if technique breaks down or pain occurs.",
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        }
        if (lastEval != null) {
            item {
                Card(colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.primaryContainer)) {
                    Column(modifier = Modifier.padding(14.dp)) {
                        Text(lastEval.decisionTitle, style = MaterialTheme.typography.titleMedium)
                        Text(lastEval.decisionReason, style = MaterialTheme.typography.bodyMedium)
                    }
                }
            }
        }
        items(progressions, key = { it.trackKey }) { progress ->
            val stages = CalisthenicsProgressionEngine.stagesForTrack(progress.trackKey)
            val stage = stages[progress.currentStageIndex.coerceIn(0, stages.lastIndex)]
            var achievedInput by remember(progress.trackKey, progress.lastRepsOrSeconds) {
                mutableStateOf(progress.lastRepsOrSeconds.toString())
            }
            var cleanForm by remember(progress.trackKey) { mutableStateOf(true) }
            var painReported by remember(progress.trackKey) { mutableStateOf(false) }

            Card(shape = RoundedCornerShape(20.dp), colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text("${progress.trackKey.replace("_", "-")} · Stage ${stage.index + 1}/${stages.size}", style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.primary)
                    Text(stage.name, style = MaterialTheme.typography.titleLarge)
                    Text("Target: ${stage.targetLabel}", style = MaterialTheme.typography.bodyMedium)
                    Text("Form Cue: ${stage.formCue}", style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)

                    OutlinedTextField(
                        value = achievedInput,
                        onValueChange = { achievedInput = it },
                        label = { Text(if (stage.isTimeBased) "Seconds held cleanly" else "Clean reps completed") },
                        modifier = Modifier.fillMaxWidth()
                    )
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Checkbox(checked = cleanForm, onCheckedChange = { cleanForm = it })
                        Text("Proper form maintained", modifier = Modifier.weight(1f))
                    }
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Checkbox(checked = painReported, onCheckedChange = { painReported = it })
                        Text("Joint pain / discomfort felt", modifier = Modifier.weight(1f))
                    }
                    Button(
                        onClick = {
                            onEvaluate(progress.trackKey, achievedInput.toIntOrNull() ?: 0, cleanForm, painReported)
                        },
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Text("Log & Evaluate Progression")
                    }
                }
            }
        }
    }
}

@Composable
private fun ExerciseLibraryTab(exercises: List<ExerciseEntity>) {
    var searchQuery by remember { mutableStateOf("") }
    var selectedCategory by remember { mutableStateOf("ALL") }

    val filtered = exercises.filter { ex ->
        val matchesCategory = selectedCategory == "ALL" || ex.category == selectedCategory
        val matchesQuery = searchQuery.isBlank() ||
            ex.name.contains(searchQuery, ignoreCase = true) ||
            ex.primaryMuscleGroup.contains(searchQuery, ignoreCase = true)
        matchesCategory && matchesQuery
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize().padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp)
    ) {
        item {
            OutlinedTextField(
                value = searchQuery,
                onValueChange = { searchQuery = it },
                label = { Text("Search exercises or muscle group") },
                modifier = Modifier.fillMaxWidth()
            )
        }
        item {
            LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                item {
                    FilterChip(selected = selectedCategory == "ALL", onClick = { selectedCategory = "ALL" }, label = { Text("All") })
                }
                items(WorkoutCategory.entries) { cat ->
                    FilterChip(selected = selectedCategory == cat.name, onClick = { selectedCategory = cat.name }, label = { Text(cat.label) })
                }
            }
        }
        items(filtered, key = { it.id }) { ex ->
            Card(shape = RoundedCornerShape(18.dp), colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    Text("${ex.category} · ${ex.primaryMuscleGroup} · ${ex.difficulty}", style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.primary)
                    Text(ex.name, style = MaterialTheme.typography.titleMedium)
                    Text("${ex.defaultSets} sets · ${ex.defaultRepsOrSeconds} · Rest ${ex.restSeconds}s", style = MaterialTheme.typography.bodyMedium)
                    Text(ex.instructions, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    Text("Common mistakes: ${ex.commonMistakes}", style = MaterialTheme.typography.bodyMedium)
                    Text("Safety: ${ex.safetyPrecautions}", style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.error)
                }
            }
        }
    }
}
