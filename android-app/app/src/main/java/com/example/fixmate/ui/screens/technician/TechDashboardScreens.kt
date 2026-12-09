package com.example.fixmate.ui.screens.technician

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Email
import androidx.compose.material.icons.filled.Send
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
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
import com.example.fixmate.domain.PartCategory
import com.example.fixmate.domain.PartQuality
import com.example.fixmate.domain.Quotation
import com.example.fixmate.domain.QuotationStatus
import com.example.fixmate.domain.RepairCategory
import com.example.fixmate.domain.RequestStatus
import com.example.fixmate.domain.SparePart
import com.example.fixmate.domain.TechnicianService
import com.example.fixmate.domain.formatLkr
import com.example.fixmate.domain.formatLkrRange
import com.example.fixmate.domain.formatRating
import com.example.fixmate.ui.components.BarMeter
import com.example.fixmate.ui.components.ChoiceChipRow
import com.example.fixmate.ui.components.DangerButton
import com.example.fixmate.ui.components.DetailRow
import com.example.fixmate.ui.components.EmptyState
import com.example.fixmate.ui.components.FixCard
import com.example.fixmate.ui.components.InitialsAvatar
import com.example.fixmate.ui.components.LabelledField
import com.example.fixmate.ui.components.LinkButton
import com.example.fixmate.ui.components.NoticeBox
import com.example.fixmate.ui.components.PickerField
import com.example.fixmate.ui.components.Pill
import com.example.fixmate.ui.components.PrimaryButton
import com.example.fixmate.ui.components.RequestCard
import com.example.fixmate.ui.components.ReviewCard
import com.example.fixmate.ui.components.ScreenScaffold
import com.example.fixmate.ui.components.SecondaryButton
import com.example.fixmate.ui.components.SectionHeader
import com.example.fixmate.ui.components.SelectableRow
import com.example.fixmate.ui.components.StarRow
import com.example.fixmate.ui.components.StatTile
import com.example.fixmate.ui.components.StatusPill
import com.example.fixmate.ui.components.StatusTimeline
import com.example.fixmate.ui.components.ThinDivider
import com.example.fixmate.ui.components.VerifiedBadge
import com.example.fixmate.ui.theme.Amber
import com.example.fixmate.ui.theme.Copper
import com.example.fixmate.ui.theme.Teal

/** The technician whose dashboard this is. */
private fun selfId() = AppStore.signedInTechnicianId

private fun customerName(customerId: String): String =
    MockPeople.users.firstOrNull { it.id == customerId }?.name ?: "Customer"

