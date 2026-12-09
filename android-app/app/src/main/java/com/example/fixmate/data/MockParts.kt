package com.example.fixmate.data

import com.example.fixmate.domain.PartCategory
import com.example.fixmate.domain.PartQuality
import com.example.fixmate.domain.SparePart

/**
 * Spare-parts inventory for module 6.4. Every category listed in the concept
 * document is represented, with price, quality grade, stock and supplier.
 */
object MockParts {

    val parts: List<SparePart> = listOf(
        // Displays
        SparePart(
            "p-001", "iPhone 13 OLED display assembly", PartCategory.DISPLAY, PartQuality.ORIGINAL,
            listOf("ip13"), "iPhone 13 only - not compatible with 13 Pro",
            38500, true, 4, "sp-004", 6
        ),
        SparePart(
            "p-002", "iPhone 13 LCD display (incell)", PartCategory.DISPLAY, PartQuality.COPY,
            listOf("ip13"), "iPhone 13 - incell copy, True Tone not retained",
            12500, true, 11, "sp-001", 1
        ),
        SparePart(
            "p-003", "iPhone 11 LCD display assembly", PartCategory.DISPLAY, PartQuality.OEM_PLUS,
            listOf("ip11", "ipxr"), "iPhone 11 and XR share the digitiser frame",
            9800, true, 18, "sp-001", 3
        ),
        SparePart(
            "p-004", "Galaxy S23 AMOLED with frame", PartCategory.DISPLAY, PartQuality.ORIGINAL,
            listOf("s23"), "Service-pack display with frame, Samsung part",
            41000, true, 2, "sp-004", 6
        ),
        SparePart(
            "p-005", "Galaxy A34 AMOLED display", PartCategory.DISPLAY, PartQuality.OEM_PLUS,
            listOf("a34", "a55"), "A34 and A55 - check flex revision before fitting",
            15500, true, 7, "sp-002", 3
        ),
        SparePart(
            "p-006", "Redmi Note 13 Pro display", PartCategory.DISPLAY, PartQuality.OEM_PLUS,
            listOf("note13p", "pocox6"), "Note 13 Pro / Poco X6 shared panel",
            11200, true, 9, "sp-003", 3
        ),
        SparePart(
            "p-007", "Pixel 7a OLED display", PartCategory.DISPLAY, PartQuality.REFURBISHED,
            listOf("pixel7a"), "Refurbished original, minor frame marks",
            18900, false, 0, "sp-002", 2
        ),

        // Batteries
        SparePart(
            "p-010", "iPhone 13 battery 3227mAh", PartCategory.BATTERY, PartQuality.ORIGINAL,
            listOf("ip13"), "Original capacity, health shows 100% after fitting",
            11500, true, 6, "sp-004", 6
        ),
        SparePart(
            "p-011", "iPhone 13 battery (compatible)", PartCategory.BATTERY, PartQuality.COPY,
            listOf("ip13"), "Compatible cell, battery-health warning may appear",
            4800, true, 22, "sp-001", 1
        ),
        SparePart(
            "p-012", "Galaxy S23 battery EB-BS911ABY", PartCategory.BATTERY, PartQuality.ORIGINAL,
            listOf("s23"), "Samsung service-pack battery with adhesive",
            9200, true, 5, "sp-004", 6
        ),
        SparePart(
            "p-013", "Galaxy A-series battery 5000mAh", PartCategory.BATTERY, PartQuality.OEM_PLUS,
            listOf("a34", "a55", "a15", "m14"), "Fits A15/A34/A55/M14 - verify connector position",
            4200, true, 31, "sp-002", 3
        ),
        SparePart(
            "p-014", "Redmi Note 12 battery BN5J", PartCategory.BATTERY, PartQuality.OEM_PLUS,
            listOf("note12", "note13p"), "BN5J cell, Note 12 and Note 13 Pro",
            3600, true, 24, "sp-003", 3
        ),
        SparePart(
            "p-015", "Vivo Y27 battery B-W4", PartCategory.BATTERY, PartQuality.COPY,
            listOf("y27", "y17s"), "Compatible B-W4 replacement",
            3100, true, 15, "sp-003", 1
        ),

        // Charging connectors and flex
        SparePart(
            "p-020", "iPhone 13 charging flex (Lightning)", PartCategory.CHARGING_FLEX, PartQuality.OEM_PLUS,
            listOf("ip13", "ip12"), "Soldered flex - requires board-level fitting",
            4200, true, 12, "sp-001", 3
        ),
        SparePart(
            "p-021", "USB-C connector 16-pin (universal)", PartCategory.CHARGING_CONNECTOR, PartQuality.OEM_PLUS,
            listOf("s23", "a34", "a55", "note13p", "reno11", "v29", "pixel8"),
            "Generic 16-pin USB-C port for soldered boards",
            850, true, 68, "sp-006", 1
        ),
        SparePart(
            "p-022", "Galaxy A34 charging flex board", PartCategory.CHARGING_FLEX, PartQuality.OEM_PLUS,
            listOf("a34", "a55"), "Plug-in flex with mic and USB-C",
            2400, true, 19, "sp-002", 3
        ),
        SparePart(
            "p-023", "Redmi Note 13 Pro charging sub-board", PartCategory.CHARGING_FLEX, PartQuality.COPY,
            listOf("note13p", "pocox6"), "Sub-board with USB-C and microphone",
            1900, true, 16, "sp-003", 1
        ),

        // Cameras
        SparePart(
            "p-030", "iPhone 13 rear camera module", PartCategory.CAMERA, PartQuality.ORIGINAL,
            listOf("ip13"), "Original dual camera - pairing warning on non-genuine tools",
            16500, true, 3, "sp-004", 6
        ),
        SparePart(
            "p-031", "Galaxy S23 main camera 50MP", PartCategory.CAMERA, PartQuality.OEM_PLUS,
            listOf("s23"), "50MP wide module, service pack",
            12800, true, 4, "sp-002", 3
        ),
        SparePart(
            "p-032", "Front camera flex (A-series)", PartCategory.CAMERA, PartQuality.COPY,
            listOf("a34", "a55", "a15"), "Selfie camera flex for Galaxy A-series",
            2200, true, 21, "sp-003", 1
        ),
        SparePart(
            "p-033", "Camera glass lens set (universal)", PartCategory.CAMERA, PartQuality.COPY,
            listOf("ip13", "ip12", "s23", "note13p"), "Rear camera glass only, adhesive included",
            450, true, 94, "sp-001", 0
        ),

        // Audio
        SparePart(
            "p-040", "iPhone loudspeaker module", PartCategory.SPEAKER, PartQuality.OEM_PLUS,
            listOf("ip13", "ip12", "ip11"), "Bottom-firing loudspeaker assembly",
            2600, true, 14, "sp-001", 3
        ),
        SparePart(
            "p-041", "Galaxy loudspeaker buzzer", PartCategory.SPEAKER, PartQuality.COPY,
            listOf("s23", "a34", "a55", "a15"), "Buzzer module with mesh",
            1450, true, 27, "sp-002", 1
        ),
        SparePart(
            "p-042", "Microphone IC / mic can (universal)", PartCategory.MICROPHONE, PartQuality.OEM_PLUS,
            listOf("ip13", "s23", "note13p", "a34"), "Surface-mount mic, soldering required",
            680, true, 52, "sp-006", 1
        ),
        SparePart(
            "p-043", "Earpiece speaker (A-series)", PartCategory.MICROPHONE, PartQuality.COPY,
            listOf("a34", "a15", "m14"), "Earpiece with proximity bracket",
            1250, true, 23, "sp-003", 1
        ),

        // Board-level
        SparePart(
            "p-050", "Tristar / U2 charging IC", PartCategory.IC, PartQuality.OEM_PLUS,
            listOf("ip13", "ip12", "ip11", "ipxr"), "1610A3/U2 charging control IC",
            1800, true, 36, "sp-006", 1
        ),
        SparePart(
            "p-051", "Power management IC (Snapdragon boards)", PartCategory.IC, PartQuality.OEM_PLUS,
            listOf("s23", "note13p", "reno11", "v29"), "PMIC for Snapdragon 7/8-series boards",
            3400, true, 11, "sp-006", 1
        ),
        SparePart(
            "p-052", "Backlight coil and diode set", PartCategory.BOARD_COMPONENT, PartQuality.OEM_PLUS,
            listOf("ip11", "ipxr", "ip12"), "Backlight repair kit, 10 pieces",
            950, true, 44, "sp-006", 0
        ),
        SparePart(
            "p-053", "Charging port filter capacitor kit", PartCategory.BOARD_COMPONENT, PartQuality.COPY,
            listOf("other-model"), "Assorted 0201/0402 capacitors for port rework",
            620, true, 58, "sp-006", 0
        ),

        // Housing and buttons
        SparePart(
            "p-060", "iPhone 13 back glass", PartCategory.BACK_GLASS, PartQuality.OEM_PLUS,
            listOf("ip13"), "Back glass with laser-cut adhesive, camera glass separate",
            5600, true, 8, "sp-001", 1
        ),
        SparePart(
            "p-061", "Galaxy S23 back cover", PartCategory.BACK_GLASS, PartQuality.ORIGINAL,
            listOf("s23"), "Service-pack back cover with adhesive",
            7900, true, 5, "sp-004", 3
        ),
        SparePart(
            "p-062", "Redmi Note 13 Pro middle frame", PartCategory.HOUSING, PartQuality.COPY,
            listOf("note13p"), "Middle frame housing, includes side keys",
            3800, false, 0, "sp-005", 1
        ),
        SparePart(
            "p-063", "Power and volume flex (A-series)", PartCategory.BUTTONS_FLEX, PartQuality.OEM_PLUS,
            listOf("a34", "a55", "a15", "m14"), "Side-key flex cable with bracket",
            1150, true, 29, "sp-002", 1
        ),
        SparePart(
            "p-064", "iPhone volume / mute flex", PartCategory.BUTTONS_FLEX, PartQuality.OEM_PLUS,
            listOf("ip13", "ip12"), "Volume and mute switch flex assembly",
            2100, true, 13, "sp-001", 3
        ),
        SparePart(
            "p-065", "SIM tray set (assorted)", PartCategory.HOUSING, PartQuality.COPY,
            listOf("ip13", "s23", "a34", "note13p"), "Assorted SIM trays with gaskets",
            380, true, 76, "sp-005", 0
        )
    )

    fun part(id: String): SparePart? = parts.firstOrNull { it.id == id }

    fun partsForModel(modelId: String): List<SparePart> =
        parts.filter { it.compatibleModelIds.contains(modelId) }

    fun partsInCategory(category: PartCategory): List<SparePart> =
        parts.filter { it.category == category }
}
