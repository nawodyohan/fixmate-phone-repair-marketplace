package com.example.fixmate.data

import com.example.fixmate.domain.Brand
import com.example.fixmate.domain.ModelTier
import com.example.fixmate.domain.PhoneModel
import com.example.fixmate.domain.Problem
import com.example.fixmate.domain.RepairCategory

/**
 * Brands, models and faults for the diagnose flow (module 6.2).
 * Prices are in LKR and reflect typical Sri Lankan repair-market rates for a
 * mid-tier handset; the engine scales them per brand, tier and model year.
 */
object MockCatalog {

    val brands: List<Brand> = listOf(
        Brand("apple", "Apple"),
        Brand("samsung", "Samsung"),
        Brand("xiaomi", "Xiaomi"),
        Brand("oppo", "Oppo"),
        Brand("vivo", "Vivo"),
        Brand("huawei", "Huawei"),
        Brand("honor", "Honor"),
        Brand("google", "Google Pixel"),
        Brand("other", "Other")
    )

    val models: List<PhoneModel> = listOf(
        // Apple
        PhoneModel("ip15pm", "apple", "iPhone 15 Pro Max", 2023, ModelTier.FLAGSHIP),
        PhoneModel("ip15", "apple", "iPhone 15", 2023, ModelTier.FLAGSHIP),
        PhoneModel("ip14", "apple", "iPhone 14", 2022, ModelTier.FLAGSHIP),
        PhoneModel("ip13", "apple", "iPhone 13", 2021, ModelTier.FLAGSHIP),
        PhoneModel("ip12", "apple", "iPhone 12", 2020, ModelTier.MID),
        PhoneModel("ip11", "apple", "iPhone 11", 2019, ModelTier.MID),
        PhoneModel("ipse3", "apple", "iPhone SE (3rd gen)", 2022, ModelTier.MID),
        PhoneModel("ipxr", "apple", "iPhone XR", 2018, ModelTier.MID),

        // Samsung
        PhoneModel("s24u", "samsung", "Galaxy S24 Ultra", 2024, ModelTier.FLAGSHIP),
        PhoneModel("s23", "samsung", "Galaxy S23", 2023, ModelTier.FLAGSHIP),
        PhoneModel("s21fe", "samsung", "Galaxy S21 FE", 2022, ModelTier.MID),
        PhoneModel("a55", "samsung", "Galaxy A55", 2024, ModelTier.MID),
        PhoneModel("a34", "samsung", "Galaxy A34", 2023, ModelTier.MID),
        PhoneModel("a15", "samsung", "Galaxy A15", 2023, ModelTier.BUDGET),
        PhoneModel("m14", "samsung", "Galaxy M14", 2023, ModelTier.BUDGET),

        // Xiaomi
        PhoneModel("mi14", "xiaomi", "Xiaomi 14", 2024, ModelTier.FLAGSHIP),
        PhoneModel("note13p", "xiaomi", "Redmi Note 13 Pro", 2024, ModelTier.MID),
        PhoneModel("note12", "xiaomi", "Redmi Note 12", 2023, ModelTier.MID),
        PhoneModel("redmi13c", "xiaomi", "Redmi 13C", 2023, ModelTier.BUDGET),
        PhoneModel("pocox6", "xiaomi", "Poco X6", 2024, ModelTier.MID),

        // Oppo
        PhoneModel("reno11", "oppo", "Reno 11", 2024, ModelTier.MID),
        PhoneModel("reno8", "oppo", "Reno 8", 2022, ModelTier.MID),
        PhoneModel("a78", "oppo", "Oppo A78", 2023, ModelTier.BUDGET),
        PhoneModel("a18", "oppo", "Oppo A18", 2023, ModelTier.BUDGET),

        // Vivo
        PhoneModel("v29", "vivo", "Vivo V29", 2023, ModelTier.MID),
        PhoneModel("v27", "vivo", "Vivo V27", 2023, ModelTier.MID),
        PhoneModel("y27", "vivo", "Vivo Y27", 2023, ModelTier.BUDGET),
        PhoneModel("y17s", "vivo", "Vivo Y17s", 2023, ModelTier.BUDGET),

        // Huawei
        PhoneModel("p60", "huawei", "Huawei P60", 2023, ModelTier.FLAGSHIP),
        PhoneModel("nova11", "huawei", "Huawei Nova 11", 2023, ModelTier.MID),
        PhoneModel("nova9", "huawei", "Huawei Nova 9", 2021, ModelTier.MID),

        // Honor
        PhoneModel("magic6", "honor", "Honor Magic 6", 2024, ModelTier.FLAGSHIP),
        PhoneModel("honor90", "honor", "Honor 90", 2023, ModelTier.MID),
        PhoneModel("honorx8", "honor", "Honor X8", 2022, ModelTier.BUDGET),

        // Google
        PhoneModel("pixel8", "google", "Pixel 8", 2023, ModelTier.FLAGSHIP),
        PhoneModel("pixel7a", "google", "Pixel 7a", 2023, ModelTier.MID),
        PhoneModel("pixel6", "google", "Pixel 6", 2021, ModelTier.MID),

        // Other
        PhoneModel("other-model", "other", "Other / not listed", 2022, ModelTier.MID)
    )

