package com.example.fixmate.ui.screens.admin

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.material3.MaterialTheme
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
import com.example.fixmate.domain.QuotationStatus
import com.example.fixmate.domain.RequestStatus
import com.example.fixmate.domain.UserRole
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
import com.example.fixmate.ui.components.Pill
import com.example.fixmate.ui.components.PrimaryButton
import com.example.fixmate.ui.components.RatingRow
import com.example.fixmate.ui.components.RequestCard
import com.example.fixmate.ui.components.ReviewCard
import com.example.fixmate.ui.components.ScreenScaffold
import com.example.fixmate.ui.components.SearchField
import com.example.fixmate.ui.components.SecondaryButton
import com.example.fixmate.ui.components.SectionHeader
import com.example.fixmate.ui.components.SelectableRow
import com.example.fixmate.ui.components.StatTile
import com.example.fixmate.ui.components.StatusPill
import com.example.fixmate.ui.components.ThinDivider
import com.example.fixmate.ui.components.VerifiedBadge
import com.example.fixmate.ui.theme.Amber
import com.example.fixmate.ui.theme.Copper
import com.example.fixmate.ui.theme.Teal

/** Admin overview (module 6.11). */
@Composable
fun AdminOverviewScreen(
    onUsers: () -> Unit,
    onTechnicians: () -> Unit,
    onSuppliers: () -> Unit,
    onCatalog: () -> Unit,
    onReviews: () -> Unit,
    onReports: () -> Unit,
    onRequests: () -> Unit,
    onSignOut: () -> Unit
) {
    val users by AppStore.users.collectAsState()
    val technicians by AppStore.technicians.collectAsState()
    val requests by AppStore.requests.collectAsState()
    val quotations by AppStore.quotations.collectAsState()
    val reviews by AppStore.reviews.collectAsState()
    val reports by AppStore.reports.collectAsState()

    val customers = users.filter { it.role == UserRole.CUSTOMER }
    val unverified = technicians.filter { !it.verified }
    val openReports = reports.filter { !it.resolved }
    val hiddenReviews = reviews.filter { it.hidden }
    val completed = requests.filter { it.status == RequestStatus.COMPLETED }
    val revenue = completed.sumOf { it.agreedPrice ?: 0 }
    val commission = (revenue * 0.08).toInt()

    val byStatus = RequestStatus.entries.associateWith { status ->
        requests.count { it.status == status }
    }

    ScreenScaffold(
        title = "Admin",
        subtitle = "Platform overview"
    ) {
        item {
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                StatTile(
                    label = "Customers",
                    value = "${customers.size}",
                    accent = Copper,
                    modifier = Modifier.weight(1f)
                )
                StatTile(
                    label = "Technicians",
                    value = "${technicians.size}",
                    accent = Teal,
                    hint = if (unverified.isEmpty()) {
                        null
                    } else {
                        "${unverified.size} to verify"
                    },
                    modifier = Modifier.weight(1f)
                )
            }
        }
        item {
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                StatTile(
                    label = "Repair requests",
                    value = "${requests.size}",
                    accent = Amber,
                    modifier = Modifier.weight(1f)
                )
                StatTile(
                    label = "Quotations sent",
                    value = "${quotations.size}",
                    accent = Copper,
                    modifier = Modifier.weight(1f)
                )
            }
        }
        item {
            FixCard(accent = Teal) {
                Text(
                    text = "Commission earned",
                    style = MaterialTheme.typography.labelMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
                Text(
                    text = formatLkr(commission),
                    style = MaterialTheme.typography.displaySmall,
                    color = Teal,
                    fontWeight = FontWeight.Bold
                )
                Spacer(modifier = Modifier.height(4.dp))
                Text(
                    text = "8% of ${formatLkr(revenue)} billed across ${
                        completed.size
                    } completed repairs.",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
        }

        // -------------------------------------------------- attention
        if (unverified.isNotEmpty() || openReports.isNotEmpty()) {
            item {
                SectionHeader(title = "Needs attention")
            }
            if (unverified.isNotEmpty()) {
                item {
                    FixCard(accent = Amber, onClick = onTechnicians) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text(
                                    text = "Technician verification",
                                    style = MaterialTheme.typography.titleSmall,
                                    color = MaterialTheme.colorScheme.onBackground
                                )
                                Text(
                                    text = "${unverified.size} technicians awaiting " +
                                        "verification",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                )
                            }
                            Pill(
                                text = "${unverified.size}",
                                background = MaterialTheme.colorScheme.tertiaryContainer,
                                contentColor = Amber
                            )
                        }
                    }
                }
            }
            if (openReports.isNotEmpty()) {
                item {
                    FixCard(
                        accent = MaterialTheme.colorScheme.error,
                        onClick = onReports
                    ) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text(
                                    text = "Reported users and technicians",
                                    style = MaterialTheme.typography.titleSmall,
                                    color = MaterialTheme.colorScheme.onBackground
                                )
                                Text(
                                    text = "${openReports.size} open reports",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                )
                            }
                            Pill(
                                text = "${openReports.size}",
                                background = MaterialTheme.colorScheme.errorContainer,
                                contentColor = MaterialTheme.colorScheme.error
                            )
                        }
                    }
                }
            }
        }

        // --------------------------------------------- request pipeline
        item {
            SectionHeader(
                title = "Repair requests by status",
                trailing = { LinkButton(text = "All", onClick = onRequests) }
            )
        }
        item {
            FixCard {
                byStatus.forEach { entry ->
                    if (entry.value > 0) {
                        BarMeter(
                            label = entry.key.label,
                            value = entry.value,
                            max = requests.size.coerceAtLeast(1),
                            accent = Copper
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
                title = "Users",
                subtitle = "${users.size} accounts",
                onClick = onUsers
            )
        }
        item {
            SelectableRow(
                title = "Technicians",
                subtitle = "${technicians.size} listed, ${unverified.size} unverified",
                onClick = onTechnicians
            )
        }
        item {
            SelectableRow(
                title = "Spare-parts suppliers",
                subtitle = "${MockPeople.suppliers.size} suppliers",
                onClick = onSuppliers
            )
        }
        item {
            SelectableRow(
                title = "Phone models, problems and cost ranges",
                subtitle = "${MockCatalog.models.size} models, ${
                    MockCatalog.problems.size
                } problems",
                onClick = onCatalog
            )
        }
        item {
            SelectableRow(
                title = "Reviews moderation",
                subtitle = "${reviews.size} reviews, ${hiddenReviews.size} hidden",
                onClick = onReviews
            )
        }
        item {
            SelectableRow(
                title = "Reports",
                subtitle = "${openReports.size} open, ${
                    reports.size - openReports.size
                } resolved",
                onClick = onReports
            )
        }
        item {
            SelectableRow(
                title = "Repair requests",
                subtitle = "${requests.size} across the platform",
                onClick = onRequests
            )
        }
        item {
            SecondaryButton(
                text = "Reset demo data",
                onClick = { AppStore.resetDemoData() },
                modifier = Modifier.fillMaxWidth()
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

/** Manage users (module 6.11). */
@Composable
fun AdminUsersScreen(onBack: () -> Unit) {
    val users by AppStore.users.collectAsState()
    var query by remember { mutableStateOf("") }
    var roleFilter by remember { mutableStateOf("All") }

    val filtered = users.filter { user ->
        val matchesQuery = query.isBlank() ||
            user.name.contains(query, ignoreCase = true) ||
            user.email.contains(query, ignoreCase = true)
        val matchesRole = when (roleFilter) {
            "Customers" -> user.role == UserRole.CUSTOMER
            "Technicians" -> user.role == UserRole.TECHNICIAN
            "Admins" -> user.role == UserRole.ADMIN
            else -> true
        }
        matchesQuery && matchesRole
    }

    ScreenScaffold(
        title = "Users",
        subtitle = "${filtered.size} of ${users.size} accounts",
        onBack = onBack
    ) {
        item {
            SearchField(
                value = query,
                onValueChange = { query = it },
                placeholder = "Name or email"
            )
        }
        item {
            ChoiceChipRow(
                options = listOf("All", "Customers", "Technicians", "Admins"),
                selected = roleFilter,
                onSelect = { roleFilter = it }
            )
        }
        if (filtered.isEmpty()) {
            item {
                EmptyState(title = "No accounts match", message = "Try another search.")
            }
        }
        items(filtered.size) { index ->
            val user = filtered[index]
            FixCard {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    InitialsAvatar(
                        initials = user.name.split(" ")
                            .mapNotNull { it.firstOrNull()?.toString() }
                            .take(2)
                            .joinToString(""),
                        size = 40
                    )
                    Spacer(modifier = Modifier.width(12.dp))
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = user.name,
                            style = MaterialTheme.typography.titleSmall,
                            color = MaterialTheme.colorScheme.onBackground
                        )
                        Text(
                            text = user.email,
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                        Spacer(modifier = Modifier.height(4.dp))
                        Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                            Pill(
                                text = user.role.name.lowercase().replaceFirstChar {
                                    it.uppercase()
                                },
                                background = MaterialTheme.colorScheme.surfaceVariant,
                                contentColor = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                            if (user.blocked) {
                                Pill(
                                    text = "Blocked",
                                    background = MaterialTheme.colorScheme.errorContainer,
                                    contentColor = MaterialTheme.colorScheme.error
                                )
                            }
                        }
                    }
                }
                Spacer(modifier = Modifier.height(10.dp))
                ThinDivider()
                Spacer(modifier = Modifier.height(6.dp))
                DetailRow(label = "Phone", value = user.phone)
                DetailRow(label = "Area", value = user.city)
                DetailRow(label = "Joined", value = user.joined)
                Spacer(modifier = Modifier.height(10.dp))
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(
                        text = if (user.blocked) "Account blocked" else "Account active",
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onBackground,
                        modifier = Modifier.weight(1f)
                    )
                    Switch(
                        checked = !user.blocked,
                        onCheckedChange = { AppStore.setUserBlocked(user.id, !it) }
                    )
                }
            }
        }
    }
}

