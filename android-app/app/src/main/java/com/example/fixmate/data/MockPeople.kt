package com.example.fixmate.data

import com.example.fixmate.domain.GeoPoint
import com.example.fixmate.domain.RepairCategory
import com.example.fixmate.domain.Report
import com.example.fixmate.domain.Review
import com.example.fixmate.domain.Supplier
import com.example.fixmate.domain.Technician
import com.example.fixmate.domain.TechnicianService
import com.example.fixmate.domain.User
import com.example.fixmate.domain.UserRole

/**
 * Technicians, suppliers, customers and reviews.
 * Coordinates are real Colombo-area points so the map view plots sensibly.
 */
object MockPeople {

    /** The signed-in customer in the demo. */
    val currentCustomer = User(
        id = "u-001",
        name = "Methsara Chiranga",
        email = "methsara@example.com",
        phone = "+94 77 123 4567",
        role = UserRole.CUSTOMER,
        city = "Colombo 06 - Wellawatte",
        joined = "Jan 2026"
    )

    /** The technician account used when the app is opened in technician mode. */
    val currentTechnicianUser = User(
        id = "u-t01",
        name = "Nuwan Perera",
        email = "nuwan.fixpoint@example.com",
        phone = "+94 71 884 2210",
        role = UserRole.TECHNICIAN,
        city = "Colombo 06 - Wellawatte",
        joined = "Mar 2025"
    )

    val currentAdminUser = User(
        id = "u-a01",
        name = "FixMate Admin",
        email = "admin@fixmate.lk",
        phone = "+94 70 000 0000",
        role = UserRole.ADMIN,
        city = "Colombo 03 - Kollupitiya",
        joined = "Nov 2024"
    )

    val users: List<User> = listOf(
        currentCustomer,
        currentTechnicianUser,
        currentAdminUser,
        User("u-002", "Dilani Fernando", "dilani@example.com", "+94 76 220 1188", UserRole.CUSTOMER, "Nugegoda", "Feb 2026"),
        User("u-003", "Kasun Jayawardena", "kasunj@example.com", "+94 77 554 9021", UserRole.CUSTOMER, "Dehiwala", "Feb 2026"),
        User("u-004", "Fathima Rizwan", "fathima.r@example.com", "+94 75 318 7764", UserRole.CUSTOMER, "Colombo 04 - Bambalapitiya", "Mar 2026"),
        User("u-005", "Saman Kumara", "saman.k@example.com", "+94 78 661 4432", UserRole.CUSTOMER, "Maharagama", "Apr 2026"),
        User("u-006", "Tharindu Silva", "tharindu@example.com", "+94 71 990 5512", UserRole.CUSTOMER, "Moratuwa", "May 2026", blocked = true),
        User("u-t02", "Ruwan Dissanayake", "ruwan.mobilecare@example.com", "+94 77 345 6611", UserRole.TECHNICIAN, "Nugegoda", "Jun 2025"),
        User("u-t03", "Ishara Madushan", "ishara.gadgetlab@example.com", "+94 76 712 3390", UserRole.TECHNICIAN, "Dehiwala", "Aug 2025"),
        User("u-s01", "Ahamed Nazeer", "nazeer.parts@example.com", "+94 77 801 2233", UserRole.TECHNICIAN, "Colombo 11 - Pettah", "Jul 2025")
    )

