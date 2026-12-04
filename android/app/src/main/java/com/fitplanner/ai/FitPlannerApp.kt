package com.fitplanner.ai

import android.app.Application
import com.fitplanner.ai.data.repository.FitPlannerRepository
import com.fitplanner.ai.worker.ReminderScheduler
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch

class FitPlannerApp : Application() {
    val repository: FitPlannerRepository by lazy { FitPlannerRepository(this) }

    override fun onCreate() {
        super.onCreate()
        ReminderScheduler.createNotificationChannel(this)
        CoroutineScope(Dispatchers.IO).launch {
            repository.ensureSeeded()
        }
    }
}