/** Technician dashboard home (module 6.10). */
@Composable
fun TechHomeScreen(
    onLeads: () -> Unit,
    onJobs: () -> Unit,
    onServices: () -> Unit,
    onParts: () -> Unit,
    onRatings: () -> Unit,
    onEarnings: () -> Unit,
    onProfile: () -> Unit,
    onChats: () -> Unit,
    onLead: (String) -> Unit,
    onJob: (String) -> Unit,
    onSignOut: () -> Unit
) {
    val technicians by AppStore.technicians.collectAsState()
    val requests by AppStore.requests.collectAsState()
    val quotations by AppStore.quotations.collectAsState()
    val reviews by AppStore.reviews.collectAsState()
    val threads by AppStore.threads.collectAsState()

    val me = technicians.firstOrNull { it.id == selfId() }
    if (me == null) {
        ScreenScaffold(title = "Dashboard") {
            item {
                EmptyState(
                    title = "Profile not found",
                    message = "This technician account has no profile."
                )
            }
        }
        return
    }

    val leads = AppStore.openLeadsFor(me.id)
    val jobs = requests.filter { it.assignedTechnicianId == me.id }
    val activeJobs = jobs.filter {
        it.status == RequestStatus.ACCEPTED || it.status == RequestStatus.IN_PROGRESS ||
            it.status == RequestStatus.READY
    }
    val completedJobs = jobs.filter { it.status == RequestStatus.COMPLETED }
    val sent = quotations.filter { it.technicianId == me.id }
    val pendingSent = sent.filter { it.status == QuotationStatus.PENDING }
    val myReviews = reviews.filter { it.technicianId == me.id && !it.hidden }
    val earnings = completedJobs.sumOf { it.agreedPrice ?: 0 }
    val unread = threads.sumOf { it.unread }

    ScreenScaffold(
        title = me.shopName,
        subtitle = "Technician dashboard",
        actions = {
            LinkButton(
                text = if (unread > 0) "Chats ($unread)" else "Chats",
                onClick = onChats
            )
        }
    ) {
        // ------------------------------------------------- availability
        item {
            FixCard(accent = if (me.available) Teal else Amber) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    InitialsAvatar(initials = me.photoInitials, size = 44)
                    Spacer(modifier = Modifier.width(12.dp))
                    Column(modifier = Modifier.weight(1f)) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Text(
                                text = me.name,
                                style = MaterialTheme.typography.titleMedium,
                                color = MaterialTheme.colorScheme.onBackground
                            )
                            if (me.verified) {
                                Spacer(modifier = Modifier.width(8.dp))
                                VerifiedBadge()
                            }
                        }
                        Text(
                            text = if (me.available) {
                                "Accepting new repair requests"
                            } else {
                                "Not accepting requests"
                            },
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                    Switch(
                        checked = me.available,
                        onCheckedChange = { AppStore.setAvailability(me.id, it) }
                    )
                }
            }
        }

        // -------------------------------------------------------- stats
        item {
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                StatTile(
                    label = "New leads",
                    value = "${leads.size}",
                    accent = Copper,
                    hint = if (leads.isEmpty()) null else "Respond today",
                    modifier = Modifier.weight(1f)
                )
                StatTile(
                    label = "Active jobs",
                    value = "${activeJobs.size}",
                    accent = Teal,
                    modifier = Modifier.weight(1f)
                )
            }
        }
        item {
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                StatTile(
                    label = "Rating",
                    value = formatRating(me.rating),
                    accent = Amber,
                    hint = "${myReviews.size} reviews",
                    modifier = Modifier.weight(1f)
                )
                StatTile(
                    label = "Earnings (completed)",
                    value = formatLkr(earnings),
                    accent = Teal,
                    modifier = Modifier.weight(1f)
                )
            }
        }

        // -------------------------------------------------------- leads
        item {
            SectionHeader(
                title = "Repair requests for you",
                subtitle = if (leads.isEmpty()) {
                    "No new leads right now"
                } else {
                    "${leads.size} match your repair categories"
                },
                trailing = { LinkButton(text = "See all", onClick = onLeads) }
            )
        }
        if (leads.isEmpty()) {
            item {
                EmptyState(
                    title = "No new requests",
                    message = "New requests from customers nearby will appear here as soon " +
                        "as they match the repair types on your profile."
                )
            }
        }
        items(minOf(leads.size, 3)) { index ->
            val lead = leads[index]
            RequestCard(
                request = lead,
                onClick = { onLead(lead.id) },
                showCustomer = true,
                customerName = customerName(lead.customerId)
            )
        }

        // --------------------------------------------------- active jobs
        item {
            SectionHeader(
                title = "Active repairs",
                subtitle = "${activeJobs.size} in the workshop",
                trailing = { LinkButton(text = "All jobs", onClick = onJobs) }
            )
        }
        if (activeJobs.isEmpty()) {
            item {
                EmptyState(
                    title = "Nothing in the workshop",
                    message = "Accepted jobs appear here so you can update their status."
                )
            }
        }
        items(minOf(activeJobs.size, 3)) { index ->
            val job = activeJobs[index]
            RequestCard(
                request = job,
                onClick = { onJob(job.id) },
                showCustomer = true,
                customerName = customerName(job.customerId)
            )
        }

        // ------------------------------------------------ sent quotations
        if (pendingSent.isNotEmpty()) {
            item {
                SectionHeader(
                    title = "Quotations awaiting a decision",
                    subtitle = "${pendingSent.size} sent, not yet answered"
                )
            }
            items(pendingSent.size) { index ->
                val quotation = pendingSent[index]
                val request = requests.firstOrNull { it.id == quotation.requestId }
                FixCard {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = request?.let {
                                    MockCatalog.problemName(it.problemId)
                                } ?: "Repair request",
                                style = MaterialTheme.typography.titleSmall,
                                color = MaterialTheme.colorScheme.onBackground
                            )
                            Text(
                                text = request?.let {
                                    "${MockCatalog.brandName(it.brandId)} ${
                                        MockCatalog.modelName(it.modelId)
                                    }"
                                } ?: "",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                            Text(
                                text = "Sent ${quotation.sentAt}",
                                style = MaterialTheme.typography.labelSmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                        Text(
                            text = formatLkrRange(quotation.priceLow, quotation.priceHigh),
                            style = MaterialTheme.typography.titleSmall,
                            color = Copper
                        )
                    }
                }
            }
        }

        // --------------------------------------------------------- menu
        item {
            SectionHeader(title = "Manage")
        }
        item {
            SelectableRow(
                title = "Services and prices",
                subtitle = "${me.services.size} listed",
                onClick = onServices
            )
        }
        item {
            SelectableRow(
                title = "Spare parts inventory",
                subtitle = "Stock you hold in the shop",
                onClick = onParts
            )
        }
        item {
            SelectableRow(
                title = "Customer ratings",
                subtitle = "${myReviews.size} reviews, ${formatRating(me.rating)} average",
                onClick = onRatings
            )
        }
        item {
            SelectableRow(
                title = "Completed repairs and earnings",
                subtitle = "${completedJobs.size} completed, ${formatLkr(earnings)}",
                onClick = onEarnings
            )
        }
        item {
            SelectableRow(
                title = "My professional profile",
                subtitle = "Shop details, hours, categories",
                onClick = onProfile
            )
        }
        item {
            DangerButton(
                text = "Sign out",
                onClick = onSignOut,
                modifier = Modifier.fillMaxWidth()
            )
        }
    }
}

