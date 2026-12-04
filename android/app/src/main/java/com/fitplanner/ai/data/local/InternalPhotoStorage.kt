package com.fitplanner.ai.data.local

import android.content.Context
import android.net.Uri
import java.io.File
import java.io.FileOutputStream

/**
 * Copies user-selected progress photos into app-specific internal storage (context.filesDir)
 * without requiring external storage permissions. Files persist privately inside the app sandbox.
 */
object InternalPhotoStorage {
    private const val FOLDER_NAME = "progress_photos"

    fun savePhotoToInternalStorage(context: Context, sourceUri: Uri): Pair<String, String>? {
        return try {
            val dir = File(context.filesDir, FOLDER_NAME)
            if (!dir.exists()) dir.mkdirs()

            val fileName = "progress_${System.currentTimeMillis()}.jpg"
            val destFile = File(dir, fileName)

            context.contentResolver.openInputStream(sourceUri)?.use { input ->
                FileOutputStream(destFile).use { output ->
                    input.copyTo(output)
                }
            } ?: return null

            destFile.absolutePath to fileName
        } catch (_: Exception) {
            null
        }
    }
}
