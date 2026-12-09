package com.example.fixmate.ui.screens.requests

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Email
import androidx.compose.material.icons.filled.Star
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.example.fixmate.data.AppStore
import com.example.fixmate.data.MockCatalog
import com.example.fixmate.data.MockPeople
import com.example.fixmate.domain.CostEstimate
import com.example.fixmate.domain.QuotationStatus
import com.example.fixmate.domain.RepairRequest
import com.example.fixmate.domain.RequestStatus
import com.example.fixmate.domain.Review
import com.example.fixmate.domain.formatLkr
import com.example.fixmate.domain.formatLkrRange
import com.example.fixmate.ui.components.ChoiceChipRow
import com.example.fixmate.ui.components.DangerButton
import com.example.fixmate.ui.components.DetailRow
import com.example.fixmate.ui.components.EmptyState
import com.example.fixmate.ui.components.FixCard
import com.example.fixmate.ui.components.LabelledField
import com.example.fixmate.ui.components.LinkButton
import com.example.fixmate.ui.components.NoticeBox
import com.example.fixmate.ui.components.Pill
import com.example.fixmate.ui.components.PrimaryButton
import com.example.fixmate.ui.components.QuotationCard
import com.example.fixmate.ui.components.RequestCard
import com.example.fixmate.ui.components.ScreenScaffold
import com.example.fixmate.ui.components.SecondaryButton
import com.example.fixmate.ui.components.SectionHeader
import com.example.fixmate.ui.components.StarInput
import com.example.fixmate.ui.components.StatusPill
import com.example.fixmate.ui.components.StatusTimeline
import com.example.fixmate.ui.components.ThinDivider
import com.example.fixmate.ui.theme.Amber
import com.example.fixmate.ui.theme.Copper
import com.example.fixmate.ui.theme.Teal

private val activeStatuses = setOf(
    RequestStatus.OPEN,
    RequestStatus.QUOTED,
    RequestStatus.ACCEPTED,
    RequestStatus.IN_PROGRESS,
    RequestStatus.READY
)

/** "My repair requests" from module 6.9, split into active and history. */
@Composable
fun RequestsScreen(
    onRequest: (String) -> Unit,
    onDiagnose: () -> Unit,
    onChats: () -> Unit
) {
    val session by AppStore.session.collectAsState()
    val requests by AppStore.requests.collectAsState()
    val quotations by AppStore.quotations.collectAsState()
    val threads by AppStore.threads.collectAsState()
    var tab by remember { mutableStateOf("Active") }

    val mine = requests.filter { it.customerId == (session?.id ?: "") }
    val active = mine.filter { activeStatuses.contains(it.status) }
    val history = mine.filter { !activeStatuses.contains(it.status) }
    val shown = if (tab == "Active") active else history
    val unread = threads.sumOf { it.unread }

    ScreenScaffold(
        title = "My repairs",
        subtitle = "${active.size} active  ·  ${history.size} completed",
        actions = {
            LinkButton(
                text = if (unread > 0) "Chats ($unread)" else "Chats",
                onClick = onChats
            )
        }
    ) {
        item {
            ChoiceChipRow(
                options = listOf("Active", "History"),
                selected = tab,
                onSelect = { tab = it }
            )
        }

        if (tab == "Active" && active.isNotEmpty()) {
            item {
                val quoted = active.count { it.status == RequestStatus.QUOTED }
                if (quoted > 0) {
                    NoticeBox(
                        title = "Quotations waiting",
                        text = "You have $quoted request${if (quoted == 1) "" else "s"} with " +
                            "quotations to compare. Open one to see the offers side by side."
                    )
                }
            }
        }

        if (shown.isEmpty()) {
            item {
                EmptyState(
                    title = if (tab == "Active") "No active repairs" else "No past repairs",
                    message = if (tab == "Active") {
                        "Diagnose your phone to get an estimate and collect quotations."
                    } else {
                        "Completed and cancelled repairs will appear here."
                    },
                    action = {
                        if (tab == "Active") {
                            PrimaryButton(text = "Diagnose my phone", onClick = onDiagnose)
                        }
                    }
                )
            }
        }
        items(shown.size) { index ->
            val request = shown[index]
            RequestCard(
                request = request,
                onClick = { onRequest(request.id) },
                quotationCount = quotations.count {
                    it.requestId == request.id && it.status == QuotationStatus.PENDING
                }
            )
        }
    }
}

/**
 * One request: what was reported, the estimate, the quotations to compare
 * (module 6.7) and the live repair status.
 */
