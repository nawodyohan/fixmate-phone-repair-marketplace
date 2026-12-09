package com.example.fixmate.ui.screens.technicians

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Call
import androidx.compose.material.icons.filled.Email
import androidx.compose.material.icons.filled.Favorite
import androidx.compose.material.icons.filled.FavoriteBorder
import androidx.compose.material.icons.filled.Place
import androidx.compose.material.icons.filled.Share
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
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
import com.example.fixmate.domain.RepairCategory
import com.example.fixmate.domain.formatDistance
import com.example.fixmate.domain.formatLkrRange
import com.example.fixmate.domain.formatRating
import com.example.fixmate.ui.components.ChoiceChipRow
import com.example.fixmate.ui.components.DetailRow
import com.example.fixmate.ui.components.EmptyState
import com.example.fixmate.ui.components.FixCard
import com.example.fixmate.ui.components.InitialsAvatar
import com.example.fixmate.ui.components.LinkButton
import com.example.fixmate.ui.components.MapPlaceholder
import com.example.fixmate.ui.components.NoticeBox
import com.example.fixmate.ui.components.Pill
import com.example.fixmate.ui.components.PrimaryButton
import com.example.fixmate.ui.components.RatingRow
import com.example.fixmate.ui.components.ReviewCard
import com.example.fixmate.ui.components.ScreenScaffold
import com.example.fixmate.ui.components.SearchField
import com.example.fixmate.ui.components.SecondaryButton
import com.example.fixmate.ui.components.SectionHeader
import com.example.fixmate.ui.components.StarRow
import com.example.fixmate.ui.components.TechnicianCard
import com.example.fixmate.ui.components.ThinDivider
import com.example.fixmate.ui.components.VerifiedBadge
import com.example.fixmate.ui.theme.Amber
import com.example.fixmate.ui.theme.Copper
import com.example.fixmate.ui.theme.Teal
import com.example.fixmate.ui.vm.BrowseViewModel
import com.example.fixmate.ui.vm.TechnicianSort