/** All incoming leads. */
@Composable
fun TechLeadsScreen(
    onBack: () -> Unit,
    onQuote: (String) -> Unit
) {
    val requests by AppStore.requests.collectAsState()
    val technicians by AppStore.technicians.collectAsState()
    val me = technicians.firstOrNull { it.id == selfId() }
    val leads = AppStore.openLeadsFor(selfId())
    var filter by remember { mutableStateOf("All") }

    val categories = listOf("All") + (me?.categories?.map { it.label } ?: emptyList())
    val shown = if (filter == "All") {
        leads
    } else {
        leads.filter { MockCatalog.problem(it.problemId)?.category?.label == filter }
    }

    ScreenScaffold(
        title = "Repair requests",
        subtitle = "${leads.size} open leads",
        onBack = onBack
    ) {
        item {
            ChoiceChipRow(
                options = categories,
                selected = filter,
                onSelect = { filter = it }
            )
        }
        item {
            NoticeBox(
                text = "You only see requests that match the repair categories on your " +
                    "profile and that you have not quoted on yet.",
                background = MaterialTheme.colorScheme.surfaceVariant,
                accent = Teal
            )
        }
        if (shown.isEmpty()) {
            item {
                EmptyState(
                    title = "No open requests",
                    message = "Nothing matches this filter at the moment."
                )
            }
        }
        items(shown.size) { index ->
            val lead = shown[index]
            Column {
                RequestCard(
                    request = lead,
                    onClick = { onQuote(lead.id) },
                    showCustomer = true,
                    customerName = customerName(lead.customerId)
                )
                Spacer(modifier = Modifier.height(6.dp))
                PrimaryButton(
                    text = "Send a quotation",
                    onClick = { onQuote(lead.id) },
                    icon = Icons.Filled.Send,
                    modifier = Modifier.fillMaxWidth()
                )
            }
        }
        // Requests the technician has already answered, for context.
        item {
            SectionHeader(title = "Already quoted")
        }
        item {
            val sent = AppStore.quotationsSentBy(selfId())
            if (sent.isEmpty()) {
                EmptyState(
                    title = "No quotations sent yet",
                    message = "Your sent quotations will be listed here."
                )
            } else {
                FixCard {
                    sent.forEach { quotation ->
                        val request = requests.firstOrNull { it.id == quotation.requestId }
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(vertical = 6.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text(
                                    text = request?.let {
                                        MockCatalog.problemName(it.problemId)
                                    } ?: quotation.requestId,
                                    style = MaterialTheme.typography.bodyMedium,
                                    color = MaterialTheme.colorScheme.onBackground
                                )
                                Text(
                                    text = formatLkrRange(
                                        quotation.priceLow,
                                        quotation.priceHigh
                                    ),
                                    style = MaterialTheme.typography.labelSmall,
                                    color = Copper
                                )
                            }
                            Pill(
                                text = when (quotation.status) {
                                    QuotationStatus.PENDING -> "Awaiting reply"
                                    QuotationStatus.ACCEPTED -> "Accepted"
                                    QuotationStatus.DECLINED -> "Declined"
                                },
                                background = when (quotation.status) {
                                    QuotationStatus.ACCEPTED ->
                                        MaterialTheme.colorScheme.secondaryContainer
                                    QuotationStatus.DECLINED ->
                                        MaterialTheme.colorScheme.errorContainer
                                    else -> MaterialTheme.colorScheme.surfaceVariant
                                },
                                contentColor = when (quotation.status) {
                                    QuotationStatus.ACCEPTED -> Teal
                                    QuotationStatus.DECLINED ->
                                        MaterialTheme.colorScheme.error
                                    else -> MaterialTheme.colorScheme.onSurfaceVariant
                                }
                            )
                        }
                    }
                }
            }
        }
    }
}

