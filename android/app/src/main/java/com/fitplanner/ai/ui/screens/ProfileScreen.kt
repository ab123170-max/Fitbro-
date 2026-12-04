package com.fitplanner.ai.ui.screens

import android.Manifest
import android.os.Build
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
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
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import com.fitplanner.ai.data.local.entity.ReminderPreferenceEntity
import com.fitplanner.ai.data.local.entity.UserProfileEntity
import kotlinx.coroutines.launch
import java.text.DateFormat
import java.util.Date

@Composable
fun ProfileScreen(
    profile: UserProfileEntity?,
    darkMode: Boolean,
    onlineCoachEnabled: Boolean,
    lastBackupEpoch: Long,
    reminders: List<ReminderPreferenceEntity>,
    onToggleDarkMode: (Boolean) -> Unit,
    onToggleOnlineCoach: (Boolean) -> Unit,
    onSaveProfile: (UserProfileEntity) -> Unit,
    onToggleReminder: (ReminderPreferenceEntity, Boolean) -> Unit,
    onExportFullJson: suspend () -> String,
    onExportHistoryJson: suspend () -> String,
    onRestoreJson: suspend (String) -> Boolean
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    var name by remember(profile?.name) { mutableStateOf(profile?.name ?: "Athlete") }
    var dailyMinutes by remember(profile?.dailyMinutes) { mutableStateOf((profile?.dailyMinutes ?: 30).toString()) }
    var statusMessage by remember { mutableStateOf<String?>(null) }

    val notifPermissionLauncher = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { }

    val exportFullLauncher = rememberLauncherForActivityResult(ActivityResultContracts.CreateDocument("application/json")) { uri ->
        if (uri != null) {
            scope.launch {
                val json = onExportFullJson()
                context.contentResolver.openOutputStream(uri)?.use { it.write(json.toByteArray()) }
                statusMessage = "Full personal backup exported to JSON."
            }
        }
    }

    val exportHistoryLauncher = rememberLauncherForActivityResult(ActivityResultContracts.CreateDocument("application/json")) { uri ->
        if (uri != null) {
            scope.launch {
                val json = onExportHistoryJson()
                context.contentResolver.openOutputStream(uri)?.use { it.write(json.toByteArray()) }
                statusMessage = "Workout history exported to JSON."
            }
        }
    }

    val restoreLauncher = rememberLauncherForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
        if (uri != null) {
            scope.launch {
                val raw = context.contentResolver.openInputStream(uri)?.bufferedReader()?.readText().orEmpty()
                val ok = onRestoreJson(raw)
                statusMessage = if (ok) "Fitness records restored to device storage." else "Invalid backup file."
            }
        }
    }

    val backupDateLabel = remember(lastBackupEpoch) {
        if (lastBackupEpoch <= 0L) "No backup created yet"
        else "Last backup: ${DateFormat.getDateTimeInstance(DateFormat.MEDIUM, DateFormat.SHORT).format(Date(lastBackupEpoch))}"
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        Text("Profile & Device Storage", style = MaterialTheme.typography.headlineLarge)

        Card(shape = RoundedCornerShape(20.dp), colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)) {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text("Personal Details", style = MaterialTheme.typography.titleMedium)
                OutlinedTextField(value = name, onValueChange = { name = it }, label = { Text("Name") }, modifier = Modifier.fillMaxWidth())
                OutlinedTextField(value = dailyMinutes, onValueChange = { dailyMinutes = it }, label = { Text("Daily Workout Time (min)") }, modifier = Modifier.fillMaxWidth())
                Button(
                    onClick = {
                        if (profile != null) {
                            onSaveProfile(
                                profile.copy(
                                    name = name.trim().ifEmpty { "Athlete" },
                                    dailyMinutes = dailyMinutes.toIntOrNull()?.coerceIn(10, 120) ?: 30,
                                    updatedAtEpochMs = System.currentTimeMillis()
                                )
                            )
                            statusMessage = "Profile saved locally."
                        }
                    },
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text("Save Profile")
                }
            }
        }

        Card(shape = RoundedCornerShape(20.dp), colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)) {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                    Text("Dark Mode", style = MaterialTheme.typography.titleMedium)
                    Switch(checked = darkMode, onCheckedChange = onToggleDarkMode)
                }
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text("Optional Online AI Coach", style = MaterialTheme.typography.titleMedium)
                        Text("Off by default. Personal data stays 100% on-device; only anonymized workout context is sent when enabled.", style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                    Switch(checked = onlineCoachEnabled, onCheckedChange = onToggleOnlineCoach)
                }
            }
        }

        Card(shape = RoundedCornerShape(20.dp), colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)) {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text("Customizable Reminders", style = MaterialTheme.typography.titleMedium)
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                    OutlinedButton(onClick = { notifPermissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS) }) {
                        Text("Grant Notification Permission")
                    }
                }
                reminders.forEach { reminder ->
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(reminder.title, style = MaterialTheme.typography.bodyLarge)
                            Text("%02d:%02d".format(reminder.hourOfDay, reminder.minute), style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                        Switch(checked = reminder.enabled, onCheckedChange = { onToggleReminder(reminder, it) })
                    }
                }
            }
        }

        Card(shape = RoundedCornerShape(20.dp), colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)) {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text("Local Backup & Restore (Device Only)", style = MaterialTheme.typography.titleMedium)
                Text(backupDateLabel, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.primary)
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth()) {
                    Button(onClick = { exportFullLauncher.launch("fitplanner-personal-backup.json") }, modifier = Modifier.weight(1f)) {
                        Text("Export Personal Data")
                    }
                    OutlinedButton(onClick = { exportHistoryLauncher.launch("fitplanner-workout-history.json") }, modifier = Modifier.weight(1f)) {
                        Text("Export History")
                    }
                }
                OutlinedButton(onClick = { restoreLauncher.launch(arrayOf("application/json")) }, modifier = Modifier.fillMaxWidth()) {
                    Text("Import & Restore JSON Backup")
                }
                if (statusMessage != null) {
                    Text(statusMessage!!, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.primary)
                }
            }
        }

        Card(shape = RoundedCornerShape(20.dp), colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)) {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                Text("Privacy & Safety", style = MaterialTheme.typography.titleMedium)
                Text(
                    "All personal fitness data is stored exclusively in your device's internal SQLite Room database and DataStore. No cloud sync, no account required. Stop any movement causing sharp pain and consult a qualified physician for medical conditions.",
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
        }
    }
}