@Composable
fun RequestDetailScreen(
    requestId: String,
    onBack: () -> Unit,
    onTechnician: (String) -> Unit,
    onChat: (String) -> Unit,
    onRate: (String) -> Unit
) {
    val requests by AppStore.requests.collectAsState()
    val quotations by AppStore.quotations.collectAsState()
    val technicians by AppStore.technicians.collectAsState()
    val request = requests.firstOrNull { it.id == requestId }

    if (request == null) {
        ScreenScaffold(title = "Repair request", onBack = onBack) {
            item {
                EmptyState(
                    title = "Request not found",
                    message = "This request is no longer available."
                )
            }
        }
        return
    }

    val requestQuotations = quotations.filter { it.requestId == requestId }
    val pending = requestQuotations.filter { it.status == QuotationStatus.PENDING }
    val accepted = requestQuotations.firstOrNull { it.status == QuotationStatus.ACCEPTED }
    val assigned = technicians.firstOrNull { it.id == request.assignedTechnicianId }

    val cheapestId = pending.minByOrNull { it.priceLow }?.id
    val bestRatedId = pending
        .maxByOrNull { quotation ->
            technicians.firstOrNull { it.id == quotation.technicianId }?.rating ?: 0.0
        }?.id

    ScreenScaffold(
        title = MockCatalog.problemName(request.problemId),
        subtitle = "${MockCatalog.brandName(request.brandId)} ${
            MockCatalog.modelName(request.modelId)
        }",
        onBack = onBack,
        bottomBar = {
            if (request.status == RequestStatus.COMPLETED && !request.rated) {
                Surface(color = MaterialTheme.colorScheme.surface) {
                    Column(modifier = Modifier.padding(16.dp)) {
                        PrimaryButton(
                            text = "Rate this repair",
                            onClick = { onRate(request.id) },
                            icon = Icons.Filled.Star,
                            modifier = Modifier.fillMaxWidth()
                        )
                    }
                }
            } else if (assigned != null) {
                Surface(color = MaterialTheme.colorScheme.surface) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(16.dp),
                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        PrimaryButton(
                            text = "Message ${assigned.name.substringBefore(' ')}",
                            onClick = {
                                val thread = AppStore.threadFor(assigned.id, request.id)
                                onChat(thread.id)
                            },
                            icon = Icons.Filled.Email,
                            modifier = Modifier.weight(1f)
                        )
                        SecondaryButton(
                            text = "Shop",
                            onClick = { onTechnician(assigned.id) },
                            modifier = Modifier.weight(0.6f)
                        )
                    }
                }
            }
        }
    ) {
        // ------------------------------------------------------- status
        item {
            FixCard(accent = null) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = "Request ${request.id}",
                            style = MaterialTheme.typography.labelMedium,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                        Spacer(modifier = Modifier.height(2.dp))
                        Text(
                            text = request.createdAt,
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                    StatusPill(status = request.status)
                }
                if (assigned != null) {
                    Spacer(modifier = Modifier.height(12.dp))
                    ThinDivider()
                    Spacer(modifier = Modifier.height(10.dp))
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = "Assigned technician",
                                style = MaterialTheme.typography.labelSmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                            Text(
                                text = assigned.shopName,
                                style = MaterialTheme.typography.titleSmall,
                                color = MaterialTheme.colorScheme.onBackground
                            )
                        }
                        if (request.agreedPrice != null) {
                            Text(
                                text = formatLkr(request.agreedPrice),
                                style = MaterialTheme.typography.titleMedium,
                                color = Copper
                            )
                        }
                    }
                }
            }
        }

        // ---------------------------------------------- what you reported
        item {
            SectionHeader(title = "What you reported")
        }
        item {
            FixCard {
                DetailRow(label = "Phone", value = "${
                    MockCatalog.brandName(request.brandId)
                } ${MockCatalog.modelName(request.modelId)}")
                DetailRow(label = "Problem", value = MockCatalog.problemName(request.problemId))
                DetailRow(label = "Area", value = request.area)
                DetailRow(label = "Preferred time", value = request.preferredTime)
                DetailRow(
                    label = "Budget ceiling",
                    value = request.budgetCeiling?.let { formatLkr(it) } ?: "Not set"
                )
                DetailRow(
                    label = "Attachments",
                    value = if (request.attachmentCount == 0) {
                        "None"
                    } else {
                        "${request.attachmentCount} photo/video"
                    }
                )
                if (request.notes.isNotEmpty()) {
                    Spacer(modifier = Modifier.height(8.dp))
                    ThinDivider()
                    Spacer(modifier = Modifier.height(8.dp))
                    Text(
                        text = request.notes,
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }
        }

        // ----------------------------------------------------- estimate
        item {
            SectionHeader(
                title = "FixMate estimate",
                subtitle = "Before any technician inspection"
            )
        }
        item {
            FixCard {
                DetailRow(
                    label = "Spare part",
                    value = if (request.estimate.needsPart) {
                        formatLkrRange(request.estimate.partLow, request.estimate.partHigh)
                    } else {
                        "Not required"
                    }
                )
                DetailRow(label = "Labour", value = formatLkr(request.estimate.labour))
                DetailRow(
                    label = "Estimated total",
                    value = formatLkrRange(
                        request.estimate.totalLow,
                        request.estimate.totalHigh
                    ),
                    emphasise = true
                )
                DetailRow(label = "Repair time", value = request.estimate.timeLabel)
                Spacer(modifier = Modifier.height(10.dp))
                Text(
                    text = CostEstimate.DISCLAIMER,
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
        }

        // --------------------------------------------------- quotations
        if (accepted != null) {
            item {
                SectionHeader(
                    title = "Accepted quotation",
                    subtitle = MockPeople.technicianName(accepted.technicianId)
                )
            }
            item {
                QuotationCard(
                    quotation = accepted,
                    technician = technicians.firstOrNull { it.id == accepted.technicianId },
                    onChat = {
                        val thread = AppStore.threadFor(accepted.technicianId, request.id)
                        onChat(thread.id)
                    }
                )
            }
        } else if (pending.isNotEmpty()) {
            item {
                SectionHeader(
                    title = "Compare quotations",
                    subtitle = "${pending.size} technicians responded"
                )
            }
            item {
                QuotationSummary(
                    lowest = pending.minOfOrNull { it.priceLow } ?: 0,
                    highest = pending.maxOfOrNull { it.priceHigh } ?: 0,
                    count = pending.size
                )
            }
            items(pending.size) { index ->
                val quotation = pending[index]
                QuotationCard(
                    quotation = quotation,
                    technician = technicians.firstOrNull { it.id == quotation.technicianId },
                    cheapest = quotation.id == cheapestId,
                    bestRated = quotation.id == bestRatedId,
                    onAccept = { AppStore.acceptQuotation(quotation.id) },
                    onChat = {
                        val thread = AppStore.threadFor(quotation.technicianId, request.id)
                        onChat(thread.id)
                    }
                )
            }
            item {
                NoticeBox(
                    text = "Accepting one quotation declines the others and assigns that " +
                        "technician to your repair.",
                    background = MaterialTheme.colorScheme.surfaceVariant,
                    accent = Amber
                )
            }
        } else if (request.status == RequestStatus.OPEN) {
            item {
                SectionHeader(title = "Quotations")
            }
            item {
                EmptyState(
                    title = "Waiting for technicians",
                    message = "Your request has gone out to nearby technicians who handle " +
                        "this repair. Quotations usually arrive within a few hours."
                )
            }
        }

        // -------------------------------------------------------- timeline
        if (request.statusHistory.isNotEmpty()) {
            item {
                SectionHeader(title = "Progress")
            }
            item {
                FixCard {
                    StatusTimeline(events = request.statusHistory)
                }
            }
        }

        // --------------------------------------------------------- actions
        if (activeStatuses.contains(request.status)) {
            item {
                DangerButton(
                    text = "Cancel this request",
                    onClick = { AppStore.cancelRequest(request.id) },
                    modifier = Modifier.fillMaxWidth()
                )
            }
        }
        if (request.status == RequestStatus.COMPLETED && request.rated) {
            item {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Pill(
                        text = "You rated this repair",
                        background = MaterialTheme.colorScheme.secondaryContainer,
                        contentColor = Teal
                    )
                }
            }
        }
    }
}

@Composable
private fun QuotationSummary(lowest: Int, highest: Int, count: Int) {
    FixCard(accent = Copper) {
        Row {
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = "Lowest quotation",
                    style = MaterialTheme.typography.labelSmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
                Text(
                    text = formatLkr(lowest),
                    style = MaterialTheme.typography.titleLarge,
                    color = Teal,
                    fontWeight = FontWeight.Bold
                )
            }
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = "Highest quotation",
                    style = MaterialTheme.typography.labelSmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
                Text(
                    text = formatLkr(highest),
                    style = MaterialTheme.typography.titleLarge,
                    color = MaterialTheme.colorScheme.onBackground,
                    fontWeight = FontWeight.Bold
                )
            }
        }
        Spacer(modifier = Modifier.height(8.dp))
        Text(
            text = "Spread of ${formatLkr(highest - lowest)} across $count quotations. " +
                "The cheapest is not always the best value: check the part quality and " +
                "warranty on each offer.",
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant
        )
    }
}

