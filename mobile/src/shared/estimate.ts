/**
 * Module 6.3 - repair-cost estimation.
 *
 * The estimate is deliberately transparent and reproducible: a fault carries a
 * base part cost and labour charge for a mid-tier handset, and the handset's
 * brand, tier and age scale it. A band is returned rather than a single figure
 * ("LKR 12,000-18,000"), which keeps the promise that the final price is
 * settled only after the technician inspects the phone.
 */

import { model as findModel, problem as findProblem, type Problem } from './catalog'

/** Flagship parts cost more and budget parts less than the mid-tier base. */
function tierFactor(tier: string) {
  if (tier === 'budget') return 0.72
  if (tier === 'flagship') return 1.85
  return 1.0
}

/**
 * Brand factor reflects spare-part supply in the local market rather than
 * build quality: Apple and Samsung flagship parts are dearer, while the
 * high-volume Chinese brands are cheaper to source.
 */
function brandFactor(brandId: string) {
  switch (brandId) {
    case 'apple': return 1.35
    case 'samsung': return 1.15
    case 'google': return 1.2
    case 'huawei': return 1.1
    case 'honor': return 0.95
    case 'xiaomi': return 0.9
    case 'oppo': return 0.92
    case 'vivo': return 0.92
    default: return 1.0
  }
}

/** Newer handsets carry a small premium while parts are still scarce. */
function ageFactor(year: number) {
  if (year >= 2025) return 1.12
  if (year >= 2023) return 1.05
  if (year >= 2021) return 1.0
  return 0.92
}

const roundTo50 = (value: number) => Math.round(value / 50) * 50

function timeLabel(p: Problem) {
  const low = p.repairHoursLow
  const high = p.repairHoursHigh
  const plural = (n: number) => (n === 1 ? '' : 's')
  if (high <= 1) return 'About 1 hour'
  if (high < 24 && low === high) return `About ${low} hours`
  if (high < 24) return `${low}-${high} hours`
  if (low >= 24 && high >= 24) {
    const dLow = Math.floor(low / 24)
    const dHigh = Math.floor(high / 24)
    return dLow === dHigh ? `About ${dLow} day${plural(dLow)}` : `${dLow}-${dHigh} days`
  }
  const dHigh = Math.floor(high / 24)
  return `${low} hours - ${dHigh} day${plural(dHigh)}`
}

/**
 * Rough confidence signal for the estimate screen: a fault with a wide part
 * band (water damage, motherboard) is inherently less certain.
 */
export function confidenceLabel(p: Problem) {
  if (!p.needsPart) return 'High confidence'
  if (p.basePartLow === 0) return 'High confidence'
  const spread = (p.basePartHigh - p.basePartLow) / p.basePartLow
  if (spread <= 0.35) return 'High confidence'
  if (spread <= 0.9) return 'Moderate confidence'
  return 'Needs inspection'
}

export type Estimate = {
  problemId: string; problemName: string; modelId: string | null; modelName: string | null
  category: string; needsPart: boolean; partLow: number; partHigh: number; labour: number
  totalLow: number; totalHigh: number; timeLabel: string; confidence: string; disclaimer: string
}

export const DISCLAIMER =
  'This is an estimated price. The final price may change after technician inspection.'

export function estimate(problemId: string, modelId: string | null): Estimate | null {
  const p = findProblem(problemId)
  if (!p) return null
  const m = modelId ? findModel(modelId) : null

  const factor = m ? tierFactor(m.tier) * brandFactor(m.brandId) * ageFactor(m.year) : 1.0

  const partLow = p.needsPart ? roundTo50(p.basePartLow * factor) : 0
  const partHigh = p.needsPart ? roundTo50(p.basePartHigh * factor) : 0
  // Labour tracks handset complexity but far less steeply than parts.
  const labour = roundTo50(p.baseLabour * (1 + (factor - 1) * 0.45))

  return {
    problemId: p.id,
    problemName: p.name,
    modelId: m ? m.id : null,
    modelName: m ? m.name : null,
    category: p.category,
    needsPart: p.needsPart,
    partLow,
    partHigh,
    labour,
    totalLow: partLow + labour,
    totalHigh: partHigh + labour,
    timeLabel: timeLabel(p),
    confidence: confidenceLabel(p),
    disclaimer: DISCLAIMER,
  }
}
