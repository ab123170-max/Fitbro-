package com.fitplanner.ai.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.AssistChip
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.fitplanner.ai.ui.viewmodel.CoachChatMessage

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun AiCoachScreen(
    messages: List<CoachChatMessage>,
    isBusy: Boolean,
    onSendPrompt: (String) -> Unit
) {
    var input by remember { mutableStateOf("") }
    val quickPrompts = listOf(
        "Analyze my workout consistency",
        "Check my calisthenics progression",
        "Should I take a recovery day?",
        "Explain proper push-up form"
    )

    Column(modifier = Modifier.fillMaxSize().padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
        Text("AI Personal Fitness Coach", style = MaterialTheme.typography.headlineLarge)
        Text(
            "Works online via your backend Gemini proxy and offline using local workout rules. Never invents measurements or diagnoses medical conditions.",
            style = MaterialTheme.typography.bodyMedium,
            color = MaterialTheme.colorScheme.onSurfaceVariant
        )

        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            quickPrompts.forEach { prompt ->
                AssistChip(onClick = { onSendPrompt(prompt) }, label = { Text(prompt) })
            }
        }

        LazyColumn(
            modifier = Modifier.weight(1f).fillMaxWidth(),
            verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            items(messages, key = { it.id }) { msg ->
                Card(
                    shape = RoundedCornerShape(16.dp),
                    colors = CardDefaults.cardColors(
                        containerColor = if (msg.isUser) MaterialTheme.colorScheme.primaryContainer else MaterialTheme.colorScheme.surface
                    )
                ) {
                    Column(modifier = Modifier.padding(14.dp)) {
                        Text(if (msg.isUser) "You" else "FitPlanner Coach", style = MaterialTheme.typography.labelMedium)
                        Text(msg.text, style = MaterialTheme.typography.bodyMedium)
                    }
                }
            }
            if (isBusy) {
                item {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        CircularProgressIndicator()
                        Text("Analyzing training history...")
                    }
                }
            }
        }

        Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
            OutlinedTextField(
                value = input,
                onValueChange = { input = it },
                label = { Text("Ask about workouts, form, or recovery") },
                modifier = Modifier.weight(1f)
            )
            Button(
                onClick = {
                    val q = input
                    input = ""
                    onSendPrompt(q)
                },
                enabled = input.isNotBlank() && !isBusy
            ) {
                Text("Send")
            }
        }
    }
}
