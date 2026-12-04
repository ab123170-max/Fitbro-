package com.fitplanner.ai

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.core.splashscreen.SplashScreen.Companion.installSplashScreen
import androidx.lifecycle.viewmodel.compose.viewModel
import com.fitplanner.ai.ui.navigation.FitPlannerNavHost
import com.fitplanner.ai.ui.theme.FitPlannerTheme
import com.fitplanner.ai.ui.viewmodel.FitPlannerViewModel
import com.fitplanner.ai.ui.viewmodel.FitPlannerViewModelFactory

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        installSplashScreen()
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()

        val app = application as FitPlannerApp
        setContent {
            val vm: FitPlannerViewModel = viewModel(
                factory = FitPlannerViewModelFactory(app, app.repository)
            )
            val isDark by vm.darkMode.collectAsState()
            FitPlannerTheme(darkTheme = isDark) {
                FitPlannerNavHost(viewModel = vm)
            }
        }
    }
}
