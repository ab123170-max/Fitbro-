-keep class com.fitplanner.ai.data.** { *; }
-keepclassmembers class * extends androidx.room.RoomDatabase {
    void <init>();
}