    /** The 15 faults listed in step 3 of module 6.2. */
    val problems: List<Problem> = listOf(
        Problem(
            id = "display",
            name = "Display broken / no display",
            description = "Cracked glass, black screen, lines or discoloured patches.",
            basePartLow = 9000, basePartHigh = 14000, baseLabour = 2500,
            repairHoursLow = 2, repairHoursHigh = 6,
            category = RepairCategory.DISPLAY
        ),
        Problem(
            id = "touch",
            name = "Touch not working",
            description = "Screen lights up but touch is dead, partly dead or ghost-touching.",
            basePartLow = 6500, basePartHigh = 12000, baseLabour = 2500,
            repairHoursLow = 2, repairHoursHigh = 6,
            category = RepairCategory.DISPLAY
        ),
        Problem(
            id = "battery",
            name = "Battery draining fast",
            description = "Drops quickly, shuts down above 20%, or swollen battery.",
            basePartLow = 3800, basePartHigh = 6500, baseLabour = 1500,
            repairHoursLow = 1, repairHoursHigh = 3,
            category = RepairCategory.BATTERY
        ),
        Problem(
            id = "not-charging",
            name = "Not charging",
            description = "No response on charge, charges only at an angle, or very slow.",
            basePartLow = 2200, basePartHigh = 5500, baseLabour = 2000,
            repairHoursLow = 2, repairHoursHigh = 8,
            category = RepairCategory.CHARGING
        ),
        Problem(
            id = "charging-port",
            name = "Charging port damaged",
            description = "Bent or broken connector, loose cable fit, debris damage.",
            basePartLow = 2000, basePartHigh = 4200, baseLabour = 2200,
            repairHoursLow = 2, repairHoursHigh = 6,
            category = RepairCategory.CHARGING
        ),
        Problem(
            id = "no-power",
            name = "Phone not powering on",
            description = "Completely dead, no vibration, no charging indicator.",
            basePartLow = 3500, basePartHigh = 16000, baseLabour = 3500,
            repairHoursLow = 24, repairHoursHigh = 72,
            category = RepairCategory.BOARD
        ),
        Problem(
            id = "boot-loop",
            name = "Boot loop",
            description = "Restarts at the logo, never reaches the home screen.",
            basePartLow = 0, basePartHigh = 0, baseLabour = 3500,
            repairHoursLow = 4, repairHoursHigh = 24,
            category = RepairCategory.SOFTWARE,
            needsPart = false
        ),
        Problem(
            id = "water",
            name = "Water damage",
            description = "Dropped in water, rain or other liquid exposure.",
            basePartLow = 2500, basePartHigh = 18000, baseLabour = 4500,
            repairHoursLow = 24, repairHoursHigh = 96,
            category = RepairCategory.WATER
        ),
        Problem(
            id = "camera",
            name = "Camera problem",
            description = "Blurred, black preview, shaking, or cracked camera glass.",
            basePartLow = 3200, basePartHigh = 9500, baseLabour = 2000,
            repairHoursLow = 2, repairHoursHigh = 8,
            category = RepairCategory.CAMERA
        ),
        Problem(
            id = "speaker",
            name = "Speaker problem",
            description = "No sound, distorted or very low volume on calls or media.",
            basePartLow = 1500, basePartHigh = 3800, baseLabour = 1800,
            repairHoursLow = 2, repairHoursHigh = 6,
            category = RepairCategory.AUDIO
        ),
        Problem(
            id = "microphone",
            name = "Microphone problem",
            description = "The other side cannot hear you, or recordings are silent.",
            basePartLow = 1400, basePartHigh = 3500, baseLabour = 1800,
            repairHoursLow = 2, repairHoursHigh = 6,
            category = RepairCategory.AUDIO
        ),
        Problem(
            id = "network",
            name = "Network / SIM problem",
            description = "No service, SIM not detected, drops calls, no mobile data.",
            basePartLow = 2000, basePartHigh = 9000, baseLabour = 3000,
            repairHoursLow = 6, repairHoursHigh = 48,
            category = RepairCategory.NETWORK
        ),
        Problem(
            id = "software",
            name = "Software problem",
            description = "Hangs, app crashes, forgotten pattern, or needs a flash.",
            basePartLow = 0, basePartHigh = 0, baseLabour = 2800,
            repairHoursLow = 2, repairHoursHigh = 12,
            category = RepairCategory.SOFTWARE,
            needsPart = false
        ),
        Problem(
            id = "motherboard",
            name = "Motherboard problem",
            description = "Short circuit, IC fault, or damage after a fall or bad charger.",
            basePartLow = 4500, basePartHigh = 22000, baseLabour = 5500,
            repairHoursLow = 48, repairHoursHigh = 120,
            category = RepairCategory.BOARD
        ),
        Problem(
            id = "other",
            name = "Other",
            description = "Something else — describe it and attach a photo or video.",
            basePartLow = 1500, basePartHigh = 12000, baseLabour = 2500,
            repairHoursLow = 4, repairHoursHigh = 48,
            category = RepairCategory.OTHER
        )
    )