/** Compose and send a quotation against one request (module 6.7, technician side). */
@Composable
fun TechQuoteScreen(
    requestId: String,
    onBack: () -> Unit,
    onSent: () -> Unit
) {
    val requests by AppStore.requests.collectAsState()
    val request = requests.firstOrNull { it.id == requestId }

    var priceLow by remember { mutableStateOf("") }
    var priceHigh by remember { mutableStateOf("") }
    var repairTime by remember { mutableStateOf("2 hours") }
    var partsNote by remember { mutableStateOf("") }
    var partAvailable by remember { mutableStateOf(true) }
    var warranty by remember { mutableStateOf("3 months") }
    var message by remember { mutableStateOf("") }

    if (request == null) {
        ScreenScaffold(title = "Quotation", onBack = onBack) {
            item {
                EmptyState(
                    title = "Request not found",
                    message = "This request is no longer open."
                )
            }
        }
        return
    }

    val timeOptions = listOf(
        "30 minutes", "1 hour", "2 hours", "Same day", "1 day",
        "2-3 days", "3-5 days", "Up to a week"
    )
    val warrantyOptions = listOf(
        "No warranty", "1 month", "3 months", "6 months", "1 year"
    )
    val low = priceLow.toIntOrNull()
    val high = priceHigh.toIntOrNull() ?: low
    val valid = low != null && low > 0 && (high == null || high >= low) &&
        partsNote.isNotBlank()

    ScreenScaffold(
        title = "Send a quotation",
        subtitle = MockCatalog.problemName(request.problemId),
        onBack = onBack,
        bottomBar = {
            Surface(color = MaterialTheme.colorScheme.surface) {
                Column(modifier = Modifier.padding(16.dp)) {
                    PrimaryButton(
                        text = "Send quotation",
                        onClick = {
                            val finalLow = low ?: 0
                            AppStore.addQuotation(
                                Quotation(
                                    id = "q-${System.currentTimeMillis()}",
                                    requestId = request.id,
                                    technicianId = selfId(),
                                    priceLow = finalLow,
                                    priceHigh = high ?: finalLow,
                                    repairTimeLabel = repairTime,
                                    partsNote = partsNote,
                                    partAvailable = partAvailable,
                                    warrantyLabel = warranty,
                                    message = message,
                                    sentAt = "just now"
                                )
                            )
                            onSent()
                        },
                        enabled = valid,
                        icon = Icons.Filled.Send,
                        modifier = Modifier.fillMaxWidth()
                    )
                    if (!valid) {
                        Spacer(modifier = Modifier.height(6.dp))
                        Text(
                            text = "Enter a price and describe the parts to continue.",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                }
            }
        }
    ) {
        // ----------------------------------------------- the request
        item {
            FixCard(accent = Copper) {
                Row(verticalAlignment = Alignment.Top) {
                    Column(modifier = Modifier.weight(1f)) {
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
                    }
                    StatusPill(status = request.status)
                }
                Spacer(modifier = Modifier.height(12.dp))
                ThinDivider()
                Spacer(modifier = Modifier.height(6.dp))
                DetailRow(label = "Customer", value = customerName(request.customerId))
                DetailRow(label = "Area", value = request.area)
                DetailRow(label = "Preferred time", value = request.preferredTime)
                DetailRow(
                    label = "Customer budget",
                    value = request.budgetCeiling?.let { formatLkr(it) } ?: "Not set"
                )
                DetailRow(
                    label = "FixMate estimate",
                    value = formatLkrRange(
                        request.estimate.totalLow,
                        request.estimate.totalHigh
                    )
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
                    Text(
                        text = "\"${request.notes}\"",
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }
        }
        if (request.budgetCeiling != null &&
            (priceLow.toIntOrNull() ?: 0) > request.budgetCeiling
        ) {
            item {
                NoticeBox(
                    title = "Above the customer's budget",
                    text = "Your price is higher than the ${
                        formatLkr(request.budgetCeiling)
                    } ceiling they set. Explain why in the message if the work needs it.",
                    background = MaterialTheme.colorScheme.errorContainer,
                    accent = MaterialTheme.colorScheme.error
                )
            }
        }

        // -------------------------------------------------- the quote
        item {
            SectionHeader(
                title = "Your quotation",
                subtitle = "A band is fine when the fault needs inspection"
            )
        }
        item {
            FixCard {
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    LabelledField(
                        label = "Price from (LKR)",
                        value = priceLow,
                        onValueChange = { priceLow = it.filter { char -> char.isDigit() } },
                        placeholder = "12000",
                        numeric = true,
                        modifier = Modifier.weight(1f)
                    )
                    LabelledField(
                        label = "Up to (optional)",
                        value = priceHigh,
                        onValueChange = { priceHigh = it.filter { char -> char.isDigit() } },
                        placeholder = "18000",
                        numeric = true,
                        modifier = Modifier.weight(1f)
                    )
                }
                Spacer(modifier = Modifier.height(12.dp))
                PickerField(
                    label = "Repair time",
                    value = repairTime,
                    options = timeOptions,
                    onSelect = { repairTime = it }
                )
                Spacer(modifier = Modifier.height(12.dp))
                LabelledField(
                    label = "Parts you will use",
                    value = partsNote,
                    onValueChange = { partsNote = it },
                    placeholder = "e.g. AMOLED with frame, OEM grade A",
                    singleLine = false,
                    minLines = 2
                )
                Spacer(modifier = Modifier.height(10.dp))
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = "Part in stock",
                            style = MaterialTheme.typography.bodyMedium,
                            color = MaterialTheme.colorScheme.onBackground
                        )
                        Text(
                            text = if (partAvailable) {
                                "You have the part now"
                            } else {
                                "Needs ordering first"
                            },
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                    Switch(
                        checked = partAvailable,
                        onCheckedChange = { partAvailable = it }
                    )
                }
                Spacer(modifier = Modifier.height(10.dp))
                PickerField(
                    label = "Warranty",
                    value = warranty,
                    options = warrantyOptions,
                    onSelect = { warranty = it }
                )
                Spacer(modifier = Modifier.height(12.dp))
                LabelledField(
                    label = "Message to the customer",
                    value = message,
                    onValueChange = { message = it },
                    placeholder = "Anything they should know before deciding",
                    singleLine = false,
                    minLines = 3
                )
            }
        }
        item {
            NoticeBox(
                text = "Customers compare quotations side by side, so a clear parts " +
                    "description and warranty often matter more than the lowest price.",
                background = MaterialTheme.colorScheme.surfaceVariant,
                accent = Amber
            )
        }
    }
}

/** All jobs assigned to this technician. */
@Composable
fun TechJobsScreen(
    onBack: () -> Unit,
    onJob: (String) -> Unit
) {
    val requests by AppStore.requests.collectAsState()
    var tab by remember { mutableStateOf("Active") }

    val jobs = requests.filter { it.assignedTechnicianId == selfId() }
    val active = jobs.filter {
        it.status == RequestStatus.ACCEPTED || it.status == RequestStatus.IN_PROGRESS ||
            it.status == RequestStatus.READY
    }
    val done = jobs.filter {
        it.status == RequestStatus.COMPLETED || it.status == RequestStatus.CANCELLED
    }
    val shown = if (tab == "Active") active else done

    ScreenScaffold(
        title = "My repairs",
        subtitle = "${active.size} active  ·  ${done.size} finished",
        onBack = onBack
    ) {
        item {
            ChoiceChipRow(
                options = listOf("Active", "Finished"),
                selected = tab,
                onSelect = { tab = it }
            )
        }
        if (shown.isEmpty()) {
            item {
                EmptyState(
                    title = if (tab == "Active") "No active repairs" else "Nothing finished yet",
                    message = "Jobs appear here once a customer accepts your quotation."
                )
            }
        }
        items(shown.size) { index ->
            val job = shown[index]
            RequestCard(
                request = job,
                onClick = { onJob(job.id) },
                showCustomer = true,
                customerName = customerName(job.customerId)
            )
        }
    }
}

/** One job, with the status controls from module 6.10. */
@Composable
fun TechJobDetailScreen(
    requestId: String,
    onBack: () -> Unit,
    onChat: (String) -> Unit
) {
    val requests by AppStore.requests.collectAsState()
    val request = requests.firstOrNull { it.id == requestId }
    var note by remember { mutableStateOf("") }

    if (request == null) {
        ScreenScaffold(title = "Repair", onBack = onBack) {
            item {
                EmptyState(
                    title = "Job not found",
                    message = "This repair is no longer assigned to you."
                )
            }
        }
        return
    }

    val nextStatuses = when (request.status) {
        RequestStatus.ACCEPTED -> listOf(RequestStatus.IN_PROGRESS, RequestStatus.CANCELLED)
        RequestStatus.IN_PROGRESS -> listOf(RequestStatus.READY, RequestStatus.CANCELLED)
        RequestStatus.READY -> listOf(RequestStatus.COMPLETED)
        else -> emptyList()
    }

    ScreenScaffold(
        title = MockCatalog.problemName(request.problemId),
        subtitle = "${MockCatalog.brandName(request.brandId)} ${
            MockCatalog.modelName(request.modelId)
        }",
        onBack = onBack,
        bottomBar = {
            Surface(color = MaterialTheme.colorScheme.surface) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(16.dp)
                ) {
                    SecondaryButton(
                        text = "Message customer",
                        onClick = {
                            val thread = AppStore.threadFor(selfId(), request.id)
                            onChat(thread.id)
                        },
                        icon = Icons.Filled.Email,
                        modifier = Modifier.fillMaxWidth()
                    )
                }
            }
        }
    ) {
        item {
            FixCard {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = customerName(request.customerId),
                            style = MaterialTheme.typography.titleMedium,
                            color = MaterialTheme.colorScheme.onBackground
                        )
                        Text(
                            text = request.area,
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                    StatusPill(status = request.status)
                }
                Spacer(modifier = Modifier.height(10.dp))
                ThinDivider()
                Spacer(modifier = Modifier.height(6.dp))
                DetailRow(
                    label = "Agreed price",
                    value = request.agreedPrice?.let { formatLkr(it) } ?: "Not set",
                    emphasise = true
                )
                DetailRow(label = "Requested", value = request.createdAt)
                DetailRow(label = "Preferred time", value = request.preferredTime)
                if (request.notes.isNotEmpty()) {
                    Spacer(modifier = Modifier.height(8.dp))
                    Text(
                        text = "\"${request.notes}\"",
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }
        }

        // ------------------------------------------------ status update
        if (nextStatuses.isNotEmpty()) {
            item {
                SectionHeader(
                    title = "Update repair status",
                    subtitle = "The customer sees this immediately"
                )
            }
            item {
                LabelledField(
                    label = "Note for the customer (optional)",
                    value = note,
                    onValueChange = { note = it },
                    placeholder = "e.g. Display fitted, testing touch response"
                )
            }
            items(nextStatuses.size) { index ->
                val status = nextStatuses[index]
                if (status == RequestStatus.CANCELLED) {
                    DangerButton(
                        text = "Cancel this repair",
                        onClick = {
                            AppStore.updateRequestStatus(
                                request.id,
                                status,
                                note.ifBlank { "Cancelled by technician" }
                            )
                            note = ""
                        },
                        modifier = Modifier.fillMaxWidth()
                    )
                } else {
                    PrimaryButton(
                        text = "Mark as ${status.label.lowercase()}",
                        onClick = {
                            AppStore.updateRequestStatus(
                                request.id,
                                status,
                                note.ifBlank { "Updated by technician" }
                            )
                            note = ""
                        },
                        modifier = Modifier.fillMaxWidth()
                    )
                }
            }
        } else {
            item {
                NoticeBox(
                    text = "This repair is finished, so its status can no longer change.",
                    background = MaterialTheme.colorScheme.surfaceVariant,
                    accent = Teal
                )
            }
        }

        item {
            SectionHeader(title = "History")
        }
        item {
            FixCard {
                StatusTimeline(events = request.statusHistory)
            }
        }
    }
}

