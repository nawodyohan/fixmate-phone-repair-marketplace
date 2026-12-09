package com.example.fixmate.ui.theme

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable

private val FixMateLightColors = lightColorScheme(
    primary = Copper,
    onPrimary = PureWhite,
    primaryContainer = CopperSoft,
    onPrimaryContainer = Ink,
    secondary = Teal,
    onSecondary = PureWhite,
    secondaryContainer = TealSoft,
    onSecondaryContainer = Ink,
    tertiary = Amber,
    onTertiary = Ink,
    tertiaryContainer = AmberSoft,
    onTertiaryContainer = Ink,
    error = AlertRed,
    onError = PureWhite,
    errorContainer = RedSoft,
    onErrorContainer = Ink,
    background = Paper,
    onBackground = Ink,
    surface = Surface,
    onSurface = Ink,
    surfaceVariant = PaperDim,
    onSurfaceVariant = InkSoft,
    outline = Hairline,
    outlineVariant = PaperDim,
    inverseSurface = Ink,
    inverseOnSurface = Paper
)

private val FixMateDarkColors = darkColorScheme(
    primary = CopperLight,
    onPrimary = InkDeep,
    primaryContainer = Copper,
    onPrimaryContainer = PaperOnDark,
    secondary = TealLight,
    onSecondary = InkDeep,
    secondaryContainer = Teal,
    onSecondaryContainer = PaperOnDark,
    tertiary = AmberLight,
    onTertiary = InkDeep,
    tertiaryContainer = Amber,
    onTertiaryContainer = InkDeep,
    error = RedLight,
    onError = InkDeep,
    errorContainer = AlertRed,
    onErrorContainer = PaperOnDark,
    background = InkDeep,
    onBackground = PaperOnDark,
    surface = InkElevated,
    onSurface = PaperOnDark,
    surfaceVariant = InkSoft,
    onSurfaceVariant = PaperDim,
    outline = InkMuted,
    outlineVariant = InkSoft,
    inverseSurface = Paper,
    inverseOnSurface = Ink
)

/**
 * App-wide theme. The concept document asks for a clean, light, professional
 * look, so the light scheme is the design target; the dark scheme mirrors it
 * for users with the system setting enabled.
 */
@Composable
fun FixMateTheme(
    darkTheme: Boolean = isSystemInDarkTheme(),
    content: @Composable () -> Unit
) {
    MaterialTheme(
        colorScheme = if (darkTheme) FixMateDarkColors else FixMateLightColors,
        typography = FixMateTypography,
        shapes = FixMateShapes,
        content = content
    )
}