    val technicians: List<Technician> = listOf(
        Technician(
            id = "t-001",
            name = "Nuwan Perera",
            shopName = "FixPoint Mobile Care",
            photoInitials = "NP",
            location = GeoPoint(6.8742, 79.8614),
            area = "Colombo 06 - Wellawatte",
            city = "Colombo",
            distanceKm = 1.2,
            rating = 4.8,
            reviewCount = 214,
            completedRepairs = 1860,
            categories = listOf(
                RepairCategory.DISPLAY, RepairCategory.BATTERY, RepairCategory.CHARGING,
                RepairCategory.BOARD, RepairCategory.WATER
            ),
            serviceChargeLow = 1500,
            serviceChargeHigh = 6000,
            workingHours = "Mon-Sat, 9.00 AM - 7.00 PM",
            available = true,
            verified = true,
            phone = "+94 71 884 2210",
            whatsapp = "+94 71 884 2210",
            about = "Board-level specialist with microsoldering experience. Same-day display and battery work, 3-month warranty on parts fitted in the shop.",
            yearsExperience = 11,
            services = listOf(
                TechnicianService("s-001", RepairCategory.DISPLAY, "Display replacement", 9000, 26000, "2-4 hours"),
                TechnicianService("s-002", RepairCategory.BATTERY, "Battery replacement", 4200, 9500, "1 hour"),
                TechnicianService("s-003", RepairCategory.CHARGING, "Charging port rework", 2500, 6500, "3 hours"),
                TechnicianService("s-004", RepairCategory.BOARD, "Motherboard diagnosis", 3500, 22000, "2-5 days"),
                TechnicianService("s-005", RepairCategory.WATER, "Water damage treatment", 4500, 18000, "1-3 days")
            )
        ),
        Technician(
            id = "t-002",
            name = "Ruwan Dissanayake",
            shopName = "Mobile Care Centre",
            photoInitials = "RD",
            location = GeoPoint(6.8649, 79.8997),
            area = "Nugegoda",
            city = "Colombo",
            distanceKm = 2.6,
            rating = 4.6,
            reviewCount = 158,
            completedRepairs = 1240,
            categories = listOf(
                RepairCategory.DISPLAY, RepairCategory.BATTERY, RepairCategory.SOFTWARE,
                RepairCategory.CAMERA, RepairCategory.AUDIO
            ),
            serviceChargeLow = 1200,
            serviceChargeHigh = 4500,
            workingHours = "Mon-Sun, 9.30 AM - 8.00 PM",
            available = true,
            verified = true,
            phone = "+94 77 345 6611",
            whatsapp = "+94 77 345 6611",
            about = "High-volume display and battery shop. Walk-in service while you wait, original and compatible part options quoted side by side.",
            yearsExperience = 8,
            services = listOf(
                TechnicianService("s-011", RepairCategory.DISPLAY, "Display replacement", 8500, 24000, "1-3 hours"),
                TechnicianService("s-012", RepairCategory.BATTERY, "Battery replacement", 3900, 8800, "45 minutes"),
                TechnicianService("s-013", RepairCategory.SOFTWARE, "Software flash / unlock", 2500, 4500, "2-4 hours"),
                TechnicianService("s-014", RepairCategory.CAMERA, "Camera module swap", 3500, 11000, "2 hours")
            )
        ),
        Technician(
            id = "t-003",
            name = "Ishara Madushan",
            shopName = "GadgetLab Repairs",
            photoInitials = "IM",
            location = GeoPoint(6.8511, 79.8653),
            area = "Dehiwala",
            city = "Colombo",
            distanceKm = 3.4,
            rating = 4.9,
            reviewCount = 96,
            completedRepairs = 640,
            categories = listOf(
                RepairCategory.DISPLAY, RepairCategory.BOARD, RepairCategory.NETWORK,
                RepairCategory.CHARGING
            ),
            serviceChargeLow = 2000,
            serviceChargeHigh = 8000,
            workingHours = "Mon-Fri, 10.00 AM - 6.30 PM",
            available = true,
            verified = true,
            phone = "+94 76 712 3390",
            whatsapp = "+94 76 712 3390",
            about = "Apple-focused workshop. Face ID, baseband and no-power faults, with a written diagnosis before any charge.",
            yearsExperience = 7,
            services = listOf(
                TechnicianService("s-021", RepairCategory.BOARD, "No-power board repair", 6500, 24000, "3-5 days"),
                TechnicianService("s-022", RepairCategory.NETWORK, "Baseband / SIM repair", 5500, 15000, "2-4 days"),
                TechnicianService("s-023", RepairCategory.DISPLAY, "Display replacement", 11000, 32000, "2 hours")
            )
        ),
        Technician(
            id = "t-004",
            name = "Ahamed Nazeer",
            shopName = "Pettah Phone Clinic",
            photoInitials = "AN",
            location = GeoPoint(6.9369, 79.8542),
            area = "Colombo 11 - Pettah",
            city = "Colombo",
            distanceKm = 5.8,
            rating = 4.3,
            reviewCount = 302,
            completedRepairs = 2410,
            categories = listOf(
                RepairCategory.DISPLAY, RepairCategory.BATTERY, RepairCategory.CHARGING,
                RepairCategory.AUDIO, RepairCategory.OTHER
            ),
            serviceChargeLow = 900,
            serviceChargeHigh = 3500,
            workingHours = "Mon-Sat, 8.30 AM - 6.00 PM",
            available = true,
            verified = true,
            phone = "+94 77 801 2233",
            whatsapp = "+94 77 801 2233",
            about = "Cheapest compatible parts in the Pettah market, fitted on the spot. Budget-friendly, 1-month warranty.",
            yearsExperience = 14,
            services = listOf(
                TechnicianService("s-031", RepairCategory.DISPLAY, "Compatible display fit", 6500, 16000, "1 hour"),
                TechnicianService("s-032", RepairCategory.BATTERY, "Battery replacement", 3200, 7000, "30 minutes"),
                TechnicianService("s-033", RepairCategory.AUDIO, "Speaker / mic repair", 1500, 4000, "1 hour")
            )
        ),
        Technician(
            id = "t-005",
            name = "Chamodi Weerasinghe",
            shopName = "SmartFix Studio",
            photoInitials = "CW",
            location = GeoPoint(6.8389, 79.8653),
            area = "Mount Lavinia",
            city = "Colombo",
            distanceKm = 6.9,
            rating = 4.7,
            reviewCount = 74,
            completedRepairs = 430,
            categories = listOf(
                RepairCategory.DISPLAY, RepairCategory.BATTERY, RepairCategory.SOFTWARE,
                RepairCategory.CAMERA
            ),
            serviceChargeLow = 1500,
            serviceChargeHigh = 5000,
            workingHours = "Tue-Sun, 10.00 AM - 7.00 PM",
            available = false,
            verified = true,
            phone = "+94 75 442 8890",
            whatsapp = "+94 75 442 8890",
            about = "Appointment-based studio with data-safe handling. Pickup and drop-off available within 5 km.",
            yearsExperience = 5,
            services = listOf(
                TechnicianService("s-041", RepairCategory.DISPLAY, "Display replacement", 9500, 25000, "3 hours"),
                TechnicianService("s-042", RepairCategory.CAMERA, "Camera glass / module", 3200, 10500, "2 hours")
            )
        ),
        Technician(
            id = "t-006",
            name = "Pradeep Bandara",
            shopName = "Quick Mobile Hospital",
            photoInitials = "PB",
            location = GeoPoint(6.8464, 79.9265),
            area = "Maharagama",
            city = "Colombo",
            distanceKm = 8.2,
            rating = 4.1,
            reviewCount = 119,
            completedRepairs = 880,
            categories = listOf(
                RepairCategory.BATTERY, RepairCategory.CHARGING, RepairCategory.SOFTWARE,
                RepairCategory.NETWORK, RepairCategory.WATER
            ),
            serviceChargeLow = 1000,
            serviceChargeHigh = 4000,
            workingHours = "Mon-Sat, 9.00 AM - 6.30 PM",
            available = true,
            verified = false,
            phone = "+94 78 229 1140",
            whatsapp = "+94 78 229 1140",
            about = "Walk-in shop for charging, battery and software faults. Water-damage cleaning with ultrasonic bath.",
            yearsExperience = 6,
            services = listOf(
                TechnicianService("s-051", RepairCategory.CHARGING, "Charging port replacement", 2200, 5500, "2 hours"),
                TechnicianService("s-052", RepairCategory.WATER, "Ultrasonic cleaning", 3500, 9000, "1-2 days")
            )
        ),
        Technician(
            id = "t-007",
            name = "Hashini Gunasekara",
            shopName = "CellMedic",
            photoInitials = "HG",
            location = GeoPoint(6.9147, 79.8730),
            area = "Colombo 07 - Cinnamon Gardens",
            city = "Colombo",
            distanceKm = 4.1,
            rating = 4.5,
            reviewCount = 65,
            completedRepairs = 390,
            categories = listOf(
                RepairCategory.DISPLAY, RepairCategory.AUDIO, RepairCategory.CAMERA,
                RepairCategory.SOFTWARE
            ),
            serviceChargeLow = 1800,
            serviceChargeHigh = 5500,
            workingHours = "Mon-Fri, 9.00 AM - 5.30 PM",
            available = true,
            verified = true,
            phone = "+94 70 556 3321",
            whatsapp = "+94 70 556 3321",
            about = "Clean-room display work for flagship handsets, with OCA laminating done in-house.",
            yearsExperience = 9,
            services = listOf(
                TechnicianService("s-061", RepairCategory.DISPLAY, "Glass-only / OCA laminating", 7500, 19000, "1 day"),
                TechnicianService("s-062", RepairCategory.AUDIO, "Earpiece / loudspeaker", 1800, 4200, "1 hour")
            )
        ),
        Technician(
            id = "t-008",
            name = "Mohamed Irfan",
            shopName = "Irfan Mobile Solutions",
            photoInitials = "MI",
            location = GeoPoint(6.7980, 79.8830),
            area = "Moratuwa",
            city = "Colombo",
            distanceKm = 11.4,
            rating = 4.4,
            reviewCount = 143,
            completedRepairs = 1020,
            categories = listOf(
                RepairCategory.BOARD, RepairCategory.WATER, RepairCategory.NETWORK,
                RepairCategory.CHARGING, RepairCategory.BATTERY
            ),
            serviceChargeLow = 1200,
            serviceChargeHigh = 7000,
            workingHours = "Mon-Sat, 9.00 AM - 7.30 PM",
            available = true,
            verified = true,
            phone = "+94 77 668 2219",
            whatsapp = "+94 77 668 2219",
            about = "Second-opinion board repairs, including phones other shops have declined. Free diagnosis if unrepairable.",
            yearsExperience = 12,
            services = listOf(
                TechnicianService("s-071", RepairCategory.BOARD, "Board-level repair", 4500, 20000, "2-5 days"),
                TechnicianService("s-072", RepairCategory.NETWORK, "Network IC rework", 5000, 12000, "2-3 days")
            )
        ),
        Technician(
            id = "t-009",
            name = "Shanika Rathnayake",
            shopName = "Nugegoda Cell Point",
            photoInitials = "SR",
            location = GeoPoint(6.8729, 79.8893),
            area = "Nugegoda",
            city = "Colombo",
            distanceKm = 2.9,
            rating = 3.9,
            reviewCount = 52,
            completedRepairs = 310,
            categories = listOf(
                RepairCategory.BATTERY, RepairCategory.SOFTWARE, RepairCategory.AUDIO,
                RepairCategory.OTHER
            ),
            serviceChargeLow = 800,
            serviceChargeHigh = 3000,
            workingHours = "Mon-Sun, 10.00 AM - 8.00 PM",
            available = true,
            verified = false,
            phone = "+94 76 110 7745",
            whatsapp = "+94 76 110 7745",
            about = "Small counter shop for quick jobs: batteries, software resets and accessory fitting.",
            yearsExperience = 4,
            services = listOf(
                TechnicianService("s-081", RepairCategory.BATTERY, "Battery replacement", 3000, 6800, "40 minutes"),
                TechnicianService("s-082", RepairCategory.SOFTWARE, "Factory reset / flash", 1800, 3200, "2 hours")
            )
        ),
        Technician(
            id = "t-010",
            name = "Thilina Rajapaksa",
            shopName = "iRepair Lanka",
            photoInitials = "TR",
            location = GeoPoint(6.9022, 79.8607),
            area = "Colombo 03 - Kollupitiya",
            city = "Colombo",
            distanceKm = 3.7,
            rating = 4.8,
            reviewCount = 188,
            completedRepairs = 1510,
            categories = listOf(
                RepairCategory.DISPLAY, RepairCategory.BATTERY, RepairCategory.BOARD,
                RepairCategory.CAMERA, RepairCategory.CHARGING, RepairCategory.WATER
            ),
            serviceChargeLow = 2500,
            serviceChargeHigh = 9000,
            workingHours = "Mon-Sat, 9.30 AM - 7.00 PM",
            available = true,
            verified = true,
            phone = "+94 71 334 9980",
            whatsapp = "+94 71 334 9980",
            about = "Premium service centre using original parts only, with a 6-month warranty and a loan phone for multi-day repairs.",
            yearsExperience = 10,
            services = listOf(
                TechnicianService("s-091", RepairCategory.DISPLAY, "Original display fit", 14000, 42000, "2 hours"),
                TechnicianService("s-092", RepairCategory.BATTERY, "Original battery fit", 6500, 14000, "1 hour"),
                TechnicianService("s-093", RepairCategory.BOARD, "Board repair", 7000, 26000, "2-4 days")
            )
        ),
        Technician(
            id = "t-011",
            name = "Buddhika Senanayake",
            shopName = "TechSavers Kandy",
            photoInitials = "BS",
            location = GeoPoint(7.2906, 80.6337),
            area = "Kandy",
            city = "Kandy",
            distanceKm = 115.0,
            rating = 4.6,
            reviewCount = 88,
            completedRepairs = 720,
            categories = listOf(
                RepairCategory.DISPLAY, RepairCategory.BATTERY, RepairCategory.SOFTWARE,
                RepairCategory.CHARGING
            ),
            serviceChargeLow = 1200,
            serviceChargeHigh = 4500,
            workingHours = "Mon-Sat, 9.00 AM - 6.00 PM",
            available = true,
            verified = true,
            phone = "+94 81 220 4411",
            whatsapp = "+94 81 220 4411",
            about = "Serving the Kandy region with islandwide courier repair for display and battery jobs.",
            yearsExperience = 8,
            services = listOf(
                TechnicianService("s-101", RepairCategory.DISPLAY, "Display replacement", 8000, 22000, "3 hours")
            )
        ),
        Technician(
            id = "t-012",
            name = "Nilanka Perera",
            shopName = "Southern Mobile Hub",
            photoInitials = "NP",
            location = GeoPoint(6.0535, 80.2210),
            area = "Galle",
            city = "Galle",
            distanceKm = 118.0,
            rating = 4.2,
            reviewCount = 61,
            completedRepairs = 480,
            categories = listOf(
                RepairCategory.BATTERY, RepairCategory.CHARGING, RepairCategory.AUDIO,
                RepairCategory.WATER
            ),
            serviceChargeLow = 1000,
            serviceChargeHigh = 4000,
            workingHours = "Mon-Sun, 9.00 AM - 7.00 PM",
            available = true,
            verified = false,
            phone = "+94 91 224 7788",
            whatsapp = "+94 91 224 7788",
            about = "Coastal repairs with a focus on water and corrosion damage from sea air.",
            yearsExperience = 6,
            services = listOf(
                TechnicianService("s-111", RepairCategory.WATER, "Corrosion cleaning", 3000, 9500, "1-2 days")
            )
        )
    )