/** Services and prices (module 6.10). */
@Composable
fun TechServicesScreen(onBack: () -> Unit) {
    val technicians by AppStore.technicians.collectAsState()
    val me = technicians.firstOrNull { it.id == selfId() }

    var title by remember { mutableStateOf("") }
    var priceLow by remember { mutableStateOf("") }
    var priceHigh by remember { mutableStateOf("") }
    var duration by remember { mutableStateOf("2 hours") }
    var category by remember { mutableStateOf(RepairCategory.DISPLAY) }
    var showForm by remember { mutableStateOf(false) }

    if (me == null) {
        ScreenScaffold(title = "Services", onBack = onBack) {
            item {
                EmptyState(title = "Profile not found", message = "No technician profile.")
            }
        }
        return
    }

    ScreenScaffold(
        title = "Services and prices",
        subtitle = "${me.services.size} services listed",
        onBack = onBack,
        actions = {
            LinkButton(
                text = if (showForm) "Close" else "Add",
                onClick = { showForm = !showForm }
            )
        }
    ) {
        if (showForm) {
            item {
                FixCard(accent = Copper) {
                    Text(
                        text = "Add a service",
                        style = MaterialTheme.typography.titleMedium,
                        color = MaterialTheme.colorScheme.onBackground
                    )
                    Spacer(modifier = Modifier.height(12.dp))
                    LabelledField(
                        label = "Service name",
                        value = title,
                        onValueChange = { title = it },
                        placeholder = "e.g. Display replacement"
                    )
                    Spacer(modifier = Modifier.height(12.dp))
                    PickerField(
                        label = "Repair category",
                        value = category.label,
                        options = RepairCategory.entries.map { it.label },
                        onSelect = { label ->
                            category = RepairCategory.entries
                                .firstOrNull { it.label == label } ?: category
                        }
                    )
                    Spacer(modifier = Modifier.height(12.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        LabelledField(
                            label = "From (LKR)",
                            value = priceLow,
                            onValueChange = { priceLow = it.filter { c -> c.isDigit() } },
                            numeric = true,
                            modifier = Modifier.weight(1f)
                        )
                        LabelledField(
                            label = "To (LKR)",
                            value = priceHigh,
                            onValueChange = { priceHigh = it.filter { c -> c.isDigit() } },
                            numeric = true,
                            modifier = Modifier.weight(1f)
                        )
                    }
                    Spacer(modifier = Modifier.height(12.dp))
                    PickerField(
                        label = "Typical duration",
                        value = duration,
                        options = listOf(
                            "30 minutes", "1 hour", "2 hours", "2-4 hours",
                            "Same day", "1 day", "2-3 days", "3-5 days"
                        ),
                        onSelect = { duration = it }
                    )
                    Spacer(modifier = Modifier.height(14.dp))
                    PrimaryButton(
                        text = "Save service",
                        onClick = {
                            val low = priceLow.toIntOrNull() ?: 0
                            val high = priceHigh.toIntOrNull() ?: low
                            AppStore.upsertService(
                                me.id,
                                TechnicianService(
                                    id = "s-${System.currentTimeMillis()}",
                                    category = category,
                                    title = title,
                                    priceLow = low,
                                    priceHigh = high,
                                    durationLabel = duration
                                )
                            )
                            title = ""
                            priceLow = ""
                            priceHigh = ""
                            showForm = false
                        },
                        enabled = title.isNotBlank() && priceLow.toIntOrNull() != null,
                        icon = Icons.Filled.Add,
                        modifier = Modifier.fillMaxWidth()
                    )
                }
            }
        }

        if (me.services.isEmpty()) {
            item {
                EmptyState(
                    title = "No services listed",
                    message = "Customers filter technicians by repair type, so add the " +
                        "services you offer with their price range."
                )
            }
        }
        items(me.services.size) { index ->
            val service = me.services[index]
            FixCard {
                Row(verticalAlignment = Alignment.Top) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = service.title,
                            style = MaterialTheme.typography.titleSmall,
                            color = MaterialTheme.colorScheme.onBackground
                        )
                        Spacer(modifier = Modifier.height(4.dp))
                        Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                            Pill(text = service.category.label)
                            Pill(
                                text = service.durationLabel,
                                background = MaterialTheme.colorScheme.surfaceVariant,
                                contentColor = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                    }
                    Column(horizontalAlignment = Alignment.End) {
                        Text(
                            text = formatLkrRange(service.priceLow, service.priceHigh),
                            style = MaterialTheme.typography.labelLarge,
                            color = Copper
                        )
                        LinkButton(
                            text = "Remove",
                            onClick = { AppStore.removeService(me.id, service.id) },
                            color = MaterialTheme.colorScheme.error
                        )
                    }
                }
            }
        }
    }
}