/** Technician management and verification (module 6.11). */
@Composable
fun AdminTechniciansScreen(onBack: () -> Unit) {
    val technicians by AppStore.technicians.collectAsState()
    var filter by remember { mutableStateOf("All") }
    var query by remember { mutableStateOf("") }

    val filtered = technicians.filter { technician ->
        val matchesQuery = query.isBlank() ||
            technician.shopName.contains(query, ignoreCase = true) ||
            technician.name.contains(query, ignoreCase = true) ||
            technician.area.contains(query, ignoreCase = true)
        val matchesFilter = when (filter) {
            "Verified" -> technician.verified
            "Unverified" -> !technician.verified
            "Available" -> technician.available
            else -> true
        }
        matchesQuery && matchesFilter
    }

    ScreenScaffold(
        title = "Technicians",
        subtitle = "${filtered.size} of ${technicians.size}",
        onBack = onBack
    ) {
        item {
            SearchField(
                value = query,
                onValueChange = { query = it },
                placeholder = "Shop, name or area"
            )
        }
        item {
            ChoiceChipRow(
                options = listOf("All", "Unverified", "Verified", "Available"),
                selected = filter,
                onSelect = { filter = it }
            )
        }
        item {
            NoticeBox(
                text = "Verification is what the badge on a technician profile means, so " +
                    "check the shop and the trade registration before switching it on.",
                background = MaterialTheme.colorScheme.surfaceVariant,
                accent = Teal
            )
        }
        if (filtered.isEmpty()) {
            item {
                EmptyState(title = "No technicians match", message = "Try another filter.")
            }
        }
        items(filtered.size) { index ->
            val technician = filtered[index]
            FixCard(accent = if (technician.verified) Teal else Amber) {
                Row(verticalAlignment = Alignment.Top) {
                    InitialsAvatar(initials = technician.photoInitials, size = 42)
                    Spacer(modifier = Modifier.width(12.dp))
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = technician.shopName,
                            style = MaterialTheme.typography.titleSmall,
                            color = MaterialTheme.colorScheme.onBackground
                        )
                        Text(
                            text = "${technician.name}  ·  ${technician.area}",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                        Spacer(modifier = Modifier.height(6.dp))
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            RatingRow(
                                rating = technician.rating,
                                reviewCount = technician.reviewCount
                            )
                            if (technician.verified) VerifiedBadge()
                        }
                    }
                }
                Spacer(modifier = Modifier.height(10.dp))
                ThinDivider()
                Spacer(modifier = Modifier.height(6.dp))
                DetailRow(label = "Completed repairs", value = "${technician.completedRepairs}")
                DetailRow(label = "Experience", value = "${technician.yearsExperience} years")
                DetailRow(label = "Phone", value = technician.phone)
                DetailRow(
                    label = "Categories",
                    value = technician.categories.joinToString(", ") { it.label }
                )
                DetailRow(
                    label = "Service charges",
                    value = formatLkrRange(
                        technician.serviceChargeLow,
                        technician.serviceChargeHigh
                    )
                )
                Spacer(modifier = Modifier.height(10.dp))
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = "Verified technician",
                            style = MaterialTheme.typography.bodyMedium,
                            color = MaterialTheme.colorScheme.onBackground
                        )
                        Text(
                            text = if (technician.verified) {
                                "Badge shown to customers"
                            } else {
                                "Awaiting verification"
                            },
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                    Switch(
                        checked = technician.verified,
                        onCheckedChange = { AppStore.setVerified(technician.id, it) }
                    )
                }
            }
        }
    }
}

