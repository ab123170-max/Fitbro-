package com.fitplanner.ai.worker

import android.Manifest
import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import androidx.work.CoroutineWorker
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import androidx.work.workDataOf
import com.fitplanner.ai.R
import com.fitplanner.ai.data.local.entity.ReminderPreferenceEntity
import java.util.Calendar
import java.util.concurrent.TimeUnit

class FitnessReminderWorker(
    appContext: Context,
    params: WorkerParameters
) : CoroutineWorker(appContext, params) {

    override suspend fun doWork(): Result {
        val title = inputData.getString("title") ?: "FitPlanner AI"
        val message = inputData.getString("message") ?: "Time to move and stay consistent."
        val notificationId = inputData.getInt("notif_id", 1001)

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            val granted = ContextCompat.checkSelfPermission(
                applicationContext,
                Manifest.permission.POST_NOTIFICATIONS
            ) == PackageManager.PERMISSION_GRANTED
            if (!granted) return Result.success()
        }

        val notification = NotificationCompat.Builder(applicationContext, ReminderScheduler.CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_launcher_foreground)
            .setContentTitle(title)
            .setContentText(message)
            .setPriority(NotificationCompat.PRIORITY_DEFAULT)
            .setAutoCancel(true)
            .build()

        NotificationManagerCompat.from(applicationContext).notify(notificationId, notification)
        return Result.success()
    }
}

object ReminderScheduler {
    const val CHANNEL_ID = "fitplanner_reminders"

    fun createNotificationChannel(context: Context) {
        val channel = NotificationChannel(
            CHANNEL_ID,
            context.getString(R.string.reminder_channel_name),
            NotificationManager.IMPORTANCE_DEFAULT
        ).apply {
            description = context.getString(R.string.reminder_channel_desc)
        }
        val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        manager.createNotificationChannel(channel)
    }

    fun syncReminders(context: Context, reminders: List<ReminderPreferenceEntity>) {
        val wm = WorkManager.getInstance(context)
        reminders.forEachIndexed { index, item ->
            val workName = "fitplanner_reminder_${item.reminderKey}"
            if (!item.enabled) {
                wm.cancelUniqueWork(workName)
            } else {
                val delayMinutes = computeInitialDelayMinutes(item.hourOfDay, item.minute)
                val request = PeriodicWorkRequestBuilder<FitnessReminderWorker>(24, TimeUnit.HOURS)
                    .setInitialDelay(delayMinutes, TimeUnit.MINUTES)
                    .setInputData(
                        workDataOf(
                            "title" to item.title,
                            "message" to item.message,
                            "notif_id" to (2000 + index)
                        )
                    )
                    .build()
                wm.enqueueUniquePeriodicWork(workName, ExistingPeriodicWorkPolicy.UPDATE, request)
            }
        }
    }

    private fun computeInitialDelayMinutes(hour: Int, minute: Int): Long {
        val now = Calendar.getInstance()
        val target = Calendar.getInstance().apply {
            set(Calendar.HOUR_OF_DAY, hour)
            set(Calendar.MINUTE, minute)
            set(Calendar.SECOND, 0)
            if (before(now)) add(Calendar.DAY_OF_YEAR, 1)
        }
        return ((target.timeInMillis - now.timeInMillis) / 60_000L).coerceAtLeast(1L)
    }
}