/** Shop stock (module 6.10, "manage spare parts"). */
@Composable
fun TechPartsScreen(onBack: () -> Unit) {
    val parts by AppStore.parts.collectAsState()
    var name by remember { mutableStateOf("") }
    var price by remember { mutableStateOf("") }
    var stock by remember { mutableStateOf("") }
    var category by remember { mutableStateOf(PartCategory.DISPLAY) }
    var quality by remember { mutableStateOf(PartQuality.OEM_PLUS) }
    var showForm by remember { mutableStateOf(false) }

    // In the demo the technician manages the parts held by the supplier nearest
    // the shop; a live build would scope this to the technician's own stock.
    val myStock = parts.filter { it.supplierId == "sp-002" }

    ScreenScaffold(
        title = "Spare parts",
        subtitle = "${myStock.size} items in your stock list",
        onBack = onBack,
        actions = {
            LinkButton(
                text = if (showForm) "Close" else "Add",
                onClick = { showForm = !showForm }
            )
        }
    ) {
        if (showForm) {
            item {
                FixCard(accent = Copper) {
                    Text(
                        text = "Add a part",
                        style = MaterialTheme.typography.titleMedium,
                        color = MaterialTheme.colorScheme.onBackground
                    )
                    Spacer(modifier = Modifier.height(12.dp))
                    LabelledField(
                        label = "Part name",
                        value = name,
                        onValueChange = { name = it },
                        placeholder = "e.g. Galaxy A34 AMOLED display"
                    )
                    Spacer(modifier = Modifier.height(12.dp))
                    PickerField(
                        label = "Category",
                        value = category.label,
                        options = PartCategory.entries.map { it.label },
                        onSelect = { label ->
                            category = PartCategory.entries
                                .firstOrNull { it.label == label } ?: category
                        }
                    )
                    Spacer(modifier = Modifier.height(12.dp))
                    PickerField(
                        label = "Quality",
                        value = quality.label,
                        options = PartQuality.entries.map { it.label },
                        onSelect = { label ->
                            quality = PartQuality.entries
                                .firstOrNull { it.label == label } ?: quality
                        }
                    )
                    Spacer(modifier = Modifier.height(12.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        LabelledField(
                            label = "Price (LKR)",
                            value = price,
                            onValueChange = { price = it.filter { c -> c.isDigit() } },
                            numeric = true,
                            modifier = Modifier.weight(1f)
                        )
                        LabelledField(
                            label = "Stock count",
                            value = stock,
                            onValueChange = { stock = it.filter { c -> c.isDigit() } },
                            numeric = true,
                            modifier = Modifier.weight(1f)
                        )
                    }
                    Spacer(modifier = Modifier.height(14.dp))
                    PrimaryButton(
                        text = "Save part",
                        onClick = {
                            val count = stock.toIntOrNull() ?: 0
                            AppStore.upsertPart(
                                SparePart(
                                    id = "p-${System.currentTimeMillis()}",
                                    name = name,
                                    category = category,
                                    quality = quality,
                                    compatibleModelIds = emptyList(),
                                    compatibilityNote = "Added from the technician dashboard",
                                    price = price.toIntOrNull() ?: 0,
                                    inStock = count > 0,
                                    stockCount = count,
                                    supplierId = "sp-002",
                                    warrantyMonths = 3
                                )
                            )
                            name = ""
                            price = ""
                            stock = ""
                            showForm = false
                        },
                        enabled = name.isNotBlank() && price.toIntOrNull() != null,
                        icon = Icons.Filled.Add,
                        modifier = Modifier.fillMaxWidth()
                    )
                }
            }
        }
        item {
            NoticeBox(
                text = "Parts you list here appear in the customer-facing spare-parts " +
                    "finder with your price and stock level.",
                background = MaterialTheme.colorScheme.surfaceVariant,
                accent = Teal
            )
        }
        items(myStock.size) { index ->
            val part = myStock[index]
            FixCard {
                Row(verticalAlignment = Alignment.Top) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = part.name,
                            style = MaterialTheme.typography.titleSmall,
                            color = MaterialTheme.colorScheme.onBackground
                        )
                        Spacer(modifier = Modifier.height(4.dp))
                        Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                            Pill(text = part.category.label)
                            Pill(
                                text = part.quality.label,
                                background = MaterialTheme.colorScheme.surfaceVariant,
                                contentColor = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                    }
                    Text(
                        text = formatLkr(part.price),
                        style = MaterialTheme.typography.labelLarge,
                        color = Copper
                    )
                }
                Spacer(modifier = Modifier.height(10.dp))
                ThinDivider()
                Spacer(modifier = Modifier.height(8.dp))
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(
                        text = "Stock: ${part.stockCount}",
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onBackground,
                        modifier = Modifier.weight(1f)
                    )
                    SecondaryButton(
                        text = "-1",
                        onClick = {
                            AppStore.setPartStock(
                                part.id,
                                (part.stockCount - 1).coerceAtLeast(0)
                            )
                        }
                    )
                    Spacer(modifier = Modifier.width(8.dp))
                    SecondaryButton(
                        text = "+1",
                        onClick = { AppStore.setPartStock(part.id, part.stockCount + 1) }
                    )
                }
            }
        }
    }
}