/** Spare-parts suppliers (module 6.11). */
@Composable
fun AdminSuppliersScreen(onBack: () -> Unit) {
    val parts by AppStore.parts.collectAsState()

    ScreenScaffold(
        title = "Suppliers",
        subtitle = "${MockPeople.suppliers.size} spare-parts suppliers",
        onBack = onBack
    ) {
        items(MockPeople.suppliers.size) { index ->
            val supplier = MockPeople.suppliers[index]
            val supplierParts = parts.filter { it.supplierId == supplier.id }
            val inStock = supplierParts.count { it.inStock }
            FixCard(accent = if (supplier.verified) Teal else Amber) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Column(modifier = Modifier.weight(1f)) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Text(
                                text = supplier.name,
                                style = MaterialTheme.typography.titleSmall,
                                color = MaterialTheme.colorScheme.onBackground
                            )
                            if (supplier.verified) {
                                Spacer(modifier = Modifier.width(8.dp))
                                VerifiedBadge()
                            }
                        }
                        Text(
                            text = supplier.area,
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                    RatingRow(rating = supplier.rating, reviewCount = supplier.reviewCount)
                }
                Spacer(modifier = Modifier.height(10.dp))
                ThinDivider()
                Spacer(modifier = Modifier.height(6.dp))
                DetailRow(label = "Parts listed", value = "${supplierParts.size}")
                DetailRow(label = "In stock", value = "$inStock")
                DetailRow(label = "Phone", value = supplier.phone)
                DetailRow(label = "Working hours", value = supplier.workingHours)
            }
        }
        item {
            NoticeBox(
                text = "Supplier records are read-only in this demo. A live admin panel " +
                    "would add approval, contract and advertising controls here.",
                background = MaterialTheme.colorScheme.surfaceVariant,
                accent = Amber
            )
        }
    }
}

