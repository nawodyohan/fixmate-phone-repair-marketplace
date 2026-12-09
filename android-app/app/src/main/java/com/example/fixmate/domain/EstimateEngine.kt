package com.example.fixmate.domain

import kotlin.math.roundToInt

/**
 * Module 6.3 — repair-cost estimation.
 *
 * The estimate is deliberately transparent and reproducible: a problem carries
 * a base part cost and labour charge for a mid-tier handset, and the handset's
 * brand and tier scale it. Showing a band rather than a single figure matches
 * the concept document ("LKR 12,000-18,000") and keeps the promise that the
 * final price is settled only after inspection.
 */
object EstimateEngine {

    /** Flagship parts cost more and budget parts less than the mid-tier base. */
    private fun tierFactor(tier: ModelTier): Double = when (tier) {
        ModelTier.BUDGET -> 0.72
        ModelTier.MID -> 1.0
        ModelTier.FLAGSHIP -> 1.85
    }

    /**
     * Brand factor reflects spare-part supply in the local market rather than
     * build quality: Apple and Samsung flagship parts are dearer, and the
     * high-volume Chinese brands are cheaper to source.
     */
    private fun brandFactor(brandId: String): Double = when (brandId) {
        "apple" -> 1.35
        "samsung" -> 1.15
        "google" -> 1.20
        "huawei" -> 1.10
        "honor" -> 0.95
        "xiaomi" -> 0.90
        "oppo" -> 0.92
        "vivo" -> 0.92
        else -> 1.0
    }

    /** Newer handsets carry a small premium while parts are still scarce. */
    private fun ageFactor(year: Int): Double = when {
        year >= 2025 -> 1.12
        year >= 2023 -> 1.05
        year >= 2021 -> 1.0
        else -> 0.92
    }

    private fun roundTo50(value: Double): Int = (value / 50.0).roundToInt() * 50

    fun estimate(problem: Problem, model: PhoneModel?): CostEstimate {
        val factor = if (model == null) {
            1.0
        } else {
            tierFactor(model.tier) * brandFactor(model.brandId) * ageFactor(model.year)
        }

        val partLow = if (problem.needsPart) roundTo50(problem.basePartLow * factor) else 0
        val partHigh = if (problem.needsPart) roundTo50(problem.basePartHigh * factor) else 0
        // Labour tracks handset complexity but far less steeply than parts.
        val labour = roundTo50(problem.baseLabour * (1.0 + (factor - 1.0) * 0.45))

        return CostEstimate(
            partLow = partLow,
            partHigh = partHigh,
            labour = labour,
            totalLow = partLow + labour,
            totalHigh = partHigh + labour,
            timeLabel = timeLabel(problem),
            needsPart = problem.needsPart
        )
    }

    private fun timeLabel(problem: Problem): String {
        val low = problem.repairHoursLow
        val high = problem.repairHoursHigh
        return when {
            high <= 1 -> "About 1 hour"
            high < 24 && low == high -> "About $low hours"
            high < 24 -> "$low-$high hours"
            low >= 24 && high >= 24 -> {
                val dLow = low / 24
                val dHigh = high / 24
                if (dLow == dHigh) "About $dLow day${plural(dLow)}" else "$dLow-$dHigh days"
            }
            else -> "$low hours - ${high / 24} day${plural(high / 24)}"
        }
    }

    private fun plural(n: Int): String = if (n == 1) "" else "s"

    /**
     * Rough confidence signal for the estimate screen: a fault with a wide part
     * band (water damage, motherboard) is inherently less certain.
     */
    fun confidenceLabel(problem: Problem): String {
        if (!problem.needsPart) return "High confidence"
        val spread = if (problem.basePartLow == 0) 0.0
        else (problem.basePartHigh - problem.basePartLow).toDouble() / problem.basePartLow
        return when {
            spread <= 0.35 -> "High confidence"
            spread <= 0.9 -> "Moderate confidence"
            else -> "Needs inspection"
        }
    }
}