/** Customer ratings received (module 6.10). */
@Composable
fun TechRatingsScreen(onBack: () -> Unit) {
    val reviews by AppStore.reviews.collectAsState()
    val technicians by AppStore.technicians.collectAsState()
    val me = technicians.firstOrNull { it.id == selfId() }
    val mine = reviews.filter { it.technicianId == selfId() && !it.hidden }

    ScreenScaffold(
        title = "Customer ratings",
        subtitle = me?.let { "${formatRating(it.rating)} average from ${mine.size} reviews" },
        onBack = onBack
    ) {
        item {
            FixCard(accent = Amber) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Column {
                        Text(
                            text = formatRating(me?.rating ?: 0.0),
                            style = MaterialTheme.typography.displaySmall,
                            color = MaterialTheme.colorScheme.onBackground,
                            fontWeight = FontWeight.Bold
                        )
                        StarRow(stars = (me?.rating ?: 0.0).toInt())
                    }
                    Spacer(modifier = Modifier.width(20.dp))
                    Column(modifier = Modifier.weight(1f)) {
                        for (star in 5 downTo 1) {
                            val count = mine.count { it.stars == star }
                            BarMeter(
                                label = "$star star",
                                value = count,
                                max = mine.size.coerceAtLeast(1),
                                valueLabel = "$count",
                                accent = Amber
                            )
                        }
                    }
                }
            }
        }
        item {
            SectionHeader(
                title = "What customers scored",
                subtitle = "Averages across all reviews"
            )
        }
        item {
            FixCard {
                ScoreBar("Repair quality", mine.map { it.repairQuality })
                ScoreBar("Service quality", mine.map { it.serviceQuality })
                ScoreBar("Price satisfaction", mine.map { it.priceSatisfaction })
                ScoreBar("Time taken", mine.map { it.timeTaken })
            }
        }
        item {
            SectionHeader(title = "Reviews")
        }
        if (mine.isEmpty()) {
            item {
                EmptyState(
                    title = "No reviews yet",
                    message = "Ratings appear here once customers rate a completed repair."
                )
            }
        }
        items(mine.size) { index ->
            ReviewCard(review = mine[index], showBreakdown = true)
        }
    }
}

@Composable
private fun ScoreBar(label: String, scores: List<Int>) {
    val average = if (scores.isEmpty()) 0.0 else scores.sum().toDouble() / scores.size
    BarMeter(
        label = label,
        value = (average * 10).toInt(),
        max = 50,
        valueLabel = formatRating(average),
        accent = Teal
    )
}