    val suppliers: List<Supplier> = listOf(
        Supplier("sp-001", "Pettah Spare Centre", "Colombo 11 - Pettah", "Colombo", 5.6, 4.5, 212, "+94 11 234 5566", true, "Mon-Sat, 8.30 AM - 6.00 PM"),
        Supplier("sp-002", "Lanka Mobile Parts", "Colombo 06 - Wellawatte", "Colombo", 1.4, 4.7, 164, "+94 11 255 8890", true, "Mon-Sat, 9.00 AM - 7.00 PM"),
        Supplier("sp-003", "GSM Parts House", "Nugegoda", "Colombo", 2.8, 4.3, 98, "+94 11 281 2234", true, "Mon-Sun, 9.30 AM - 8.00 PM"),
        Supplier("sp-004", "Original Parts Lanka", "Colombo 03 - Kollupitiya", "Colombo", 3.9, 4.8, 77, "+94 11 269 4410", true, "Mon-Fri, 9.00 AM - 6.00 PM"),
        Supplier("sp-005", "Dehiwala Component Store", "Dehiwala", "Colombo", 3.2, 4.0, 54, "+94 11 273 6621", false, "Mon-Sat, 9.00 AM - 6.30 PM"),
        Supplier("sp-006", "IC World", "Colombo 11 - Pettah", "Colombo", 5.9, 4.4, 131, "+94 11 243 9987", true, "Mon-Sat, 9.00 AM - 5.30 PM"),
        Supplier("sp-007", "Kandy Mobile Parts", "Kandy", "Kandy", 114.0, 4.2, 46, "+94 81 221 3320", false, "Mon-Sat, 9.00 AM - 6.00 PM")
    )

