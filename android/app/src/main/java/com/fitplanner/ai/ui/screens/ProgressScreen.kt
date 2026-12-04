package com.fitplanner.ai.ui.screens

import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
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
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.unit.dp
import com.fitplanner.ai.data.local.entity.BodyMeasurementEntity
import com.fitplanner.ai.data.local.entity.CardioRecordEntity
import com.fitplanner.ai.data.local.entity.FitnessMilestoneEntity
import com.fitplanner.ai.data.local.entity.PersonalFitnessGoalEntity
import com.fitplanner.ai.data.local.entity.PlankRecordEntity
import com.fitplanner.ai.data.local.entity.ProgressPhotoEntity
import com.fitplanner.ai.data.local.entity.UserProfileEntity
import com.fitplanner.ai.data.local.entity.WeightHistoryEntity
import com.fitplanner.ai.data.local.entity.WorkoutSessionEntity
import kotlin.math.pow

@Composable
fun ProgressScreen(
    profile: UserProfileEntity?,
    measurements: List<BodyMeasurementEntity>,
    weightHistory: List<WeightHistoryEntity>,
    sessions: List<WorkoutSessionEntity>,
    plankRecords: List<PlankRecordEntity>,
    cardioRecords: List<CardioRecordEntity>,
    milestones: List<FitnessMilestoneEntity>,
    progressPhotos: List<ProgressPhotoEntity>,
    personalGoals: List<PersonalFitnessGoalEntity>,
    onLogMeasurement: (BodyMeasurementEntity, Uri?) -> Unit,
    onLogCardio: (CardioRecordEntity) -> Unit,
    onSaveGoal: (PersonalFitnessGoalEntity) -> Unit
) {
    val latest = measurements.firstOrNull()
    val weightKg = weightHistory.firstOrNull()?.weightKg ?: latest?.weightKg ?: profile?.weightKg ?: 74f
    val heightCm = latest?.heightCm ?: profile?.heightCm ?: 174f
    val bmi = weightKg / (heightCm / 100f).pow(2)

    var weightInput by remember(weightKg) { mutableStateOf(weightKg.toString()) }
    var waistInput by remember { mutableStateOf(latest?.waistCm?.toString() ?: "") }
    var chestInput by remember { mutableStateOf(latest?.chestCm?.toString() ?: "") }
    var armInput by remember { mutableStateOf(latest?.armCm?.toString() ?: "") }
    var thighInput by remember { mutableStateOf(latest?.thighCm?.toString() ?: "") }
    var photoUri by remember { mutableStateOf<Uri?>(null) }

    var cardioName by remember { mutableStateOf("Brisk Power Walking") }
    var cardioMinutes by remember { mutableStateOf("20") }
    var goalTitle by remember { mutableStateOf("") }
    var goalTarget by remember { mutableStateOf("30") }

    val photoPicker = rememberLauncherForActivityResult(ActivityResultContracts.GetContent()) { uri ->
        photoUri = uri
    }

    val totalTrainingMinutes = sessions.sumOf { it.durationMinutes }
    val weeklyChange = if (weightHistory.size >= 2) weightHistory.first().weightKg - weightHistory[1].weightKg else 0f

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        Text("Body Progress & Local Records", style = MaterialTheme.typography.headlineLarge)

        Card(shape = RoundedCornerShape(20.dp), colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)) {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                Text("BMI & Weight History", style = MaterialTheme.typography.titleMedium)
                Text("Current Weight: %.1f kg · Height: %.0f cm · BMI: %.1f".format(weightKg, heightCm, bmi), style = MaterialTheme.typography.titleLarge)
                Text("Recent delta: %+.1f kg (${weightHistory.size} weight entries stored)".format(weeklyChange), style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.primary)
                Text(
                    "Note: BMI estimates weight relative to height and does not distinguish lean muscle mass from body fat, bone density, or hydration shifts.",
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
        }

        Card(shape = RoundedCornerShape(20.dp), colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)) {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text("Weight Trend Chart", style = MaterialTheme.typography.titleMedium)
                WeightLineChart(weightHistory.reversed().map { it.weightKg })
                Text("Sessions: ${sessions.size} · Training Time: $totalTrainingMinutes min · Plank Records: ${plankRecords.size} · Cardio Records: ${cardioRecords.size}", style = MaterialTheme.typography.bodyMedium)
            }
        }

        Card(shape = RoundedCornerShape(20.dp), colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)) {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text("Log Body Measurements & Internal Photo", style = MaterialTheme.typography.titleMedium)
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    OutlinedTextField(value = weightInput, onValueChange = { weightInput = it }, label = { Text("Weight (kg)") }, modifier = Modifier.weight(1f))
                    OutlinedTextField(value = waistInput, onValueChange = { waistInput = it }, label = { Text("Waist (cm)") }, modifier = Modifier.weight(1f))
                }
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    OutlinedTextField(value = chestInput, onValueChange = { chestInput = it }, label = { Text("Chest (cm)") }, modifier = Modifier.weight(1f))
                    OutlinedTextField(value = armInput, onValueChange = { armInput = it }, label = { Text("Arm (cm)") }, modifier = Modifier.weight(1f))
                }
                OutlinedTextField(value = thighInput, onValueChange = { thighInput = it }, label = { Text("Thigh (cm)") }, modifier = Modifier.fillMaxWidth())

                Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth()) {
                    OutlinedButton(onClick = { photoPicker.launch("image/*") }, modifier = Modifier.weight(1f)) {
                        Text(if (photoUri == null) "Pick Photo (${progressPhotos.size} stored)" else "Photo Selected")
                    }
                    Button(
                        onClick = {
                            onLogMeasurement(
                                BodyMeasurementEntity(
                                    recordedAtEpochMs = System.currentTimeMillis(),
                                    weightKg = weightInput.toFloatOrNull() ?: weightKg,
                                    heightCm = heightCm,
                                    waistCm = waistInput.toFloatOrNull(),
                                    chestCm = chestInput.toFloatOrNull(),
                                    armCm = armInput.toFloatOrNull(),
                                    thighCm = thighInput.toFloatOrNull(),
                                    photoUri = null
                                ),
                                photoUri
                            )
                            photoUri = null
                        },
                        modifier = Modifier.weight(1f)
                    ) {
                        Text("Save Entry")
                    }
                }
            }
        }

        Card(shape = RoundedCornerShape(20.dp), colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)) {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text("Quick Cardio Record", style = MaterialTheme.typography.titleMedium)
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    OutlinedTextField(value = cardioName, onValueChange = { cardioName = it }, label = { Text("Activity") }, modifier = Modifier.weight(1.5f))
                    OutlinedTextField(value = cardioMinutes, onValueChange = { cardioMinutes = it }, label = { Text("Min") }, modifier = Modifier.weight(1f))
                }
                Button(
                    onClick = {
                        val mins = (cardioMinutes.toIntOrNull() ?: 20).coerceAtLeast(1)
                        val kcal = ((6.0f * 3.5f * weightKg) / 200f * mins).toInt()
                        onLogCardio(
                            CardioRecordEntity(
                                exerciseId = "car_custom",
                                activityName = cardioName.ifBlank { "Cardio" },
                                durationSeconds = mins * 60,
                                distanceKm = null,
                                caloriesEstimate = kcal,
                                recordedAtEpochMs = System.currentTimeMillis()
                            )
                        )
                    },
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text("Save Cardio Record")
                }
            }
        }

        Card(shape = RoundedCornerShape(20.dp), colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)) {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text("Personal Fitness Goals (${personalGoals.size})", style = MaterialTheme.typography.titleMedium)
                personalGoals.forEach { g ->
                    Text("• ${g.title}: ${g.currentValue}/${g.targetValue} ${g.unit}", style = MaterialTheme.typography.bodyMedium)
                }
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(value = goalTitle, onValueChange = { goalTitle = it }, label = { Text("New Goal Title") }, modifier = Modifier.weight(1.5f))
                    OutlinedTextField(value = goalTarget, onValueChange = { goalTarget = it }, label = { Text("Target") }, modifier = Modifier.weight(1f))
                }
                OutlinedButton(
                    onClick = {
                        if (goalTitle.isNotBlank()) {
                            onSaveGoal(
                                PersonalFitnessGoalEntity(
                                    goalType = profile?.primaryGoal ?: "CALISTHENICS",
                                    title = goalTitle.trim(),
                                    targetValue = goalTarget.toFloatOrNull() ?: 30f,
                                    currentValue = 0f,
                                    unit = "units",
                                    isActive = true,
                                    createdAtEpochMs = System.currentTimeMillis(),
                                    completedAtEpochMs = null
                                )
                            )
                            goalTitle = ""
                        }
                    },
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text("Add Personal Goal")
                }
            }
        }

        Card(shape = RoundedCornerShape(20.dp), colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)) {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                Text("Fitness Milestones", style = MaterialTheme.typography.titleMedium)
                milestones.forEach { m ->
                    Text(
                        "${if (m.achieved) "[Unlocked]" else "[Locked]"} ${m.title} — ${m.description}",
                        style = MaterialTheme.typography.bodyMedium,
                        color = if (m.achieved) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }
        }
    }
}

@Composable
private fun WeightLineChart(values: List<Float>) {
    val lineColor = MaterialTheme.colorScheme.primary
    val data = if (values.size >= 2) values else listOf(values.firstOrNull() ?: 74f, values.firstOrNull() ?: 74f)
    val minVal = (data.minOrNull() ?: 60f) - 1f
    val maxVal = (data.maxOrNull() ?: 80f) + 1f
    val range = (maxVal - minVal).coerceAtLeast(1f)

    Canvas(modifier = Modifier.fillMaxWidth().height(120.dp)) {
        val path = Path()
        val stepX = size.width / (data.size - 1).coerceAtLeast(1)
        data.forEachIndexed { idx, v ->
            val x = idx * stepX
            val y = size.height - ((v - minVal) / range) * size.height
            if (idx == 0) path.moveTo(x, y) else path.lineTo(x, y)
            drawCircle(color = lineColor, radius = 6f, center = Offset(x, y))
        }
        drawPath(path = path, color = lineColor, style = Stroke(width = 5f, cap = StrokeCap.Round))
    }
}
