/**
 * FixMate catalogue - brands, phone models, faults and service areas.
 *
 * These are the inputs to the diagnose flow (concept document, module 6.2) and
 * to the cost-estimation engine (module 6.3). Base prices are in LKR and
 * describe a mid-tier handset; the engine scales them by brand, tier and year.
 */

export const BRANDS = [
  { id: 'apple', name: 'Apple' },
  { id: 'samsung', name: 'Samsung' },
  { id: 'xiaomi', name: 'Xiaomi' },
  { id: 'oppo', name: 'Oppo' },
  { id: 'vivo', name: 'Vivo' },
  { id: 'huawei', name: 'Huawei' },
  { id: 'honor', name: 'Honor' },
  { id: 'google', name: 'Google Pixel' },
  { id: 'other', name: 'Other' },
]

/** tier: budget | mid | flagship */
export const MODELS = [
  // Apple
  { id: 'ip15pm', brandId: 'apple', name: 'iPhone 15 Pro Max', year: 2023, tier: 'flagship' },
  { id: 'ip15', brandId: 'apple', name: 'iPhone 15', year: 2023, tier: 'flagship' },
  { id: 'ip14', brandId: 'apple', name: 'iPhone 14', year: 2022, tier: 'flagship' },
  { id: 'ip13', brandId: 'apple', name: 'iPhone 13', year: 2021, tier: 'flagship' },
  { id: 'ip12', brandId: 'apple', name: 'iPhone 12', year: 2020, tier: 'mid' },
  { id: 'ip11', brandId: 'apple', name: 'iPhone 11', year: 2019, tier: 'mid' },
  { id: 'ipse3', brandId: 'apple', name: 'iPhone SE (3rd gen)', year: 2022, tier: 'mid' },
  { id: 'ipxr', brandId: 'apple', name: 'iPhone XR', year: 2018, tier: 'mid' },

  // Samsung
  { id: 's24u', brandId: 'samsung', name: 'Galaxy S24 Ultra', year: 2024, tier: 'flagship' },
  { id: 's23', brandId: 'samsung', name: 'Galaxy S23', year: 2023, tier: 'flagship' },
  { id: 's21fe', brandId: 'samsung', name: 'Galaxy S21 FE', year: 2022, tier: 'mid' },
  { id: 'a55', brandId: 'samsung', name: 'Galaxy A55', year: 2024, tier: 'mid' },
  { id: 'a34', brandId: 'samsung', name: 'Galaxy A34', year: 2023, tier: 'mid' },
  { id: 'a15', brandId: 'samsung', name: 'Galaxy A15', year: 2023, tier: 'budget' },
  { id: 'm14', brandId: 'samsung', name: 'Galaxy M14', year: 2023, tier: 'budget' },

  // Xiaomi
  { id: 'mi14', brandId: 'xiaomi', name: 'Xiaomi 14', year: 2024, tier: 'flagship' },
  { id: 'note13p', brandId: 'xiaomi', name: 'Redmi Note 13 Pro', year: 2024, tier: 'mid' },
  { id: 'note12', brandId: 'xiaomi', name: 'Redmi Note 12', year: 2023, tier: 'mid' },
  { id: 'redmi13c', brandId: 'xiaomi', name: 'Redmi 13C', year: 2023, tier: 'budget' },
  { id: 'pocox6', brandId: 'xiaomi', name: 'Poco X6', year: 2024, tier: 'mid' },

  // Oppo
  { id: 'reno11', brandId: 'oppo', name: 'Reno 11', year: 2024, tier: 'mid' },
  { id: 'reno8', brandId: 'oppo', name: 'Reno 8', year: 2022, tier: 'mid' },
  { id: 'a78', brandId: 'oppo', name: 'Oppo A78', year: 2023, tier: 'budget' },
  { id: 'a18', brandId: 'oppo', name: 'Oppo A18', year: 2023, tier: 'budget' },

  // Vivo
  { id: 'v29', brandId: 'vivo', name: 'Vivo V29', year: 2023, tier: 'mid' },
  { id: 'v27', brandId: 'vivo', name: 'Vivo V27', year: 2023, tier: 'mid' },
  { id: 'y27', brandId: 'vivo', name: 'Vivo Y27', year: 2023, tier: 'budget' },
  { id: 'y17s', brandId: 'vivo', name: 'Vivo Y17s', year: 2023, tier: 'budget' },

  // Huawei
  { id: 'p60', brandId: 'huawei', name: 'Huawei P60', year: 2023, tier: 'flagship' },
  { id: 'nova11', brandId: 'huawei', name: 'Huawei Nova 11', year: 2023, tier: 'mid' },
  { id: 'nova9', brandId: 'huawei', name: 'Huawei Nova 9', year: 2021, tier: 'mid' },

  // Honor
  { id: 'magic6', brandId: 'honor', name: 'Honor Magic 6', year: 2024, tier: 'flagship' },
  { id: 'honor90', brandId: 'honor', name: 'Honor 90', year: 2023, tier: 'mid' },
  { id: 'honorx8', brandId: 'honor', name: 'Honor X8', year: 2022, tier: 'budget' },

  // Google
  { id: 'pixel8', brandId: 'google', name: 'Pixel 8', year: 2023, tier: 'flagship' },
  { id: 'pixel7a', brandId: 'google', name: 'Pixel 7a', year: 2023, tier: 'mid' },
  { id: 'pixel6', brandId: 'google', name: 'Pixel 6', year: 2021, tier: 'mid' },

  { id: 'other-model', brandId: 'other', name: 'Other / not listed', year: 2022, tier: 'mid' },
]