/** Completed repairs and earnings (module 6.10). */
@Composable
fun TechEarningsScreen(onBack: () -> Unit) {
    val requests by AppStore.requests.collectAsState()
    val jobs = requests.filter { it.assignedTechnicianId == selfId() }
    val completed = jobs.filter { it.status == RequestStatus.COMPLETED }
    val total = completed.sumOf { it.agreedPrice ?: 0 }
    val average = if (completed.isEmpty()) 0 else total / completed.size

    // FixMate takes a commission per completed repair (business model, section 8).
    val commissionRate = 0.08
    val commission = (total * commissionRate).toInt()

    val byCategory = completed.groupBy {
        MockCatalog.problem(it.problemId)?.category
    }

    ScreenScaffold(
        title = "Earnings",
        subtitle = "${completed.size} completed repairs",
        onBack = onBack
    ) {
        item {
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                StatTile(
                    label = "Total billed",
                    value = formatLkr(total),
                    accent = Teal,
                    modifier = Modifier.weight(1f)
                )
                StatTile(
                    label = "Average job",
                    value = formatLkr(average),
                    accent = Copper,
                    modifier = Modifier.weight(1f)
                )
            }
        }
        item {
            FixCard {
                DetailRow(label = "Completed repairs", value = "${completed.size}")
                DetailRow(label = "Total billed", value = formatLkr(total))
                DetailRow(
                    label = "FixMate commission (8%)",
                    value = "- ${formatLkr(commission)}"
                )
                ThinDivider()
                DetailRow(
                    label = "Net to you",
                    value = formatLkr(total - commission),
                    emphasise = true
                )
            }
        }
        item {
            NoticeBox(
                text = "FixMate charges a commission per completed repair rather than a " +
                    "fee per lead, so sending a quotation always costs you nothing.",
                background = MaterialTheme.colorScheme.surfaceVariant,
                accent = Amber
            )
        }
        if (byCategory.isNotEmpty()) {
            item {
                SectionHeader(title = "Where the work came from")
            }
            item {
                FixCard {
                    byCategory.forEach { entry ->
                        val label = entry.key?.label ?: "Other"
                        val sum = entry.value.sumOf { it.agreedPrice ?: 0 }
                        BarMeter(
                            label = label,
                            value = sum,
                            max = total.coerceAtLeast(1),
                            valueLabel = formatLkr(sum),
                            accent = Teal
                        )
                    }
                }
            }
        }
        item {
            SectionHeader(title = "Completed repairs")
        }
        if (completed.isEmpty()) {
            item {
                EmptyState(
                    title = "Nothing completed yet",
                    message = "Finished repairs and their value appear here."
                )
            }
        }
        items(completed.size) { index ->
            val job = completed[index]
            RequestCard(
                request = job,
                showCustomer = true,
                customerName = customerName(job.customerId)
            )
        }
    }
}

/** The technician's own professional profile (module 6.10). */
@Composable
fun TechProfileScreen(
    onBack: () -> Unit,
    onSignOut: () -> Unit
) {
    val technicians by AppStore.technicians.collectAsState()
    val me = technicians.firstOrNull { it.id == selfId() }

    if (me == null) {
        ScreenScaffold(title = "My profile", onBack = onBack) {
            item {
                EmptyState(title = "Profile not found", message = "No technician profile.")
            }
        }
        return
    }

    var hours by remember { mutableStateOf(me.workingHours) }

    ScreenScaffold(
        title = "My profile",
        subtitle = me.shopName,
        onBack = onBack
    ) {
        item {
            FixCard {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    InitialsAvatar(initials = me.photoInitials, size = 54)
                    Spacer(modifier = Modifier.width(14.dp))
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = me.shopName,
                            style = MaterialTheme.typography.titleLarge,
                            color = MaterialTheme.colorScheme.onBackground
                        )
                        Text(
                            text = "${me.name}  ·  ${me.yearsExperience} years",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                        Spacer(modifier = Modifier.height(6.dp))
                        if (me.verified) {
                            VerifiedBadge()
                        } else {
                            Pill(
                                text = "Verification pending",
                                background = MaterialTheme.colorScheme.tertiaryContainer,
                                contentColor = Amber
                            )
                        }
                    }
                }
            }
        }
        item {
            FixCard {
                DetailRow(label = "Area", value = me.area)
                DetailRow(label = "City", value = me.city)
                DetailRow(label = "Phone", value = me.phone)
                DetailRow(label = "WhatsApp", value = me.whatsapp)
                DetailRow(label = "Completed repairs", value = "${me.completedRepairs}")
                DetailRow(label = "Rating", value = formatRating(me.rating))
                DetailRow(
                    label = "Service charge range",
                    value = formatLkrRange(me.serviceChargeLow, me.serviceChargeHigh)
                )
            }
        }
        item {
            SectionHeader(
                title = "Availability",
                subtitle = "Customers can filter by this"
            )
        }
        item {
            FixCard {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = "Accepting requests",
                            style = MaterialTheme.typography.bodyLarge,
                            color = MaterialTheme.colorScheme.onBackground
                        )
                        Text(
                            text = if (me.available) {
                                "You appear as available now"
                            } else {
                                "You are hidden from the available-only filter"
                            },
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                    Switch(
                        checked = me.available,
                        onCheckedChange = { AppStore.setAvailability(me.id, it) }
                    )
                }
                Spacer(modifier = Modifier.height(12.dp))
                LabelledField(
                    label = "Working hours",
                    value = hours,
                    onValueChange = { hours = it }
                )
                Spacer(modifier = Modifier.height(10.dp))
                PrimaryButton(
                    text = "Save working hours",
                    onClick = { AppStore.setWorkingHours(me.id, hours) },
                    enabled = hours.isNotBlank(),
                    modifier = Modifier.fillMaxWidth()
                )
            }
        }
        item {
            SectionHeader(title = "Repair categories")
        }
        item {
            FixCard {
                Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    me.categories.chunked(2).forEach { row ->
                        Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                            row.forEach { category -> Pill(text = category.label) }
                        }
                    }
                }
                Spacer(modifier = Modifier.height(10.dp))
                Text(
                    text = "Categories decide which repair requests reach you. Add a " +
                        "service under Services and prices to cover a new category.",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
        }
        item {
            FixCard {
                Text(
                    text = "About your shop",
                    style = MaterialTheme.typography.labelLarge,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
                Spacer(modifier = Modifier.height(6.dp))
                Text(
                    text = me.about,
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onBackground
                )
            }
        }
        item {
            DangerButton(
                text = "Sign out",
                onClick = onSignOut,
                modifier = Modifier.fillMaxWidth()
            )
        }
    }
}