/**
 * Module 6.5 — nearby technician finder with map view, list view, sorting and
 * the filter set named in the concept document.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun TechniciansScreen(
    viewModel: BrowseViewModel,
    onTechnician: (String) -> Unit,
    onChangeLocation: () -> Unit
) {
    val all by AppStore.technicians.collectAsState()
    val filters by viewModel.technicianFilters.collectAsState()
    val mapView by viewModel.mapView.collectAsState()
    val area by AppStore.locationArea.collectAsState()
    var selectedOnMap by remember { mutableStateOf<String?>(null) }
    var showFilters by remember { mutableStateOf(false) }

    val results = viewModel.applyTechnicianFilters(all, filters)

    ScreenScaffold(
        title = "Technicians",
        subtitle = "$area  ·  ${results.size} found",
        actions = {
            IconButton(onClick = { viewModel.toggleMapView() }) {
                Icon(
                    imageVector = Icons.Filled.Place,
                    contentDescription = if (mapView) "Show list" else "Show map",
                    tint = if (mapView) Copper else MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
        }
    ) {
        item {
            SearchField(
                value = filters.query,
                onValueChange = { viewModel.setTechnicianQuery(it) },
                placeholder = "Shop, area or repair type"
            )
        }
        item {
            Row(verticalAlignment = Alignment.CenterVertically) {
                LinkButton(
                    text = if (mapView) "List view" else "Map view",
                    onClick = { viewModel.toggleMapView() }
                )
                LinkButton(
                    text = if (showFilters) "Hide filters" else "Filters",
                    onClick = { showFilters = !showFilters }
                )
                Spacer(modifier = Modifier.weight(1f))
                LinkButton(text = "Change area", onClick = onChangeLocation)
            }
        }

        // ------------------------------------------------------- sorting
        item {
            SectionHeader(title = "Sort by")
        }
        item {
            ChoiceChipRow(
                options = TechnicianSort.entries.map { it.label },
                selected = filters.sort.label,
                onSelect = { label ->
                    val sort = TechnicianSort.entries.firstOrNull { it.label == label }
                    if (sort != null) viewModel.setSort(sort)
                }
            )
        }

        // ------------------------------------------------------- filters
        if (showFilters) {
            item {
                FixCard {
                    Text(
                        text = "Repair type",
                        style = MaterialTheme.typography.labelLarge,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                    Spacer(modifier = Modifier.height(8.dp))
                    ChoiceChipRow(
                        options = listOf("All") + RepairCategory.entries.map { it.label },
                        selected = filters.category?.label ?: "All",
                        onSelect = { label ->
                            viewModel.setCategory(
                                RepairCategory.entries.firstOrNull { it.label == label }
                            )
                        }
                    )
                    Spacer(modifier = Modifier.height(14.dp))
                    Text(
                        text = "Minimum rating",
                        style = MaterialTheme.typography.labelLarge,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                    Spacer(modifier = Modifier.height(8.dp))
                    ChoiceChipRow(
                        options = listOf("Any", "3+", "4+", "4.5+"),
                        selected = when (filters.minRating) {
                            3 -> "3+"
                            4 -> "4+"
                            5 -> "4.5+"
                            else -> "Any"
                        },
                        onSelect = { label ->
                            viewModel.setMinRating(
                                when (label) {
                                    "3+" -> 3
                                    "4+" -> 4
                                    "4.5+" -> 5
                                    else -> 0
                                }
                            )
                        }
                    )
                    Spacer(modifier = Modifier.height(14.dp))
                    Text(
                        text = "Maximum distance",
                        style = MaterialTheme.typography.labelLarge,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                    Spacer(modifier = Modifier.height(8.dp))
                    ChoiceChipRow(
                        options = listOf("3 km", "5 km", "15 km", "150 km"),
                        selected = "${filters.maxDistanceKm} km",
                        onSelect = { label ->
                            viewModel.setMaxDistance(
                                label.removeSuffix(" km").toIntOrNull() ?: 15
                            )
                        }
                    )
                    Spacer(modifier = Modifier.height(10.dp))
                    ThinDivider()
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Text(
                            text = "Available now only",
                            style = MaterialTheme.typography.bodyMedium,
                            color = MaterialTheme.colorScheme.onBackground,
                            modifier = Modifier.weight(1f)
                        )
                        Switch(
                            checked = filters.availableOnly,
                            onCheckedChange = { viewModel.toggleAvailableOnly() }
                        )
                    }
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Text(
                            text = "Verified technicians only",
                            style = MaterialTheme.typography.bodyMedium,
                            color = MaterialTheme.colorScheme.onBackground,
                            modifier = Modifier.weight(1f)
                        )
                        Switch(
                            checked = filters.verifiedOnly,
                            onCheckedChange = { viewModel.toggleVerifiedOnly() }
                        )
                    }
                    Spacer(modifier = Modifier.height(6.dp))
                    SecondaryButton(
                        text = "Clear filters",
                        onClick = { viewModel.clearTechnicianFilters() },
                        modifier = Modifier.fillMaxWidth()
                    )
                }
            }
        }

        // ---------------------------------------------------------- map
        if (mapView) {
            item {
                MapPlaceholder(
                    technicians = results,
                    selectedId = selectedOnMap,
                    onSelect = { selectedOnMap = it }
                )
            }
            val selected = results.firstOrNull { it.id == selectedOnMap }
            if (selected != null) {
                item {
                    TechnicianCard(
                        technician = selected,
                        onClick = { onTechnician(selected.id) }
                    )
                }
            } else {
                item {
                    NoticeBox(
                        text = "Tap a pin to see that technician. The live build uses the " +
                            "Google Maps SDK with the same pin and card behaviour.",
                        background = MaterialTheme.colorScheme.surfaceVariant,
                        accent = Teal
                    )
                }
            }
        }

        // --------------------------------------------------------- list
        item {
            SectionHeader(
                title = if (mapView) "All results" else "Results",
                subtitle = "Sorted by ${filters.sort.label.lowercase()}"
            )
        }
        if (results.isEmpty()) {
            item {
                EmptyState(
                    title = "No technicians match",
                    message = "Try widening the distance or clearing a filter.",
                    action = {
                        SecondaryButton(
                            text = "Clear filters",
                            onClick = { viewModel.clearTechnicianFilters() }
                        )
                    }
                )
            }
        }
        items(results.size) { index ->
            val technician = results[index]
            TechnicianCard(
                technician = technician,
                onClick = { onTechnician(technician.id) }
            )
        }
    }
}

/** Full technician profile: everything module 6.5 lists, plus reviews and contact. */
@Composable
fun TechnicianDetailScreen(
    technicianId: String,
    onBack: () -> Unit,
    onChat: (String) -> Unit,
    onRequestRepair: () -> Unit
) {
    val technicians by AppStore.technicians.collectAsState()
    val reviews by AppStore.reviews.collectAsState()
    val saved by AppStore.savedTechnicians.collectAsState()
    val technician = technicians.firstOrNull { it.id == technicianId }

    if (technician == null) {
        ScreenScaffold(title = "Technician", onBack = onBack) {
            item {
                EmptyState(
                    title = "Technician not found",
                    message = "This profile is no longer available."
                )
            }
        }
        return
    }

    val technicianReviews = reviews.filter { it.technicianId == technicianId && !it.hidden }
    val isSaved = saved.contains(technicianId)

    ScreenScaffold(
        title = technician.shopName,
        subtitle = technician.area,
        onBack = onBack,
        actions = {
            IconButton(onClick = { AppStore.toggleSavedTechnician(technicianId) }) {
                Icon(
                    imageVector = if (isSaved) {
                        Icons.Filled.Favorite
                    } else {
                        Icons.Filled.FavoriteBorder
                    },
                    contentDescription = if (isSaved) "Remove from saved" else "Save",
                    tint = if (isSaved) Copper else MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
        },
        bottomBar = {
            Surface(color = MaterialTheme.colorScheme.surface) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(16.dp),
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    PrimaryButton(
                        text = "Request repair",
                        onClick = onRequestRepair,
                        modifier = Modifier.weight(1f)
                    )
                    SecondaryButton(
                        text = "Chat",
                        onClick = {
                            val thread = AppStore.threadFor(technicianId)
                            onChat(thread.id)
                        },
                        icon = Icons.Filled.Email,
                        modifier = Modifier.weight(1f)
                    )
                }
            }
        }
    ) {
        // ------------------------------------------------------- header
        item {
            FixCard {
                Row(verticalAlignment = Alignment.Top) {
                    InitialsAvatar(initials = technician.photoInitials, size = 58)
                    Spacer(modifier = Modifier.width(14.dp))
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = technician.shopName,
                            style = MaterialTheme.typography.titleLarge,
                            color = MaterialTheme.colorScheme.onBackground
                        )
                        Text(
                            text = technician.name,
                            style = MaterialTheme.typography.bodyMedium,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                        Spacer(modifier = Modifier.height(8.dp))
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            if (technician.verified) VerifiedBadge()
                            Pill(
                                text = if (technician.available) "Available now" else "Busy",
                                background = if (technician.available) {
                                    MaterialTheme.colorScheme.secondaryContainer
                                } else {
                                    MaterialTheme.colorScheme.surfaceVariant
                                },
                                contentColor = if (technician.available) {
                                    Teal
                                } else {
                                    MaterialTheme.colorScheme.onSurfaceVariant
                                }
                            )
                        }
                    }
                }
                Spacer(modifier = Modifier.height(14.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    ProfileStat(
                        value = formatRating(technician.rating),
                        label = "rating",
                        modifier = Modifier.weight(1f)
                    )
                    ProfileStat(
                        value = "${technician.completedRepairs}",
                        label = "repairs",
                        modifier = Modifier.weight(1f)
                    )
                    ProfileStat(
                        value = "${technician.yearsExperience} yrs",
                        label = "experience",
                        modifier = Modifier.weight(1f)
                    )
                }
            }
        }

        item {
            Text(
                text = technician.about,
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        }

        // --------------------------------------------------------- facts
        item {
            FixCard {
                DetailRow(label = "Shop", value = technician.shopName)
                DetailRow(label = "Location", value = "${technician.area}, ${technician.city}")
                DetailRow(label = "Distance", value = formatDistance(technician.distanceKm))
                DetailRow(label = "Working hours", value = technician.workingHours)
                DetailRow(
                    label = "Service charges",
                    value = formatLkrRange(
                        technician.serviceChargeLow,
                        technician.serviceChargeHigh
                    )
                )
                DetailRow(label = "Phone", value = technician.phone)
                DetailRow(label = "WhatsApp", value = technician.whatsapp)
            }
        }

        // ------------------------------------------------------ contact
        item {
            SectionHeader(
                title = "Contact",
                subtitle = "Call, message or navigate to the shop"
            )
        }
        item {
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                SecondaryButton(
                    text = "Call",
                    onClick = { },
                    icon = Icons.Filled.Call,
                    modifier = Modifier.weight(1f)
                )
                SecondaryButton(
                    text = "WhatsApp",
                    onClick = { },
                    icon = Icons.Filled.Share,
                    modifier = Modifier.weight(1f)
                )
                SecondaryButton(
                    text = "Navigate",
                    onClick = { },
                    icon = Icons.Filled.Place,
                    modifier = Modifier.weight(1f)
                )
            }
        }
        item {
            NoticeBox(
                text = "Call, WhatsApp and navigation open the phone's own apps in the live " +
                    "build; they are inert in this demo.",
                background = MaterialTheme.colorScheme.surfaceVariant,
                accent = Amber
            )
        }

        // ----------------------------------------------------- location
        item {
            SectionHeader(title = "Where the shop is")
        }
        item {
            MapPlaceholder(
                technicians = listOf(technician),
                selectedId = technician.id,
                heightDp = 160
            )
        }

        // ----------------------------------------------------- services
        item {
            SectionHeader(
                title = "Services and prices",
                subtitle = "${technician.services.size} listed"
            )
        }
        items(technician.services.size) { index ->
            val service = technician.services[index]
            FixCard {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = service.title,
                            style = MaterialTheme.typography.titleSmall,
                            color = MaterialTheme.colorScheme.onBackground
                        )
                        Spacer(modifier = Modifier.height(2.dp))
                        Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                            Pill(text = service.category.label)
                            Pill(
                                text = service.durationLabel,
                                background = MaterialTheme.colorScheme.surfaceVariant,
                                contentColor = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                    }
                    Text(
                        text = formatLkrRange(service.priceLow, service.priceHigh),
                        style = MaterialTheme.typography.labelLarge,
                        color = Copper
                    )
                }
            }
        }

        // ------------------------------------------------- repair types
        item {
            SectionHeader(title = "Repair categories")
        }
        item {
            Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                technician.categories.chunked(2).forEach { row ->
                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        row.forEach { category ->
                            Pill(text = category.label)
                        }
                    }
                }
            }
        }

        // ---------------------------------------------------- reviews
        item {
            SectionHeader(
                title = "Customer reviews",
                subtitle = "${technicianReviews.size} verified reviews"
            )
        }
        item {
            FixCard {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Column {
                        Text(
                            text = formatRating(technician.rating),
                            style = MaterialTheme.typography.displaySmall,
                            color = MaterialTheme.colorScheme.onBackground,
                            fontWeight = FontWeight.Bold
                        )
                        StarRow(stars = technician.rating.toInt(), size = 13)
                        Text(
                            text = "${technician.reviewCount} ratings",
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                    Spacer(modifier = Modifier.width(20.dp))
                    Column(modifier = Modifier.weight(1f)) {
                        ScoreAverage("Repair quality", technicianReviews.map { it.repairQuality })
                        ScoreAverage("Service quality", technicianReviews.map { it.serviceQuality })
                        ScoreAverage("Price", technicianReviews.map { it.priceSatisfaction })
                        ScoreAverage("Time taken", technicianReviews.map { it.timeTaken })
                    }
                }
            }
        }
        if (technicianReviews.isEmpty()) {
            item {
                EmptyState(
                    title = "No reviews yet",
                    message = "This technician has not been rated on FixMate so far."
                )
            }
        }
        items(technicianReviews.size) { index ->
            ReviewCard(review = technicianReviews[index], showBreakdown = index == 0)
        }
    }
}

@Composable
private fun ProfileStat(value: String, label: String, modifier: Modifier = Modifier) {
    Surface(
        modifier = modifier,
        color = MaterialTheme.colorScheme.background,
        shape = MaterialTheme.shapes.small
    ) {
        Column(
            modifier = Modifier.padding(vertical = 10.dp, horizontal = 10.dp),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Text(
                text = value,
                style = MaterialTheme.typography.titleMedium,
                color = MaterialTheme.colorScheme.onBackground
            )
            Text(
                text = label,
                style = MaterialTheme.typography.labelSmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        }
    }
}

@Composable
private fun ScoreAverage(label: String, scores: List<Int>) {
    val average = if (scores.isEmpty()) 0.0 else scores.sum().toDouble() / scores.size
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .padding(vertical = 2.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Text(
            text = label,
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            modifier = Modifier.weight(1f)
        )
        Spacer(modifier = Modifier.width(6.dp))
        RatingRow(rating = average, starSize = 12)
    }
}