/**
 * The 15 faults of step 3 in the diagnose flow. category drives technician
 * matching and spare-part suggestions.
 */
export const PROBLEMS = [
  {
    id: 'display',
    name: 'Display broken / no display',
    description: 'Cracked glass, black screen, lines or discoloured patches.',
    basePartLow: 9000, basePartHigh: 14000, baseLabour: 2500,
    repairHoursLow: 2, repairHoursHigh: 6, category: 'display', needsPart: true,
  },
  {
    id: 'touch',
    name: 'Touch not working',
    description: 'Screen lights up but touch is dead, partly dead or ghost-touching.',
    basePartLow: 6500, basePartHigh: 12000, baseLabour: 2500,
    repairHoursLow: 2, repairHoursHigh: 6, category: 'display', needsPart: true,
  },
  {
    id: 'battery',
    name: 'Battery draining fast',
    description: 'Drops quickly, shuts down above 20%, or swollen battery.',
    basePartLow: 3800, basePartHigh: 6500, baseLabour: 1500,
    repairHoursLow: 1, repairHoursHigh: 3, category: 'battery', needsPart: true,
  },
  {
    id: 'not-charging',
    name: 'Not charging',
    description: 'No response on charge, charges only at an angle, or very slow.',
    basePartLow: 2200, basePartHigh: 5500, baseLabour: 2000,
    repairHoursLow: 2, repairHoursHigh: 8, category: 'charging', needsPart: true,
  },
  {
    id: 'charging-port',
    name: 'Charging port damaged',
    description: 'Bent or broken connector, loose cable fit, debris damage.',
    basePartLow: 2000, basePartHigh: 4200, baseLabour: 2200,
    repairHoursLow: 2, repairHoursHigh: 6, category: 'charging', needsPart: true,
  },
  {
    id: 'no-power',
    name: 'Phone not powering on',
    description: 'Completely dead, no vibration, no charging indicator.',
    basePartLow: 3500, basePartHigh: 16000, baseLabour: 3500,
    repairHoursLow: 24, repairHoursHigh: 72, category: 'board', needsPart: true,
  },
  {
    id: 'boot-loop',
    name: 'Boot loop',
    description: 'Restarts at the logo, never reaches the home screen.',
    basePartLow: 0, basePartHigh: 0, baseLabour: 3500,
    repairHoursLow: 4, repairHoursHigh: 24, category: 'software', needsPart: false,
  },
  {
    id: 'water',
    name: 'Water damage',
    description: 'Dropped in water, rain or other liquid exposure.',
    basePartLow: 2500, basePartHigh: 18000, baseLabour: 4500,
    repairHoursLow: 24, repairHoursHigh: 96, category: 'water', needsPart: true,
  },
  {
    id: 'camera',
    name: 'Camera problem',
    description: 'Blurred, black preview, shaking, or cracked camera glass.',
    basePartLow: 3200, basePartHigh: 9500, baseLabour: 2000,
    repairHoursLow: 2, repairHoursHigh: 8, category: 'camera', needsPart: true,
  },
  {
    id: 'speaker',
    name: 'Speaker problem',
    description: 'No sound, distorted or very low volume on calls or media.',
    basePartLow: 1500, basePartHigh: 3800, baseLabour: 1800,
    repairHoursLow: 2, repairHoursHigh: 6, category: 'audio', needsPart: true,
  },
  {
    id: 'microphone',
    name: 'Microphone problem',
    description: 'The other side cannot hear you, or recordings are silent.',
    basePartLow: 1400, basePartHigh: 3500, baseLabour: 1800,
    repairHoursLow: 2, repairHoursHigh: 6, category: 'audio', needsPart: true,
  },
  {
    id: 'network',
    name: 'Network / SIM problem',
    description: 'No service, SIM not detected, drops calls, no mobile data.',
    basePartLow: 2000, basePartHigh: 9000, baseLabour: 3000,
    repairHoursLow: 6, repairHoursHigh: 48, category: 'network', needsPart: true,
  },
  {
    id: 'software',
    name: 'Software problem',
    description: 'Hangs, app crashes, forgotten pattern, or needs a flash.',
    basePartLow: 0, basePartHigh: 0, baseLabour: 2800,
    repairHoursLow: 2, repairHoursHigh: 12, category: 'software', needsPart: false,
  },
  {
    id: 'motherboard',
    name: 'Motherboard problem',
    description: 'Short circuit, IC fault, or damage after a fall or bad charger.',
    basePartLow: 4500, basePartHigh: 22000, baseLabour: 5500,
    repairHoursLow: 48, repairHoursHigh: 120, category: 'board', needsPart: true,
  },
  {
    id: 'other',
    name: 'Other',
    description: 'Something else - describe it and attach a photo or video.',
    basePartLow: 1500, basePartHigh: 12000, baseLabour: 2500,
    repairHoursLow: 4, repairHoursHigh: 48, category: 'other', needsPart: true,
  },
]

