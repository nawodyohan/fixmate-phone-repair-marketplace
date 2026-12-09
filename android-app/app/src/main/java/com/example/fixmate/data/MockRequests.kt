package com.example.fixmate.data

import com.example.fixmate.domain.ChatMessage
import com.example.fixmate.domain.ChatThread
import com.example.fixmate.domain.EstimateEngine
import com.example.fixmate.domain.Quotation
import com.example.fixmate.domain.QuotationStatus
import com.example.fixmate.domain.RepairRequest
import com.example.fixmate.domain.RequestStatus
import com.example.fixmate.domain.StatusEvent

/**
 * Seed repair requests, the quotations technicians sent against them, and the
 * chat threads that followed (modules 6.7 and 6.8).
 *
 * Estimates are produced by the same engine the live diagnose flow uses, so the
 * seeded history and anything created in-app stay consistent.
 */
object MockRequests {

    private fun estimateFor(problemId: String, modelId: String) =
        EstimateEngine.estimate(
            problem = MockCatalog.problem(problemId)!!,
            model = MockCatalog.model(modelId)
        )

    val requests: List<RepairRequest> = listOf(
        // Open request, three quotations waiting to be compared.
        RepairRequest(
            id = "req-1001",
            customerId = "u-001",
            brandId = "samsung",
            modelId = "a34",
            problemId = "display",
            notes = "Dropped on a tiled floor. Screen shows lines on the left side and touch is dead in that strip.",
            attachmentCount = 2,
            area = "Colombo 06 - Wellawatte",
            preferredTime = "Tomorrow morning",
            budgetCeiling = 20000,
            estimate = estimateFor("display", "a34"),
            status = RequestStatus.QUOTED,
            createdAt = "14 Oct 2026, 9.12 AM",
            statusHistory = listOf(
                StatusEvent(RequestStatus.OPEN, "14 Oct, 9.12 AM", "Request sent to 6 nearby technicians"),
                StatusEvent(RequestStatus.QUOTED, "14 Oct, 10.48 AM", "3 quotations received")
            )
        ),
        // Repair currently under way.
        RepairRequest(
            id = "req-1002",
            customerId = "u-001",
            brandId = "apple",
            modelId = "ip13",
            problemId = "battery",
            notes = "Battery health is at 79% and the phone shuts down at around 15%.",
            attachmentCount = 0,
            area = "Colombo 06 - Wellawatte",
            preferredTime = "Today evening",
            budgetCeiling = 15000,
            estimate = estimateFor("battery", "ip13"),
            status = RequestStatus.IN_PROGRESS,
            createdAt = "13 Oct 2026, 4.30 PM",
            assignedTechnicianId = "t-001",
            agreedPrice = 12500,
            statusHistory = listOf(
                StatusEvent(RequestStatus.OPEN, "13 Oct, 4.30 PM", "Request sent to 5 nearby technicians"),
                StatusEvent(RequestStatus.QUOTED, "13 Oct, 5.02 PM", "2 quotations received"),
                StatusEvent(RequestStatus.ACCEPTED, "13 Oct, 6.15 PM", "FixPoint Mobile Care assigned at LKR 12,500"),
                StatusEvent(RequestStatus.IN_PROGRESS, "14 Oct, 10.05 AM", "Original battery fitted, calibrating")
            )
        ),
        // Completed and already rated.
        RepairRequest(
            id = "req-903",
            customerId = "u-001",
            brandId = "xiaomi",
            modelId = "note12",
            problemId = "software",
            notes = "Stuck on the MIUI logo after an update. No backup taken, data matters.",
            attachmentCount = 1,
            area = "Nugegoda",
            preferredTime = "Any weekday",
            budgetCeiling = 6000,
            estimate = estimateFor("software", "note12"),
            status = RequestStatus.COMPLETED,
            createdAt = "01 Oct 2026, 11.20 AM",
            assignedTechnicianId = "t-002",
            agreedPrice = 3200,
            rated = true,
            statusHistory = listOf(
                StatusEvent(RequestStatus.OPEN, "01 Oct, 11.20 AM"),
                StatusEvent(RequestStatus.QUOTED, "01 Oct, 12.05 PM", "4 quotations received"),
                StatusEvent(RequestStatus.ACCEPTED, "01 Oct, 1.40 PM", "Mobile Care Centre assigned at LKR 3,200"),
                StatusEvent(RequestStatus.IN_PROGRESS, "02 Oct, 9.30 AM", "Flashing firmware, data preserved"),
                StatusEvent(RequestStatus.READY, "02 Oct, 3.10 PM", "Ready for pickup"),
                StatusEvent(RequestStatus.COMPLETED, "02 Oct, 6.00 PM", "Collected and paid")
            )
        ),
        // Completed but not yet rated - drives the "rate your repair" prompt.
        RepairRequest(
            id = "req-904",
            customerId = "u-001",
            brandId = "apple",
            modelId = "ip11",
            problemId = "charging-port",
            notes = "Cable only charges when held at an angle.",
            attachmentCount = 0,
            area = "Colombo 06 - Wellawatte",
            preferredTime = "Weekend",
            budgetCeiling = 8000,
            estimate = estimateFor("charging-port", "ip11"),
            status = RequestStatus.COMPLETED,
            createdAt = "26 Sep 2026, 2.05 PM",
            assignedTechnicianId = "t-007",
            agreedPrice = 4500,
            rated = false,
            statusHistory = listOf(
                StatusEvent(RequestStatus.OPEN, "26 Sep, 2.05 PM"),
                StatusEvent(RequestStatus.ACCEPTED, "26 Sep, 4.20 PM", "CellMedic assigned at LKR 4,500"),
                StatusEvent(RequestStatus.IN_PROGRESS, "27 Sep, 10.00 AM"),
                StatusEvent(RequestStatus.COMPLETED, "27 Sep, 5.30 PM", "Port replaced and tested")
            )
        ),
        // Cancelled, for history completeness.
        RepairRequest(
            id = "req-905",
            customerId = "u-001",
            brandId = "oppo",
            modelId = "a78",
            problemId = "speaker",
            notes = "Call speaker very low. Fixed itself after a restart, so cancelling.",
            attachmentCount = 0,
            area = "Dehiwala",
            preferredTime = "Flexible",
            budgetCeiling = null,
            estimate = estimateFor("speaker", "a78"),
            status = RequestStatus.CANCELLED,
            createdAt = "18 Sep 2026, 7.45 PM",
            statusHistory = listOf(
                StatusEvent(RequestStatus.OPEN, "18 Sep, 7.45 PM"),
                StatusEvent(RequestStatus.CANCELLED, "19 Sep, 8.10 AM", "Cancelled by customer")
            )
        ),
        // Requests from other customers - these are the technician's inbound leads.
        RepairRequest(
            id = "req-2001",
            customerId = "u-002",
            brandId = "apple",
            modelId = "ip14",
            problemId = "display",
            notes = "Screen completely black but the phone rings. Need it back today if possible.",
            attachmentCount = 1,
            area = "Nugegoda",
            preferredTime = "Today, before 5 PM",
            budgetCeiling = 45000,
            estimate = estimateFor("display", "ip14"),
            status = RequestStatus.OPEN,
            createdAt = "15 Oct 2026, 8.05 AM",
            statusHistory = listOf(StatusEvent(RequestStatus.OPEN, "15 Oct, 8.05 AM"))
        ),
        RepairRequest(
            id = "req-2002",
            customerId = "u-003",
            brandId = "samsung",
            modelId = "s23",
            problemId = "water",
            notes = "Fell into a bucket of water yesterday. Switched off immediately, not turned on since.",
            attachmentCount = 3,
            area = "Dehiwala",
            preferredTime = "As soon as possible",
            budgetCeiling = 30000,
            estimate = estimateFor("water", "s23"),
            status = RequestStatus.OPEN,
            createdAt = "15 Oct 2026, 7.40 AM",
            statusHistory = listOf(StatusEvent(RequestStatus.OPEN, "15 Oct, 7.40 AM"))
        ),
        RepairRequest(
            id = "req-2003",
            customerId = "u-004",
            brandId = "xiaomi",
            modelId = "note13p",
            problemId = "not-charging",
            notes = "Tried three cables and two adapters, no charging at all. Phone is 8 months old.",
            attachmentCount = 0,
            area = "Colombo 04 - Bambalapitiya",
            preferredTime = "Tomorrow afternoon",
            budgetCeiling = 9000,
            estimate = estimateFor("not-charging", "note13p"),
            status = RequestStatus.OPEN,
            createdAt = "14 Oct 2026, 6.25 PM",
            statusHistory = listOf(StatusEvent(RequestStatus.OPEN, "14 Oct, 6.25 PM"))
        ),
        RepairRequest(
            id = "req-2004",
            customerId = "u-005",
            brandId = "vivo",
            modelId = "y27",
            problemId = "no-power",
            notes = "Completely dead after charging overnight with a cheap charger.",
            attachmentCount = 1,
            area = "Maharagama",
            preferredTime = "This week",
            budgetCeiling = 12000,
            estimate = estimateFor("no-power", "y27"),
            status = RequestStatus.ACCEPTED,
            createdAt = "12 Oct 2026, 10.15 AM",
            assignedTechnicianId = "t-001",
            agreedPrice = 7500,
            statusHistory = listOf(
                StatusEvent(RequestStatus.OPEN, "12 Oct, 10.15 AM"),
                StatusEvent(RequestStatus.ACCEPTED, "12 Oct, 2.30 PM", "FixPoint Mobile Care assigned at LKR 7,500")
            )
        ),
        RepairRequest(
            id = "req-2005",
            customerId = "u-002",
            brandId = "samsung",
            modelId = "a15",
            problemId = "battery",
            notes = "Battery drains from 100% to 20% in three hours.",
            attachmentCount = 0,
            area = "Nugegoda",
            preferredTime = "Saturday",
            budgetCeiling = 7000,
            estimate = estimateFor("battery", "a15"),
            status = RequestStatus.READY,
            createdAt = "11 Oct 2026, 3.50 PM",
            assignedTechnicianId = "t-001",
            agreedPrice = 5200,
            statusHistory = listOf(
                StatusEvent(RequestStatus.OPEN, "11 Oct, 3.50 PM"),
                StatusEvent(RequestStatus.ACCEPTED, "11 Oct, 5.00 PM", "Assigned at LKR 5,200"),
                StatusEvent(RequestStatus.IN_PROGRESS, "12 Oct, 9.15 AM"),
                StatusEvent(RequestStatus.READY, "12 Oct, 11.40 AM", "Ready for pickup")
            )
        )
    )