    val reviews: List<Review> = listOf(
        Review("r-001", "t-001", "Dilani Fernando", "req-900", 5, 5, 5, 4, 5, "Display changed in two hours and the colours look original. Explained the part options before starting.", "12 Oct 2026", true),
        Review("r-002", "t-001", "Kasun Jayawardena", "req-901", 5, 5, 5, 5, 4, "Took my dead iPhone that two shops refused. Board repair worked and it is still fine after a month.", "28 Sep 2026", true),
        Review("r-003", "t-001", "Saman Kumara", null, 4, 4, 5, 3, 4, "Good work but slightly expensive compared to Pettah. Warranty card given, so fair enough.", "14 Sep 2026", true),
        Review("r-004", "t-002", "Fathima Rizwan", "req-902", 5, 5, 5, 5, 5, "Battery replaced while I waited. Very honest about using a compatible battery to keep the cost down.", "09 Oct 2026", true),
        Review("r-005", "t-002", "Methsara Chiranga", "req-903", 4, 4, 4, 4, 5, "Quick software flash and no data lost. Shop is busy so call before going.", "02 Oct 2026", true),
        Review("r-006", "t-003", "Tharindu Silva", null, 5, 5, 5, 4, 3, "Face ID repair that nobody else could do. Took four days but the written diagnosis was worth it.", "30 Sep 2026", true),
        Review("r-007", "t-003", "Dilani Fernando", null, 5, 5, 4, 5, 4, "Fair price for a baseband repair and kept me updated on WhatsApp daily.", "21 Sep 2026", true),
        Review("r-008", "t-004", "Saman Kumara", null, 4, 3, 4, 5, 5, "Cheapest display in the market and fitted in 40 minutes. Quality is copy, as he clearly said.", "11 Oct 2026", true),
        Review("r-009", "t-004", "Kasun Jayawardena", null, 3, 3, 3, 5, 4, "Price is unbeatable but the screen touch felt slightly different. Acceptable for an old phone.", "27 Sep 2026", true),
        Review("r-010", "t-005", "Fathima Rizwan", null, 5, 5, 5, 4, 5, "Pickup from home, repaired and dropped back the same evening. Excellent handling.", "05 Oct 2026", true),
        Review("r-011", "t-006", "Tharindu Silva", null, 4, 4, 4, 5, 4, "Water-damaged phone revived for a reasonable price. Not verified on the app yet but did good work.", "18 Sep 2026", true),
        Review("r-012", "t-007", "Methsara Chiranga", null, 5, 5, 5, 4, 4, "Glass-only replacement saved me a lot compared to a full display. Clean job.", "08 Oct 2026", true),
        Review("r-013", "t-008", "Saman Kumara", null, 5, 5, 4, 5, 3, "Repaired a board three shops gave up on. Slow but he keeps his word.", "25 Sep 2026", true),
        Review("r-014", "t-009", "Dilani Fernando", null, 3, 3, 3, 4, 4, "Battery replaced fine, but the shop could not help when the charging issue came back.", "16 Sep 2026", true),
        Review("r-015", "t-010", "Kasun Jayawardena", null, 5, 5, 5, 3, 5, "Original parts with six-month warranty and a loan phone for two days. Premium but worth it.", "10 Oct 2026", true),
        Review("r-016", "t-010", "Fathima Rizwan", null, 5, 5, 5, 4, 5, "Only place that had a genuine S24 Ultra display in stock. Professional from start to finish.", "01 Oct 2026", true),
        Review("r-017", "t-011", "Tharindu Silva", null, 5, 4, 5, 5, 4, "Couriered my phone from Colombo and it came back repaired in three days.", "22 Sep 2026", true),
        Review("r-018", "t-004", "Anonymous", null, 1, 1, 1, 2, 2, "Worst shop ever, total scam, do not go there ever!!!", "13 Oct 2026", false, hidden = true)
    )

    val reports: List<Report> = listOf(
        Report("rep-001", "Pettah Phone Clinic", "Technician", "Kasun Jayawardena", "Quoted one price on chat and charged more at the counter.", "13 Oct 2026"),
        Report("rep-002", "Review r-018", "Review", "Pettah Phone Clinic", "Abusive review from a customer who never visited the shop.", "13 Oct 2026"),
        Report("rep-003", "Nugegoda Cell Point", "Technician", "Dilani Fernando", "Did not honour the warranty on a battery fitted two weeks ago.", "09 Oct 2026"),
        Report("rep-004", "Tharindu Silva", "User", "Quick Mobile Hospital", "Repeatedly books repairs and does not turn up.", "05 Oct 2026", resolved = true)
    )

    fun technician(id: String?): Technician? =
        if (id == null) null else technicians.firstOrNull { it.id == id }

    fun technicianName(id: String?): String = technician(id)?.shopName ?: "Unassigned"

    fun supplier(id: String): Supplier? = suppliers.firstOrNull { it.id == id }

    fun supplierName(id: String): String = supplier(id)?.name ?: "Unknown supplier"

    fun reviewsFor(technicianId: String): List<Review> =
        reviews.filter { it.technicianId == technicianId && !it.hidden }
}