/**
 * Phone models, problems and the editable cost ranges that feed the estimation
 * engine (module 6.11).
 */
@Composable
fun AdminCatalogScreen(onBack: () -> Unit) {
    val costRanges by AppStore.costRanges.collectAsState()
    var tab by remember { mutableStateOf("Cost ranges") }
    var editing by remember { mutableStateOf<String?>(null) }
    var partLow by remember { mutableStateOf("") }
    var partHigh by remember { mutableStateOf("") }
    var labour by remember { mutableStateOf("") }

    ScreenScaffold(
        title = "Catalogue",
        subtitle = "Models, problems and cost ranges",
        onBack = onBack
    ) {
        item {
            ChoiceChipRow(
                options = listOf("Cost ranges", "Problems", "Models"),
                selected = tab,
                onSelect = { tab = it }
            )
        }

        when (tab) {
            "Cost ranges" -> {
                item {
                    NoticeBox(
                        text = "These bands are the baseline for a mid-tier handset. The " +
                            "estimation engine scales them by brand, model tier and year.",
                        background = MaterialTheme.colorScheme.surfaceVariant,
                        accent = Teal
                    )
                }
                items(costRanges.size) { index ->
                    val range = costRanges[index]
                    val problem = MockCatalog.problem(range.problemId)
                    val isEditing = editing == range.problemId
                    FixCard {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text(
                                    text = problem?.name ?: range.problemId,
                                    style = MaterialTheme.typography.titleSmall,
                                    color = MaterialTheme.colorScheme.onBackground
                                )
                                Text(
                                    text = problem?.category?.label ?: "",
                                    style = MaterialTheme.typography.labelSmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                )
                            }
                            LinkButton(
                                text = if (isEditing) "Close" else "Edit",
                                onClick = {
                                    if (isEditing) {
                                        editing = null
                                    } else {
                                        editing = range.problemId
                                        partLow = range.partLow.toString()
                                        partHigh = range.partHigh.toString()
                                        labour = range.labour.toString()
                                    }
                                }
                            )
                        }
                        Spacer(modifier = Modifier.height(8.dp))
                        DetailRow(
                            label = "Part cost band",
                            value = formatLkrRange(range.partLow, range.partHigh)
                        )
                        DetailRow(label = "Labour", value = formatLkr(range.labour))
                        if (isEditing) {
                            Spacer(modifier = Modifier.height(10.dp))
                            ThinDivider()
                            Spacer(modifier = Modifier.height(10.dp))
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                LabelledField(
                                    label = "Part from",
                                    value = partLow,
                                    onValueChange = {
                                        partLow = it.filter { c -> c.isDigit() }
                                    },
                                    numeric = true,
                                    modifier = Modifier.weight(1f)
                                )
                                LabelledField(
                                    label = "Part to",
                                    value = partHigh,
                                    onValueChange = {
                                        partHigh = it.filter { c -> c.isDigit() }
                                    },
                                    numeric = true,
                                    modifier = Modifier.weight(1f)
                                )
                                LabelledField(
                                    label = "Labour",
                                    value = labour,
                                    onValueChange = {
                                        labour = it.filter { c -> c.isDigit() }
                                    },
                                    numeric = true,
                                    modifier = Modifier.weight(1f)
                                )
                            }
                            Spacer(modifier = Modifier.height(10.dp))
                            PrimaryButton(
                                text = "Save cost range",
                                onClick = {
                                    AppStore.updateCostRange(
                                        range.problemId,
                                        partLow.toIntOrNull() ?: range.partLow,
                                        partHigh.toIntOrNull() ?: range.partHigh,
                                        labour.toIntOrNull() ?: range.labour
                                    )
                                    editing = null
                                },
                                modifier = Modifier.fillMaxWidth()
                            )
                        }
                    }
                }
            }

            "Problems" -> {
                items(MockCatalog.problems.size) { index ->
                    val problem = MockCatalog.problems[index]
                    FixCard {
                        Text(
                            text = problem.name,
                            style = MaterialTheme.typography.titleSmall,
                            color = MaterialTheme.colorScheme.onBackground
                        )
                        Spacer(modifier = Modifier.height(4.dp))
                        Text(
                            text = problem.description,
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                        Spacer(modifier = Modifier.height(8.dp))
                        Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                            Pill(text = problem.category.label)
                            Pill(
                                text = if (problem.needsPart) "Needs a part" else "Labour only",
                                background = MaterialTheme.colorScheme.surfaceVariant,
                                contentColor = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                    }
                }
            }

            else -> {
                items(MockCatalog.brands.size) { index ->
                    val brand = MockCatalog.brands[index]
                    val models = MockCatalog.modelsForBrand(brand.id)
                    FixCard {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Text(
                                text = brand.name,
                                style = MaterialTheme.typography.titleSmall,
                                color = MaterialTheme.colorScheme.onBackground,
                                modifier = Modifier.weight(1f)
                            )
                            Pill(
                                text = "${models.size} models",
                                background = MaterialTheme.colorScheme.surfaceVariant,
                                contentColor = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                        if (models.isNotEmpty()) {
                            Spacer(modifier = Modifier.height(8.dp))
                            Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                models.forEach { model ->
                                    Row(verticalAlignment = Alignment.CenterVertically) {
                                        Text(
                                            text = model.name,
                                            style = MaterialTheme.typography.bodySmall,
                                            color = MaterialTheme.colorScheme.onBackground,
                                            modifier = Modifier.weight(1f)
                                        )
                                        Text(
                                            text = "${model.year} · ${
                                                model.tier.name.lowercase()
                                            }",
                                            style = MaterialTheme.typography.labelSmall,
                                            color = MaterialTheme.colorScheme.onSurfaceVariant
                                        )
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

/** Review moderation (module 6.11). */
@Composable
fun AdminReviewsScreen(onBack: () -> Unit) {
    val reviews by AppStore.reviews.collectAsState()
    var filter by remember { mutableStateOf("All") }

    val shown = when (filter) {
        "Hidden" -> reviews.filter { it.hidden }
        "Low rated" -> reviews.filter { it.stars <= 2 }
        else -> reviews
    }

    ScreenScaffold(
        title = "Reviews",
        subtitle = "${reviews.size} reviews, ${reviews.count { it.hidden }} hidden",
        onBack = onBack
    ) {
        item {
            ChoiceChipRow(
                options = listOf("All", "Low rated", "Hidden"),
                selected = filter,
                onSelect = { filter = it }
            )
        }
        item {
            NoticeBox(
                text = "Hiding a review removes it from the technician's public profile " +
                    "and from their rating average.",
                background = MaterialTheme.colorScheme.surfaceVariant,
                accent = Amber
            )
        }
        if (shown.isEmpty()) {
            item {
                EmptyState(title = "No reviews here", message = "Nothing matches this filter.")
            }
        }
        items(shown.size) { index ->
            val review = shown[index]
            Column {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(
                        text = MockPeople.technicianName(review.technicianId),
                        style = MaterialTheme.typography.labelLarge,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                        modifier = Modifier.weight(1f)
                    )
                    if (review.hidden) {
                        Pill(
                            text = "Hidden",
                            background = MaterialTheme.colorScheme.errorContainer,
                            contentColor = MaterialTheme.colorScheme.error
                        )
                    }
                }
                Spacer(modifier = Modifier.height(6.dp))
                ReviewCard(
                    review = review,
                    moderation = {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Text(
                                text = if (review.hidden) {
                                    "Hidden from the profile"
                                } else {
                                    "Visible on the profile"
                                },
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                                modifier = Modifier.weight(1f)
                            )
                            if (review.hidden) {
                                SecondaryButton(
                                    text = "Restore",
                                    onClick = {
                                        AppStore.setReviewHidden(review.id, false)
                                    }
                                )
                            } else {
                                DangerButton(
                                    text = "Hide",
                                    onClick = { AppStore.setReviewHidden(review.id, true) }
                                )
                            }
                        }
                    }
                )
            }
        }
    }
}

/** Reported users and technicians (module 6.11). */
@Composable
fun AdminReportsScreen(onBack: () -> Unit) {
    val reports by AppStore.reports.collectAsState()
    var showResolved by remember { mutableStateOf(false) }
    val shown = if (showResolved) reports else reports.filter { !it.resolved }

    ScreenScaffold(
        title = "Reports",
        subtitle = "${reports.count { !it.resolved }} open",
        onBack = onBack
    ) {
        item {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(
                    text = "Show resolved reports",
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onBackground,
                    modifier = Modifier.weight(1f)
                )
                Switch(
                    checked = showResolved,
                    onCheckedChange = { showResolved = it }
                )
            }
        }
        if (shown.isEmpty()) {
            item {
                EmptyState(
                    title = "Nothing to review",
                    message = "No open reports at the moment."
                )
            }
        }
        items(shown.size) { index ->
            val report = shown[index]
            FixCard(
                accent = if (report.resolved) Teal else MaterialTheme.colorScheme.error
            ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = report.targetName,
                            style = MaterialTheme.typography.titleSmall,
                            color = MaterialTheme.colorScheme.onBackground
                        )
                        Text(
                            text = "${report.targetKind} · reported by ${report.reportedBy}",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                    Pill(
                        text = if (report.resolved) "Resolved" else "Open",
                        background = if (report.resolved) {
                            MaterialTheme.colorScheme.secondaryContainer
                        } else {
                            MaterialTheme.colorScheme.errorContainer
                        },
                        contentColor = if (report.resolved) {
                            Teal
                        } else {
                            MaterialTheme.colorScheme.error
                        }
                    )
                }
                Spacer(modifier = Modifier.height(10.dp))
                Text(
                    text = report.reason,
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onBackground
                )
                Spacer(modifier = Modifier.height(6.dp))
                Text(
                    text = report.date,
                    style = MaterialTheme.typography.labelSmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
                if (!report.resolved) {
                    Spacer(modifier = Modifier.height(12.dp))
                    PrimaryButton(
                        text = "Mark as resolved",
                        onClick = { AppStore.resolveReport(report.id) },
                        modifier = Modifier.fillMaxWidth()
                    )
                }
            }
        }
    }
}

/** Every repair request on the platform (module 6.11). */
@Composable
fun AdminRequestsScreen(onBack: () -> Unit) {
    val requests by AppStore.requests.collectAsState()
    val quotations by AppStore.quotations.collectAsState()
    var filter by remember { mutableStateOf("All") }

    val options = listOf("All") + RequestStatus.entries.map { it.label }
    val shown = if (filter == "All") {
        requests
    } else {
        requests.filter { it.status.label == filter }
    }

    ScreenScaffold(
        title = "Repair requests",
        subtitle = "${shown.size} of ${requests.size}",
        onBack = onBack
    ) {
        item {
            ChoiceChipRow(
                options = options,
                selected = filter,
                onSelect = { filter = it }
            )
        }
        item {
            FixCard {
                DetailRow(label = "Total requests", value = "${requests.size}")
                DetailRow(label = "Quotations sent", value = "${quotations.size}")
                DetailRow(
                    label = "Accepted quotations",
                    value = "${quotations.count { it.status == QuotationStatus.ACCEPTED }}"
                )
                DetailRow(
                    label = "Average quotations per request",
                    value = if (requests.isEmpty()) {
                        "0"
                    } else {
                        formatRating(quotations.size.toDouble() / requests.size)
                    }
                )
            }
        }
        if (shown.isEmpty()) {
            item {
                EmptyState(title = "No requests", message = "Nothing matches this filter.")
            }
        }
        items(shown.size) { index ->
            val request = shown[index]
            Column {
                RequestCard(
                    request = request,
                    quotationCount = quotations.count { it.requestId == request.id },
                    showCustomer = true,
                    customerName = MockPeople.users
                        .firstOrNull { it.id == request.customerId }?.name ?: "Customer"
                )
                Spacer(modifier = Modifier.height(4.dp))
                Row(verticalAlignment = Alignment.CenterVertically) {
                    StatusPill(status = request.status)
                    Spacer(modifier = Modifier.width(8.dp))
                    Text(
                        text = request.id,
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }
        }
    }
}
