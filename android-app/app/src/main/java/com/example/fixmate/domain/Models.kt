package com.example.fixmate.domain

/**
 * Domain model for FixMate. These are the mock data classes called for in
 * section 11 of the concept document (Technician, Part, Problem, Review,
 * RepairRequest) plus the supporting types the screens need.
 *
 * Everything is immutable; state changes go through AppStore, which replaces
 * objects rather than mutating them.
 */

enum class UserRole { CUSTOMER, TECHNICIAN, ADMIN }

data class User(
    val id: String,
    val name: String,
    val email: String,
    val phone: String,
    val role: UserRole,
    val city: String,
    val joined: String,
    val blocked: Boolean = false
)

data class Brand(
    val id: String,
    val name: String
)

/** Tier drives the cost multiplier in [EstimateEngine]. */
enum class ModelTier { BUDGET, MID, FLAGSHIP }

data class PhoneModel(
    val id: String,
    val brandId: String,
    val name: String,
    val year: Int,
    val tier: ModelTier
)

/** A fault the user can pick in step 3 of the diagnose flow. */
data class Problem(
    val id: String,
    val name: String,
    val description: String,
    /** Spare part cost range in LKR for a mid-tier handset. */
    val basePartLow: Int,
    val basePartHigh: Int,
    /** Labour / service charge in LKR for a mid-tier handset. */
    val baseLabour: Int,
    /** Typical turnaround, in hours. */
    val repairHoursLow: Int,
    val repairHoursHigh: Int,
    /** Which repair category a technician must offer to receive this job. */
    val category: RepairCategory,
    val needsPart: Boolean = true
)

enum class RepairCategory(val label: String) {
    DISPLAY("Display"),
    BATTERY("Battery"),
    CHARGING("Charging"),
    WATER("Water damage"),
    CAMERA("Camera"),
    AUDIO("Audio"),
    NETWORK("Network / SIM"),
    SOFTWARE("Software"),
    BOARD("Motherboard"),
    OTHER("Other")
}

data class GeoPoint(
    val lat: Double,
    val lng: Double
)

data class Technician(
    val id: String,
    val name: String,
    val shopName: String,
    val photoInitials: String,
    val location: GeoPoint,
    val area: String,
    val city: String,
    val distanceKm: Double,
    val rating: Double,
    val reviewCount: Int,
    val completedRepairs: Int,
    val categories: List<RepairCategory>,
    val serviceChargeLow: Int,
    val serviceChargeHigh: Int,
    val workingHours: String,
    val available: Boolean,
    val verified: Boolean,
    val phone: String,
    val whatsapp: String,
    val about: String,
    val yearsExperience: Int,
    val services: List<TechnicianService> = emptyList()
)

/** A priced service line on a technician profile (module 6.10). */
data class TechnicianService(
    val id: String,
    val category: RepairCategory,
    val title: String,
    val priceLow: Int,
    val priceHigh: Int,
    val durationLabel: String
)

enum class PartQuality(val label: String) {
    ORIGINAL("Original / OEM"),
    OEM_PLUS("OEM grade A"),
    COPY("Compatible copy"),
    REFURBISHED("Refurbished")
}

enum class PartCategory(val label: String) {
    DISPLAY("LCD / Display"),
    BATTERY("Battery"),
    CHARGING_CONNECTOR("Charging connector"),
    CHARGING_FLEX("Charging flex"),
    CAMERA("Camera"),
    SPEAKER("Speaker"),
    MICROPHONE("Microphone"),
    BOARD_COMPONENT("Motherboard components"),
    IC("ICs"),
    BACK_GLASS("Back glass"),
    HOUSING("Housing"),
    BUTTONS_FLEX("Buttons & flex cables")
}

data class Supplier(
    val id: String,
    val name: String,
    val area: String,
    val city: String,
    val distanceKm: Double,
    val rating: Double,
    val reviewCount: Int,
    val phone: String,
    val verified: Boolean,
    val workingHours: String
)

data class SparePart(
    val id: String,
    val name: String,
    val category: PartCategory,
    val quality: PartQuality,
    val compatibleModelIds: List<String>,
    val compatibilityNote: String,
    val price: Int,
    val inStock: Boolean,
    val stockCount: Int,
    val supplierId: String,
    val warrantyMonths: Int
)

enum class RequestStatus(val label: String) {
    DRAFT("Draft"),
    OPEN("Awaiting quotations"),
    QUOTED("Quotations received"),
    ACCEPTED("Technician assigned"),
    IN_PROGRESS("Repair in progress"),
    READY("Ready for pickup"),
    COMPLETED("Completed"),
    CANCELLED("Cancelled")
}

enum class QuotationStatus { PENDING, ACCEPTED, DECLINED }

data class Quotation(
    val id: String,
    val requestId: String,
    val technicianId: String,
    val priceLow: Int,
    val priceHigh: Int,
    val repairTimeLabel: String,
    val partsNote: String,
    val partAvailable: Boolean,
    val warrantyLabel: String,
    val message: String,
    val status: QuotationStatus = QuotationStatus.PENDING,
    val sentAt: String = "just now"
)

data class RepairRequest(
    val id: String,
    val customerId: String,
    val brandId: String,
    val modelId: String,
    val problemId: String,
    val notes: String,
    /** Count of attached photos/videos; the demo build does not store media. */
    val attachmentCount: Int,
    val area: String,
    val preferredTime: String,
    val budgetCeiling: Int?,
    val estimate: CostEstimate,
    val status: RequestStatus,
    val createdAt: String,
    val assignedTechnicianId: String? = null,
    val agreedPrice: Int? = null,
    val statusHistory: List<StatusEvent> = emptyList(),
    val rated: Boolean = false
)

data class StatusEvent(
    val status: RequestStatus,
    val at: String,
    val note: String = ""
)

/** Output of module 6.3, the repair-cost estimation. */
data class CostEstimate(
    val partLow: Int,
    val partHigh: Int,
    val labour: Int,
    val totalLow: Int,
    val totalHigh: Int,
    val timeLabel: String,
    val needsPart: Boolean
) {
    companion object {
        val DISCLAIMER =
            "This is an estimated price. The final price may change after technician inspection."
    }
}

data class Review(
    val id: String,
    val technicianId: String,
    val customerName: String,
    val requestId: String?,
    val stars: Int,
    val repairQuality: Int,
    val serviceQuality: Int,
    val priceSatisfaction: Int,
    val timeTaken: Int,
    val comment: String,
    val date: String,
    val verified: Boolean,
    val hidden: Boolean = false
)

data class ChatMessage(
    val id: String,
    val threadId: String,
    val fromMe: Boolean,
    val text: String,
    val time: String
)

data class ChatThread(
    val id: String,
    val technicianId: String,
    val requestId: String?,
    val lastMessage: String,
    val lastTime: String,
    val unread: Int
)

/** A user-reported technician or review, for the admin moderation queue. */
data class Report(
    val id: String,
    val targetName: String,
    val targetKind: String,
    val reportedBy: String,
    val reason: String,
    val date: String,
    val resolved: Boolean = false
)

/** Editable cost band in the admin panel (module 6.11). */
data class CostRange(
    val problemId: String,
    val partLow: Int,
    val partHigh: Int,
    val labour: Int
)
