package com.example.fixmate

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import com.example.fixmate.navigation.FixMateApp
import com.example.fixmate.ui.theme.FixMateTheme

/**
 * Single-activity host. Everything above this point is Compose.
 */
class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            FixMateTheme {
                FixMateApp()
            }
        }
    }
}
