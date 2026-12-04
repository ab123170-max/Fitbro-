package com.fitplanner.ai.data.local

import android.content.Context
import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.longPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map

private val Context.dataStore: DataStore<Preferences> by preferencesDataStore(name = "fitplanner_prefs")

class UserPreferencesDataStore(private val context: Context) {
    private object Keys {
        val ONBOARDING_COMPLETE = booleanPreferencesKey("onboarding_complete")
        val DARK_MODE = booleanPreferencesKey("dark_mode")
        val LAST_BACKUP_EPOCH = longPreferencesKey("last_backup_epoch")
        val ONLINE_COACH_ENABLED = booleanPreferencesKey("online_coach_enabled")
    }

    val onboardingComplete: Flow<Boolean> = context.dataStore.data.map { it[Keys.ONBOARDING_COMPLETE] ?: false }
    val darkMode: Flow<Boolean> = context.dataStore.data.map { it[Keys.DARK_MODE] ?: false }
    val lastBackupEpoch: Flow<Long> = context.dataStore.data.map { it[Keys.LAST_BACKUP_EPOCH] ?: 0L }
    val onlineCoachEnabled: Flow<Boolean> = context.dataStore.data.map { it[Keys.ONLINE_COACH_ENABLED] ?: false }

    suspend fun setOnboardingComplete(complete: Boolean) {
        context.dataStore.edit { it[Keys.ONBOARDING_COMPLETE] = complete }
    }

    suspend fun setDarkMode(enabled: Boolean) {
        context.dataStore.edit { it[Keys.DARK_MODE] = enabled }
    }

    suspend fun setLastBackupEpoch(epochMs: Long) {
        context.dataStore.edit { it[Keys.LAST_BACKUP_EPOCH] = epochMs }
    }

    suspend fun setOnlineCoachEnabled(enabled: Boolean) {
        context.dataStore.edit { it[Keys.ONLINE_COACH_ENABLED] = enabled }
    }
}