    /** Areas used for the manual location change in module 6.1. */
    val areas: List<String> = listOf(
        "Colombo 03 - Kollupitiya",
        "Colombo 04 - Bambalapitiya",
        "Colombo 06 - Wellawatte",
        "Colombo 07 - Cinnamon Gardens",
        "Colombo 11 - Pettah",
        "Dehiwala",
        "Mount Lavinia",
        "Nugegoda",
        "Maharagama",
        "Kottawa",
        "Moratuwa",
        "Panadura",
        "Kadawatha",
        "Kelaniya",
        "Negombo",
        "Kandy",
        "Galle",
        "Matara",
        "Kurunegala",
        "Jaffna"
    )

    fun brand(id: String): Brand? = brands.firstOrNull { it.id == id }

    fun brandName(id: String): String = brand(id)?.name ?: "Unknown brand"

    fun modelsForBrand(brandId: String): List<PhoneModel> =
        models.filter { it.brandId == brandId }

    fun model(id: String): PhoneModel? = models.firstOrNull { it.id == id }

    fun modelName(id: String): String = model(id)?.name ?: "Unknown model"

    fun problem(id: String): Problem? = problems.firstOrNull { it.id == id }

    fun problemName(id: String): String = problem(id)?.name ?: "Unknown problem"
}