/** Module 6.6 — rating after a completed repair. */
@Composable
fun RateRepairScreen(
    requestId: String,
    onBack: () -> Unit,
    onSubmitted: () -> Unit
) {
    val requests by AppStore.requests.collectAsState()
    val request = requests.firstOrNull { it.id == requestId }
    val technician = AppStore.technicianById(request?.assignedTechnicianId)

    var stars by remember { mutableStateOf(0) }
    var repairQuality by remember { mutableStateOf(0) }
    var serviceQuality by remember { mutableStateOf(0) }
    var priceSatisfaction by remember { mutableStateOf(0) }
    var timeTaken by remember { mutableStateOf(0) }
    var comment by remember { mutableStateOf("") }

    if (request == null || technician == null) {
        ScreenScaffold(title = "Rate repair", onBack = onBack) {
            item {
                EmptyState(
                    title = "Nothing to rate",
                    message = "This repair has no assigned technician."
                )
            }
        }
        return
    }

    val canSubmit = stars > 0

    ScreenScaffold(
        title = "Rate your repair",
        subtitle = technician.shopName,
        onBack = onBack,
        bottomBar = {
            Surface(color = MaterialTheme.colorScheme.surface) {
                Column(modifier = Modifier.padding(16.dp)) {
                    PrimaryButton(
                        text = "Submit rating",
                        onClick = {
                            AppStore.addReview(
                                Review(
                                    id = AppStore.nextReviewId(),
                                    technicianId = technician.id,
                                    customerName = MockPeople.currentCustomer.name,
                                    requestId = request.id,
                                    stars = stars,
                                    repairQuality = if (repairQuality == 0) stars else repairQuality,
                                    serviceQuality = if (serviceQuality == 0) stars else serviceQuality,
                                    priceSatisfaction = if (priceSatisfaction == 0) {
                                        stars
                                    } else {
                                        priceSatisfaction
                                    },
                                    timeTaken = if (timeTaken == 0) stars else timeTaken,
                                    comment = comment.ifBlank { "No written review." },
                                    date = "Today",
                                    verified = true
                                )
                            )
                            onSubmitted()
                        },
                        enabled = canSubmit,
                        modifier = Modifier.fillMaxWidth()
                    )
                    if (!canSubmit) {
                        Spacer(modifier = Modifier.height(6.dp))
                        Text(
                            text = "Give an overall star rating to continue.",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                }
            }
        }
    ) {
        item {
            FixCard {
                Text(
                    text = MockCatalog.problemName(request.problemId),
                    style = MaterialTheme.typography.titleMedium,
                    color = MaterialTheme.colorScheme.onBackground
                )
                Text(
                    text = "${MockCatalog.brandName(request.brandId)} ${
                        MockCatalog.modelName(request.modelId)
                    }",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
                if (request.agreedPrice != null) {
                    Spacer(modifier = Modifier.height(8.dp))
                    DetailRow(
                        label = "Paid",
                        value = formatLkr(request.agreedPrice),
                        emphasise = true
                    )
                }
            }
        }
        item {
            FixCard(accent = Amber) {
                Text(
                    text = "Overall rating",
                    style = MaterialTheme.typography.titleMedium,
                    color = MaterialTheme.colorScheme.onBackground
                )
                Spacer(modifier = Modifier.height(4.dp))
                Text(
                    text = "How was the repair overall?",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
                Spacer(modifier = Modifier.height(10.dp))
                StarInput(
                    label = "",
                    value = stars,
                    onValueChange = { stars = it },
                    starSize = 38
                )
            }
        }
        item {
            SectionHeader(
                title = "Rate the details",
                subtitle = "Optional — these show on the technician's profile"
            )
        }
        item {
            FixCard {
                StarInput(
                    label = "Repair quality",
                    value = repairQuality,
                    onValueChange = { repairQuality = it }
                )
                StarInput(
                    label = "Service quality",
                    value = serviceQuality,
                    onValueChange = { serviceQuality = it }
                )
                StarInput(
                    label = "Price satisfaction",
                    value = priceSatisfaction,
                    onValueChange = { priceSatisfaction = it }
                )
                StarInput(
                    label = "Time taken",
                    value = timeTaken,
                    onValueChange = { timeTaken = it }
                )
            }
        }
        item {
            LabelledField(
                label = "Written review",
                value = comment,
                onValueChange = { comment = it },
                placeholder = "What should other customers know?",
                singleLine = false,
                minLines = 4
            )
        }
        item {
            NoticeBox(
                text = "Only customers who completed a repair through FixMate can rate a " +
                    "technician, which is what the verified badge on a review means.",
                background = MaterialTheme.colorScheme.surfaceVariant,
                accent = Teal
            )
        }
    }
}

/** Shared helper so the dashboards can describe a request in one line. */
fun requestSummaryLine(request: RepairRequest): String =
    "${MockCatalog.brandName(request.brandId)} ${MockCatalog.modelName(request.modelId)} · " +
        MockCatalog.problemName(request.problemId)
