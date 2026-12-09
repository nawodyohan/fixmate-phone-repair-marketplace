package com.example.fixmate.domain

/**
 * Shared formatting helpers. Currency is LKR throughout, written with a
 * thousands separator and no decimals, which is how repair prices are quoted
 * locally.
 */

fun formatThousands(value: Int): String {
    val digits = value.toString()
    if (digits.length <= 3) return digits
    val builder = StringBuilder()
    var count = 0
    for (index in digits.lastIndex downTo 0) {
        builder.append(digits[index])
        count++
        if (count % 3 == 0 && index > 0) builder.append(',')
    }
    return builder.reverse().toString()
}

fun formatLkr(value: Int): String = "LKR ${formatThousands(value)}"

/** "LKR 12,000 - 18,000", collapsing to a single figure when the band is flat. */
fun formatLkrRange(low: Int, high: Int): String =
    if (low == high) formatLkr(low) else "LKR ${formatThousands(low)} - ${formatThousands(high)}"

fun formatDistance(km: Double): String =
    if (km < 1.0) "${(km * 1000).toInt()} m away" else "${oneDecimal(km)} km away"

fun oneDecimal(value: Double): String {
    val scaled = kotlin.math.round(value * 10).toInt()
    return "${scaled / 10}.${scaled % 10}"
}

fun formatRating(value: Double): String = oneDecimal(value)

fun formatCount(value: Int, singular: String, plural: String = ""): String {
    val word = if (value == 1) singular else plural.ifEmpty { "${singular}s" }
    return "$value $word"
}