export const REPAIR_CATEGORIES = [
  { id: 'display', label: 'Display' },
  { id: 'battery', label: 'Battery' },
  { id: 'charging', label: 'Charging' },
  { id: 'board', label: 'Motherboard' },
  { id: 'water', label: 'Water damage' },
  { id: 'camera', label: 'Camera' },
  { id: 'audio', label: 'Speaker / mic' },
  { id: 'network', label: 'Network / SIM' },
  { id: 'software', label: 'Software' },
  { id: 'other', label: 'Other' },
]

export const PART_CATEGORIES = [
  { id: 'display', label: 'LCD / Display' },
  { id: 'battery', label: 'Battery' },
  { id: 'charging_connector', label: 'Charging connector' },
  { id: 'charging_flex', label: 'Charging flex' },
  { id: 'camera', label: 'Camera' },
  { id: 'speaker', label: 'Speaker' },
  { id: 'microphone', label: 'Microphone' },
  { id: 'board_component', label: 'Motherboard components' },
  { id: 'ic', label: 'ICs' },
  { id: 'back_glass', label: 'Back glass' },
  { id: 'housing', label: 'Housing' },
  { id: 'buttons_flex', label: 'Buttons & flex cables' },
]

/** Service areas for the manual location change (module 6.1). */
export const AREAS = [
  { name: 'Colombo 03 - Kollupitiya', lat: 6.9022, lng: 79.8607 },
  { name: 'Colombo 04 - Bambalapitiya', lat: 6.8921, lng: 79.8565 },
  { name: 'Colombo 06 - Wellawatte', lat: 6.8742, lng: 79.8614 },
  { name: 'Colombo 07 - Cinnamon Gardens', lat: 6.9147, lng: 79.873 },
  { name: 'Colombo 11 - Pettah', lat: 6.9369, lng: 79.8542 },
  { name: 'Dehiwala', lat: 6.8511, lng: 79.8653 },
  { name: 'Mount Lavinia', lat: 6.8389, lng: 79.8653 },
  { name: 'Nugegoda', lat: 6.8649, lng: 79.8997 },
  { name: 'Maharagama', lat: 6.8464, lng: 79.9265 },
  { name: 'Kottawa', lat: 6.8411, lng: 79.9654 },
  { name: 'Moratuwa', lat: 6.798, lng: 79.883 },
  { name: 'Panadura', lat: 6.7132, lng: 79.9026 },
  { name: 'Kadawatha', lat: 7.0004, lng: 79.9507 },
  { name: 'Kelaniya', lat: 6.9553, lng: 79.9219 },
  { name: 'Negombo', lat: 7.2086, lng: 79.8358 },
  { name: 'Kandy', lat: 7.2906, lng: 80.6337 },
  { name: 'Galle', lat: 6.0535, lng: 80.221 },
  { name: 'Matara', lat: 5.9549, lng: 80.555 },
  { name: 'Kurunegala', lat: 7.4863, lng: 80.3647 },
  { name: 'Jaffna', lat: 9.6615, lng: 80.0255 },
]

export const DEFAULT_AREA = AREAS[2] // Wellawatte

export type Brand = (typeof BRANDS)[number]
export type Model = (typeof MODELS)[number]
export type Problem = (typeof PROBLEMS)[number]
export type Area = (typeof AREAS)[number]

export const brand = (id: string): Brand | null => BRANDS.find((b) => b.id === id) || null
export const model = (id: string): Model | null => MODELS.find((m) => m.id === id) || null
export const problem = (id: string): Problem | null => PROBLEMS.find((p) => p.id === id) || null
export const area = (name: string): Area => AREAS.find((a) => a.name === name) || DEFAULT_AREA