    val quotations: List<Quotation> = listOf(
        // Against req-1001, the Galaxy A34 display.
        Quotation(
            id = "q-001", requestId = "req-1001", technicianId = "t-002",
            priceLow = 16500, priceHigh = 16500,
            repairTimeLabel = "2 hours, while you wait",
            partsNote = "AMOLED with frame, OEM grade A",
            partAvailable = true,
            warrantyLabel = "3 months on the part",
            message = "I have the A34 panel in stock. Bring it before 4 PM and you will have it back the same day.",
            sentAt = "14 Oct, 9.41 AM"
        ),
        Quotation(
            id = "q-002", requestId = "req-1001", technicianId = "t-004",
            priceLow = 11800, priceHigh = 11800,
            repairTimeLabel = "1 hour",
            partsNote = "Compatible copy display, no frame",
            partAvailable = true,
            warrantyLabel = "1 month on the part",
            message = "Copy display, good quality. Cheapest option. Original one is 18,000 if you want that instead.",
            sentAt = "14 Oct, 10.02 AM"
        ),
        Quotation(
            id = "q-003", requestId = "req-1001", technicianId = "t-010",
            priceLow = 21500, priceHigh = 21500,
            repairTimeLabel = "2 hours",
            partsNote = "Samsung service-pack display with frame",
            partAvailable = true,
            warrantyLabel = "6 months on the part and labour",
            message = "Genuine Samsung service pack only. Includes frame replacement and water-resistant adhesive.",
            sentAt = "14 Oct, 10.48 AM"
        ),
        // Against req-1002, the iPhone 13 battery - one accepted, one declined.
        Quotation(
            id = "q-010", requestId = "req-1002", technicianId = "t-001",
            priceLow = 12500, priceHigh = 12500,
            repairTimeLabel = "1 hour",
            partsNote = "Original 3227mAh battery, health resets to 100%",
            partAvailable = true,
            warrantyLabel = "6 months",
            message = "Original battery in stock. No battery-health warning after fitting.",
            status = QuotationStatus.ACCEPTED,
            sentAt = "13 Oct, 4.52 PM"
        ),
        Quotation(
            id = "q-011", requestId = "req-1002", technicianId = "t-004",
            priceLow = 6500, priceHigh = 6500,
            repairTimeLabel = "30 minutes",
            partsNote = "Compatible battery, health warning will show",
            partAvailable = true,
            warrantyLabel = "1 month",
            message = "Cheap option if you only need the phone to last the day.",
            status = QuotationStatus.DECLINED,
            sentAt = "13 Oct, 5.02 PM"
        ),
        // Against req-2003, so the technician dashboard has a sent quotation.
        Quotation(
            id = "q-020", requestId = "req-2003", technicianId = "t-001",
            priceLow = 4500, priceHigh = 6500,
            repairTimeLabel = "3 hours",
            partsNote = "Charging sub-board; final price depends on whether the PMIC is also damaged",
            partAvailable = true,
            warrantyLabel = "3 months",
            message = "Bring it in for a free check. If it is only the sub-board, the lower price applies.",
            sentAt = "14 Oct, 7.10 PM"
        )
    )

