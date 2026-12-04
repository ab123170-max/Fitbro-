package com.fitplanner.ai.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Slider
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.fitplanner.ai.data.local.entity.UserProfileEntity
import com.fitplanner.ai.data.model.EquipmentType
import com.fitplanner.ai.data.model.ExperienceLevel
import com.fitplanner.ai.data.model.FitnessGoal

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun OnboardingScreen(
    onComplete: (UserProfileEntity) -> Unit
) {
    var name by remember { mutableStateOf("") }
    var ageText by remember { mutableStateOf("28") }
    var gender by remember { mutableStateOf("") }
    var heightText by remember { mutableStateOf("174") }
    var weightText by remember { mutableStateOf("74") }
    var experience by remember { mutableStateOf(ExperienceLevel.BEGINNER) }
    var goal by remember { mutableStateOf(FitnessGoal.CALISTHENICS) }
    var selectedEquipment by remember { mutableStateOf(setOf(EquipmentType.NONE, EquipmentType.MAT)) }
    var selectedDays by remember { mutableStateOf(setOf(1, 3, 5)) }
    var dailyMinutes by remember { mutableFloatStateOf(30f) }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(20.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        Text("Welcome to FitPlanner AI", style = MaterialTheme.typography.headlineLarge)
        Text(
            "Personalize your offline-first workout schedule, calisthenics progression, and safety boundaries.",
            style = MaterialTheme.typography.bodyMedium,
            color = MaterialTheme.colorScheme.onSurfaceVariant
        )

        OutlinedTextField(
            value = name,
            onValueChange = { name = it },
            label = { Text("Your Name") },
            modifier = Modifier.fillMaxWidth()
        )
        Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            OutlinedTextField(
                value = ageText,
                onValueChange = { ageText = it },
                label = { Text("Age") },
                modifier = Modifier.weight(1f)
            )
            OutlinedTextField(
                value = gender,
                onValueChange = { gender = it },
                label = { Text("Gender (optional)") },
                modifier = Modifier.weight(1f)
            )
        }
        Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            OutlinedTextField(
                value = heightText,
                onValueChange = { heightText = it },
                label = { Text("Height (cm)") },
                modifier = Modifier.weight(1f)
            )
            OutlinedTextField(
                value = weightText,
                onValueChange = { weightText = it },
                label = { Text("Weight (kg)") },
                modifier = Modifier.weight(1f)
            )
        }

        Text("Fitness Experience", style = MaterialTheme.typography.titleMedium)
        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            ExperienceLevel.entries.forEach { lvl ->
                FilterChip(
                    selected = experience == lvl,
                    onClick = { experience = lvl },
                    label = { Text(lvl.label) }
                )
            }
        }

        Text("Primary Goal", style = MaterialTheme.typography.titleMedium)
        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            FitnessGoal.entries.forEach { item ->
                FilterChip(
                    selected = goal == item,
                    onClick = { goal = item },
                    label = { Text(item.label) }
                )
            }
        }

        Text("Available Equipment", style = MaterialTheme.typography.titleMedium)
        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            EquipmentType.entries.forEach { eq ->
                val isSelected = eq in selectedEquipment
                FilterChip(
                    selected = isSelected,
                    onClick = {
                        selectedEquipment = if (isSelected) selectedEquipment - eq else selectedEquipment + eq
                    },
                    label = { Text(eq.label) }
                )
            }
        }

        Text("Workout Days", style = MaterialTheme.typography.titleMedium)
        val dayLabels = listOf(1 to "Mon", 2 to "Tue", 3 to "Wed", 4 to "Thu", 5 to "Fri", 6 to "Sat", 7 to "Sun")
        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            dayLabels.forEach { (num, label) ->
                val active = num in selectedDays
                FilterChip(
                    selected = active,
                    onClick = {
                        selectedDays = if (active && selectedDays.size > 1) selectedDays - num else selectedDays + num
                    },
                    label = { Text(label) }
                )
            }
        }

        Text("Daily Available Time: ${dailyMinutes.toInt()} min", style = MaterialTheme.typography.titleMedium)
        Slider(
            value = dailyMinutes,
            onValueChange = { dailyMinutes = it },
            valueRange = 15f..75f,
            steps = 11
        )

        Spacer(Modifier.height(8.dp))
        Button(
            onClick = {
                onComplete(
                    UserProfileEntity(
                        name = name.trim().ifEmpty { "Athlete" },
                        age = ageText.toIntOrNull()?.coerceIn(13, 100) ?: 28,
                        gender = gender.trim().takeIf { it.isNotEmpty() },
                        heightCm = heightText.toFloatOrNull()?.coerceIn(100f, 240f) ?: 174f,
                        weightKg = weightText.toFloatOrNull()?.coerceIn(30f, 300f) ?: 74f,
                        experienceLevel = experience.name,
                        primaryGoal = goal.name,
                        availableEquipmentCsv = selectedEquipment.joinToString(",") { it.name },
                        workoutDaysCsv = selectedDays.sorted().joinToString(","),
                        dailyMinutes = dailyMinutes.toInt()
                    )
                )
            },
            modifier = Modifier.fillMaxWidth().height(52.dp)
        ) {
            Text("Build My Smart Plan")
        }
    }
}
