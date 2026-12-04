package com.fitplanner.ai.ui.screens

import android.content.Context
import android.media.AudioManager
import android.media.ToneGenerator
import android.os.Build
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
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
import androidx.compose.material3.Checkbox
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.fitplanner.ai.data.local.entity.CardioRecordEntity
import com.fitplanner.ai.data.local.entity.ExerciseEntity
import com.fitplanner.ai.data.local.entity.ExerciseSetLogEntity
import com.fitplanner.ai.data.local.entity.UserProfileEntity
import com.fitplanner.ai.data.local.entity.WorkoutPlanDayEntity
import com.fitplanner.ai.data.local.entity.WorkoutSessionEntity
import com.fitplanner.ai.domain.WorkoutPlannerEngine
import kotlinx.coroutines.delay

@Composable
fun WorkoutExecutionScreen(
    planDay: WorkoutPlanDayEntity,
    allExercises: List<ExerciseEntity>,
    profile: UserProfileEntity?,
    onSessionFinished: (WorkoutSessionEntity, List<ExerciseSetLogEntity>, List<CardioRecordEntity>) -> Unit,
    onCancel: () -> Unit
) {
    val context = LocalContext.current
    val exerciseQueue = remember(planDay, allExercises) {
        val idSet = planDay.exerciseIdsCsv.split(",").map { it.trim() }.filter { it.isNotEmpty() }
        val mapped = idSet.mapNotNull { id -> allExercises.firstOrNull { it.id == id } }
        mapped.ifEmpty { allExercises.take(3) }
    }

    var currentIndex by remember { mutableIntStateOf(0) }
    var completedSetsForCurrent by remember { mutableIntStateOf(0) }
    var totalCompletedSets by remember { mutableIntStateOf(0) }
    var isStarted by remember { mutableStateOf(false) }
    var isPaused by remember { mutableStateOf(false) }
    var isResting by remember { mutableStateOf(false) }
    var restSecondsRemaining by remember { mutableIntStateOf(0) }
    var elapsedWorkoutSeconds by remember { mutableIntStateOf(0) }
    var painReported by remember { mutableStateOf(false) }
    val startedAtMs = remember { mutableLongStateOf(System.currentTimeMillis()) }
    val loggedSets = remember { mutableStateListOf<ExerciseSetLogEntity>() }
    val loggedCardio = remember { mutableStateListOf<CardioRecordEntity>() }

    val toneGen = remember { ToneGenerator(AudioManager.STREAM_NOTIFICATION, 80) }
    DisposableEffect(Unit) {
        onDispose { toneGen.release() }
    }

    LaunchedEffect(isStarted, isPaused, isResting) {
        while (isStarted && !isPaused) {
            delay(1000L)
            elapsedWorkoutSeconds++
            if (isResting && restSecondsRemaining > 0) {
                restSecondsRemaining--
                if (restSecondsRemaining == 0) {
                    isResting = false
                    triggerAlert(context, toneGen)
                }
            }
        }
    }

    val currentExercise = exerciseQueue.getOrNull(currentIndex)
    val totalTargetSets = exerciseQueue.sumOf { it.defaultSets }.coerceAtLeast(1)

    fun saveAndFinish() {
        val weightKg = profile?.weightKg ?: 72f
        val avgMet = exerciseQueue.map { it.estimatedMet }.average().toFloat().coerceAtLeast(3.5f)
        val minutes = (elapsedWorkoutSeconds / 60).coerceAtLeast(1)
        val kcal = ((avgMet * 3.5f * weightKg) / 200f * minutes).toInt().coerceAtLeast(15)

        val session = WorkoutSessionEntity(
            planTitle = planDay.title,
            category = planDay.category,
            startedAtEpochMs = startedAtMs.longValue,
            completedAtEpochMs = System.currentTimeMillis(),
            durationMinutes = minutes,
            completedSets = totalCompletedSets,
            targetSets = totalTargetSets,
            caloriesBurnedEstimate = kcal,
            exercisesCompletedCsv = exerciseQueue.take(currentIndex + 1).joinToString(",") { it.name },
            averageRpe = if (painReported) 9 else 7,
            painReported = painReported
        )
        onSessionFinished(session, loggedSets.toList(), loggedCardio.toList())
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
            Text(planDay.title, style = MaterialTheme.typography.titleLarge)
            Text(formatSeconds(elapsedWorkoutSeconds), style = MaterialTheme.typography.titleMedium, color = MaterialTheme.colorScheme.primary)
        }

        LinearProgressIndicator(
            progress = { (currentIndex + 1).toFloat() / exerciseQueue.size.coerceAtLeast(1) },
            modifier = Modifier.fillMaxWidth().height(8.dp)
        )

        if (!isStarted) {
            Card(shape = RoundedCornerShape(18.dp), colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Text("Recommended Warm-Up", style = MaterialTheme.typography.titleMedium)
                    WorkoutPlannerEngine.warmupGuidance(planDay.category).forEach {
                        Text("• $it", style = MaterialTheme.typography.bodyMedium)
                    }
                }
            }
        }

        if (currentExercise != null) {
            Card(shape = RoundedCornerShape(22.dp), colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)) {
                Column(modifier = Modifier.padding(18.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text("Exercise ${currentIndex + 1} of ${exerciseQueue.size} · ${currentExercise.primaryMuscleGroup}", style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.primary)
                    Text(currentExercise.name, style = MaterialTheme.typography.headlineMedium)
                    Text(currentExercise.instructions, style = MaterialTheme.typography.bodyLarge)
                    Text("Target Sets: ${currentExercise.defaultSets}  |  Target: ${currentExercise.defaultRepsOrSeconds}", style = MaterialTheme.typography.titleMedium)
                    Text("Completed Sets: $completedSetsForCurrent / ${currentExercise.defaultSets}", style = MaterialTheme.typography.bodyMedium)

                    if (isResting) {
                        Card(colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.primaryContainer)) {
                            Text(
                                "Rest Timer: ${formatSeconds(restSecondsRemaining)}",
                                modifier = Modifier.padding(14.dp),
                                style = MaterialTheme.typography.titleLarge,
                                fontWeight = FontWeight.Bold
                            )
                        }
                    }

                    Text("Safety: ${currentExercise.safetyPrecautions}", style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.error)
                }
            }
        }

        Row(verticalAlignment = Alignment.CenterVertically) {
            Checkbox(checked = painReported, onCheckedChange = { painReported = it })
            Text("Stop / Flag sharp joint pain (never push through severe pain)")
        }

        if (!isStarted) {
            Button(
                onClick = {
                    isStarted = true
                    startedAtMs.longValue = System.currentTimeMillis()
                    triggerAlert(context, toneGen)
                },
                modifier = Modifier.fillMaxWidth().height(52.dp)
            ) {
                Text("START")
            }
        } else {
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth()) {
                OutlinedButton(
                    onClick = { isPaused = !isPaused },
                    modifier = Modifier.weight(1f).height(48.dp)
                ) {
                    Text(if (isPaused) "RESUME" else "PAUSE")
                }
                OutlinedButton(
                    onClick = {
                        isResting = false
                        if (currentIndex < exerciseQueue.lastIndex) {
                            currentIndex++
                            completedSetsForCurrent = 0
                        } else {
                            saveAndFinish()
                        }
                    },
                    modifier = Modifier.weight(1f).height(48.dp)
                ) {
                    Text("SKIP")
                }
            }

            Button(
                onClick = {
                    val ex = currentExercise ?: return@Button
                    val targetSets = ex.defaultSets
                    val setNum = completedSetsForCurrent + 1
                    val completedVal = if (ex.isTimeBased) ex.targetSeconds.coerceAtLeast(30) else 10
                    loggedSets.add(
                        ExerciseSetLogEntity(
                            sessionId = 0L,
                            exerciseId = ex.id,
                            exerciseName = ex.name,
                            setNumber = setNum,
                            targetRepsOrSeconds = ex.defaultRepsOrSeconds,
                            completedValue = completedVal,
                            isTimeBased = ex.isTimeBased,
                            cleanForm = !painReported,
                            loggedAtEpochMs = System.currentTimeMillis()
                        )
                    )
                    if (ex.category == "CARDIO" && setNum >= targetSets) {
                        val weightKg = profile?.weightKg ?: 72f
                        val durSec = (ex.targetSeconds * targetSets).coerceAtLeast(60)
                        val kcal = ((ex.estimatedMet * 3.5f * weightKg) / 200f * (durSec / 60f)).toInt().coerceAtLeast(10)
                        loggedCardio.add(
                            CardioRecordEntity(
                                exerciseId = ex.id,
                                activityName = ex.name,
                                durationSeconds = durSec,
                                distanceKm = null,
                                caloriesEstimate = kcal,
                                recordedAtEpochMs = System.currentTimeMillis()
                            )
                        )
                    }
                    completedSetsForCurrent++
                    totalCompletedSets++
                    triggerAlert(context, toneGen)
                    if (completedSetsForCurrent >= targetSets) {
                        isResting = false
                        if (currentIndex < exerciseQueue.lastIndex) {
                            currentIndex++
                            completedSetsForCurrent = 0
                        } else {
                            saveAndFinish()
                        }
                    } else {
                        restSecondsRemaining = ex.restSeconds
                        isResting = true
                    }
                },
                modifier = Modifier.fillMaxWidth().height(52.dp)
            ) {
                val targetSets = currentExercise?.defaultSets ?: 3
                Text(if (completedSetsForCurrent + 1 >= targetSets) "COMPLETE EXERCISE" else "COMPLETE SET & REST")
            }
        }

        Card(shape = RoundedCornerShape(18.dp), colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)) {
            Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                Text("Cooldown Guidance", style = MaterialTheme.typography.titleMedium)
                WorkoutPlannerEngine.cooldownGuidance().forEach {
                    Text("• $it", style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
            }
        }

        Spacer(Modifier.height(4.dp))
        OutlinedButton(onClick = { if (totalCompletedSets > 0) saveAndFinish() else onCancel() }, modifier = Modifier.fillMaxWidth()) {
            Text(if (totalCompletedSets > 0) "Save Progress & Finish" else "Exit Workout")
        }
    }
}

private fun formatSeconds(sec: Int): String {
    val m = sec / 60
    val s = sec % 60
    return "%02d:%02d".format(m, s)
}

private fun triggerAlert(context: Context, toneGen: ToneGenerator) {
    try {
        toneGen.startTone(ToneGenerator.TONE_PROP_BEEP, 180)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            val vm = context.getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as VibratorManager
            vm.defaultVibrator.vibrate(VibrationEffect.createOneShot(180, VibrationEffect.DEFAULT_AMPLITUDE))
        } else {
            @Suppress("DEPRECATION")
            val v = context.getSystemService(Context.VIBRATOR_SERVICE) as Vibrator
            v.vibrate(VibrationEffect.createOneShot(180, VibrationEffect.DEFAULT_AMPLITUDE))
        }
    } catch (_: Exception) {
    }
}