    val threads: List<ChatThread> = listOf(
        ChatThread("th-001", "t-001", "req-1002", "Battery is fitted, calibrating now. Ready by 12.", "10.05 AM", 1),
        ChatThread("th-002", "t-002", "req-1001", "I have the A34 panel in stock, come before 4 PM.", "9.41 AM", 0),
        ChatThread("th-003", "t-010", "req-1001", "Genuine service pack only, 6 months warranty.", "Yesterday", 0),
        ChatThread("th-004", "t-007", "req-904", "Port replaced and tested, you can collect it.", "27 Sep", 0)
    )

    val messages: List<ChatMessage> = listOf(
        // Thread 1 - active battery repair.
        ChatMessage("m-001", "th-001", true, "Hi, I accepted your quotation for the iPhone 13 battery. Can I drop it today at 6?", "Yesterday 6.20 PM"),
        ChatMessage("m-002", "th-001", false, "Yes, that is fine. Shop closes at 7 so anytime before 6.30 works.", "Yesterday 6.24 PM"),
        ChatMessage("m-003", "th-001", true, "Dropped it at the counter. Thanks.", "Yesterday 6.40 PM"),
        ChatMessage("m-004", "th-001", false, "Received. Original battery confirmed in stock, I will start in the morning.", "Yesterday 6.45 PM"),
        ChatMessage("m-005", "th-001", false, "Battery is fitted, calibrating now. Ready by 12.", "10.05 AM"),

        // Thread 2 - quotation discussion.
        ChatMessage("m-010", "th-002", true, "Is the 16,500 price with the frame or without?", "9.50 AM"),
        ChatMessage("m-011", "th-002", false, "With frame, OEM grade A. Touch and colours are very close to original.", "9.52 AM"),
        ChatMessage("m-012", "th-002", false, "I have the A34 panel in stock, come before 4 PM.", "9.41 AM"),

        // Thread 3.
        ChatMessage("m-020", "th-003", true, "Why is yours 5,000 more than the other shop?", "Yesterday"),
        ChatMessage("m-021", "th-003", false, "Genuine service pack only, 6 months warranty.", "Yesterday"),

        // Thread 4 - completed job.
        ChatMessage("m-030", "th-004", false, "Port replaced and tested, you can collect it.", "27 Sep"),
        ChatMessage("m-031", "th-004", true, "Collected, working well. Thank you.", "27 Sep")
    )

    fun quotationsFor(requestId: String): List<Quotation> =
        quotations.filter { it.requestId == requestId }

    fun messagesFor(threadId: String): List<ChatMessage> =
        messages.filter { it.threadId == threadId }
}
