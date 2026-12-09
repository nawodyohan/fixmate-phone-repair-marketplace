package com.example.fixmate.ui.screens.profile

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ArrowForward
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.LocationOn
import androidx.compose.material3.Icon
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
import androidx.compose.ui.unit.dp
import com.example.fixmate.data.AppStore
import com.example.fixmate.data.MockCatalog
import com.example.fixmate.data.MockPeople
import com.example.fixmate.domain.RequestStatus
import com.example.fixmate.domain.formatLkr
import com.example.fixmate.ui.components.DangerButton
import com.example.fixmate.ui.components.DetailRow
import com.example.fixmate.ui.components.EmptyState
import com.example.fixmate.ui.components.FixCard
import com.example.fixmate.ui.components.InitialsAvatar
import com.example.fixmate.ui.components.LabelledField
import com.example.fixmate.ui.components.LinkButton
import com.example.fixmate.ui.components.NoticeBox
import com.example.fixmate.ui.components.PartCard
import com.example.fixmate.ui.components.Pill
import com.example.fixmate.ui.components.PrimaryButton
import com.example.fixmate.ui.components.RequestCard
import com.example.fixmate.ui.components.ReviewCard
import com.example.fixmate.ui.components.ScreenScaffold
import com.example.fixmate.ui.components.SelectableRow
import com.example.fixmate.ui.components.SectionHeader
import com.example.fixmate.ui.components.StatTile
import com.example.fixmate.ui.components.TechnicianCard
import com.example.fixmate.ui.components.ThinDivider
import com.example.fixmate.ui.theme.Amber
import com.example.fixmate.ui.theme.Copper
import com.example.fixmate.ui.theme.Teal

/** User dashboard from module 6.9. */
@Composable
fun ProfileScreen(
    onSavedTechnicians: () -> Unit,
    onSavedParts: () -> Unit,
    onMyReviews: () -> Unit,
    onSettings: () -> Unit,
    onRequests: () -> Unit,
    onRequest: (String) -> Unit,
    onChangeLocation: () -> Unit,
    onSignOut: () -> Unit
) {
    val session by AppStore.session.collectAsState()
    val requests by AppStore.requests.collectAsState()
    val reviews by AppStore.reviews.collectAsState()
    val savedTechnicians by AppStore.savedTechnicians.collectAsState()
    val savedParts by AppStore.savedParts.collectAsState()
    val area by AppStore.locationArea.collectAsState()

    val user = session ?: MockPeople.currentCustomer
    val mine = requests.filter { it.customerId == user.id }
    val active = mine.filter {
        it.status == RequestStatus.OPEN || it.status == RequestStatus.QUOTED ||
            it.status == RequestStatus.ACCEPTED || it.status == RequestStatus.IN_PROGRESS ||
            it.status == RequestStatus.READY
    }
    val completed = mine.filter { it.status == RequestStatus.COMPLETED }
    val myReviews = reviews.filter { it.customerName == user.name }
    val totalSpent = completed.sumOf { it.agreedPrice ?: 0 }

    ScreenScaffold(
        title = "Profile",
        subtitle = user.name
    ) {
        // ------------------------------------------------------- header
        item {
            FixCard {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    InitialsAvatar(
                        initials = user.name.split(" ")
                            .mapNotNull { it.firstOrNull()?.toString() }
                            .take(2)
                            .joinToString(""),
                        size = 54
                    )
                    Spacer(modifier = Modifier.width(14.dp))
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = user.name,
                            style = MaterialTheme.typography.titleLarge,
                            color = MaterialTheme.colorScheme.onBackground
                        )
                        Text(
                            text = user.email,
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                        Spacer(modifier = Modifier.height(6.dp))
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Icon(
                                imageVector = Icons.Filled.LocationOn,
                                contentDescription = null,
                                tint = Copper,
                                modifier = Modifier.width(14.dp)
                            )
                            Spacer(modifier = Modifier.width(4.dp))
                            Text(
                                text = area,
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                    }
                    LinkButton(text = "Edit", onClick = onSettings)
                }
            }
        }

        // -------------------------------------------------------- stats
        item {
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                StatTile(
                    label = "Active repairs",
                    value = "${active.size}",
                    accent = Copper,
                    modifier = Modifier.weight(1f)
                )
                StatTile(
                    label = "Completed",
                    value = "${completed.size}",
                    accent = Teal,
                    modifier = Modifier.weight(1f)
                )
                StatTile(
                    label = "Reviews written",
                    value = "${myReviews.size}",
                    accent = Amber,
                    modifier = Modifier.weight(1f)
                )
            }
        }
        if (totalSpent > 0) {
            item {
                FixCard {
                    DetailRow(
                        label = "Total spent on repairs",
                        value = formatLkr(totalSpent),
                        emphasise = true
                    )
                    Text(
                        text = "Across ${completed.size} completed repairs on FixMate.",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }
        }

        // ------------------------------------------------ active repairs
        item {
            SectionHeader(
                title = "Active repairs",
                trailing = { LinkButton(text = "All repairs", onClick = onRequests) }
            )
        }
        if (active.isEmpty()) {
            item {
                EmptyState(
                    title = "Nothing in progress",
                    message = "Your active repair requests appear here."
                )
            }
        }
        items(active.size) { index ->
            val request = active[index]
            RequestCard(
                request = request,
                onClick = { onRequest(request.id) },
                quotationCount = AppStore.quotationsForRequest(request.id).size
            )
        }

        // ------------------------------------------------------- menu
        item {
            SectionHeader(title = "Your FixMate")
        }
        item {
            SelectableRow(
                title = "Saved technicians",
                subtitle = "${savedTechnicians.size} saved",
                onClick = onSavedTechnicians,
                trailing = { MenuArrow() }
            )
        }
        item {
            SelectableRow(
                title = "Saved spare parts",
                subtitle = "${savedParts.size} saved",
                onClick = onSavedParts,
                trailing = { MenuArrow() }
            )
        }
        item {
            SelectableRow(
                title = "Reviews and ratings",
                subtitle = "${myReviews.size} written",
                onClick = onMyReviews,
                trailing = { MenuArrow() }
            )
        }
        item {
            SelectableRow(
                title = "Repair history",
                subtitle = "${completed.size} completed",
                onClick = onRequests,
                trailing = { MenuArrow() }
            )
        }
        item {
            SelectableRow(
                title = "Change location",
                subtitle = area,
                onClick = onChangeLocation,
                trailing = { MenuArrow() }
            )
        }
        item {
            SelectableRow(
                title = "Profile settings",
                subtitle = "Name, phone, notifications",
                onClick = onSettings,
                trailing = { MenuArrow() }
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

@Composable
private fun MenuArrow() {
    Icon(
        imageVector = Icons.Filled.ArrowForward,
        contentDescription = null,
        tint = MaterialTheme.colorScheme.onSurfaceVariant,
        modifier = Modifier.width(18.dp)
    )
}

/** Saved technicians list. */
@Composable
fun SavedTechniciansScreen(
    onBack: () -> Unit,
    onTechnician: (String) -> Unit
) {
    val saved by AppStore.savedTechnicians.collectAsState()
    val technicians by AppStore.technicians.collectAsState()
    val list = technicians.filter { saved.contains(it.id) }

    ScreenScaffold(
        title = "Saved technicians",
        subtitle = "${list.size} saved",
        onBack = onBack
    ) {
        if (list.isEmpty()) {
            item {
                EmptyState(
                    title = "Nothing saved yet",
                    message = "Tap the heart on a technician profile to keep it here."
                )
            }
        }
        items(list.size) { index ->
            val technician = list[index]
            TechnicianCard(
                technician = technician,
                onClick = { onTechnician(technician.id) }
            )
        }
    }
}

/** Saved spare parts list. */
@Composable
fun SavedPartsScreen(
    onBack: () -> Unit,
    onPart: (String) -> Unit
) {
    val saved by AppStore.savedParts.collectAsState()
    val parts by AppStore.parts.collectAsState()
    val list = parts.filter { saved.contains(it.id) }

    ScreenScaffold(
        title = "Saved parts",
        subtitle = "${list.size} saved",
        onBack = onBack
    ) {
        if (list.isEmpty()) {
            item {
                EmptyState(
                    title = "Nothing saved yet",
                    message = "Tap the heart on a part to keep it here for later."
                )
            }
        }
        items(list.size) { index ->
            val part = list[index]
            PartCard(part = part, onClick = { onPart(part.id) })
        }
    }
}

/** Reviews the signed-in customer has written. */
@Composable
fun MyReviewsScreen(onBack: () -> Unit) {
    val reviews by AppStore.reviews.collectAsState()
    val user = AppStore.session.value ?: MockPeople.currentCustomer
    val mine = reviews.filter { it.customerName == user.name }

    ScreenScaffold(
        title = "My reviews",
        subtitle = "${mine.size} written",
        onBack = onBack
    ) {
        if (mine.isEmpty()) {
            item {
                EmptyState(
                    title = "No reviews yet",
                    message = "After a completed repair you can rate the technician and " +
                        "leave a written review."
                )
            }
        }
        items(mine.size) { index ->
            val review = mine[index]
            Column {
                Text(
                    text = MockPeople.technicianName(review.technicianId),
                    style = MaterialTheme.typography.labelLarge,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
                Spacer(modifier = Modifier.height(6.dp))
                ReviewCard(review = review, showBreakdown = true)
            }
        }
    }
}

/** Profile settings (module 6.9). */
@Composable
fun SettingsScreen(
    onBack: () -> Unit,
    onSignOut: () -> Unit
) {
    val session by AppStore.session.collectAsState()
    val user = session ?: MockPeople.currentCustomer
    var name by remember { mutableStateOf(user.name) }
    var phone by remember { mutableStateOf(user.phone) }
    var city by remember { mutableStateOf(user.city) }
    var notifyQuotations by remember { mutableStateOf(true) }
    var notifyStatus by remember { mutableStateOf(true) }
    var notifyOffers by remember { mutableStateOf(false) }
    var saved by remember { mutableStateOf(false) }

    ScreenScaffold(
        title = "Settings",
        subtitle = "Profile and notifications",
        onBack = onBack
    ) {
        item {
            SectionHeader(title = "Your details")
        }
        item {
            FixCard {
                LabelledField(
                    label = "Full name",
                    value = name,
                    onValueChange = {
                        name = it
                        saved = false
                    }
                )
                Spacer(modifier = Modifier.height(12.dp))
                LabelledField(
                    label = "Mobile number",
                    value = phone,
                    onValueChange = {
                        phone = it
                        saved = false
                    }
                )
                Spacer(modifier = Modifier.height(12.dp))
                com.example.fixmate.ui.components.PickerField(
                    label = "Area",
                    value = city,
                    options = MockCatalog.areas,
                    onSelect = {
                        city = it
                        saved = false
                    }
                )
                Spacer(modifier = Modifier.height(14.dp))
                PrimaryButton(
                    text = if (saved) "Saved" else "Save changes",
                    onClick = {
                        AppStore.updateProfile(name, phone, city)
                        saved = true
                    },
                    modifier = Modifier.fillMaxWidth(),
                    enabled = name.isNotBlank() && phone.isNotBlank()
                )
                if (saved) {
                    Spacer(modifier = Modifier.height(8.dp))
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(
                            imageVector = Icons.Filled.Check,
                            contentDescription = null,
                            tint = Teal,
                            modifier = Modifier.width(16.dp)
                        )
                        Spacer(modifier = Modifier.width(6.dp))
                        Text(
                            text = "Profile updated",
                            style = MaterialTheme.typography.bodySmall,
                            color = Teal
                        )
                    }
                }
            }
        }

        item {
            SectionHeader(title = "Notifications")
        }
        item {
            FixCard {
                ToggleRow(
                    label = "New quotations",
                    description = "When a technician responds to your request",
                    checked = notifyQuotations,
                    onCheckedChange = { notifyQuotations = it }
                )
                ThinDivider()
                ToggleRow(
                    label = "Repair status updates",
                    description = "When your repair moves to the next stage",
                    checked = notifyStatus,
                    onCheckedChange = { notifyStatus = it }
                )
                ThinDivider()
                ToggleRow(
                    label = "Offers and promotions",
                    description = "Discounts from technicians and suppliers near you",
                    checked = notifyOffers,
                    onCheckedChange = { notifyOffers = it }
                )
            }
        }

        item {
            SectionHeader(title = "Account")
        }
        item {
            FixCard {
                DetailRow(label = "Email", value = user.email)
                DetailRow(label = "Member since", value = user.joined)
                DetailRow(label = "Account type", value = "Customer")
            }
        }
        item {
            NoticeBox(
                text = "Notification settings are stored in memory for this demo and reset " +
                    "when the app restarts.",
                background = MaterialTheme.colorScheme.surfaceVariant,
                accent = Amber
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

@Composable
private fun ToggleRow(
    label: String,
    description: String,
    checked: Boolean,
    onCheckedChange: (Boolean) -> Unit
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .padding(vertical = 8.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Column(modifier = Modifier.weight(1f)) {
            Text(
                text = label,
                style = MaterialTheme.typography.bodyLarge,
                color = MaterialTheme.colorScheme.onBackground
            )
            Text(
                text = description,
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        }
        Spacer(modifier = Modifier.width(10.dp))
        Switch(checked = checked, onCheckedChange = onCheckedChange)
    }
}

/** Manual location change, module 6.1. */
@Composable
fun LocationPickerScreen(onBack: () -> Unit) {
    val area by AppStore.locationArea.collectAsState()
    val fromGps by AppStore.locationFromGps.collectAsState()
    val technicians by AppStore.technicians.collectAsState()

    ScreenScaffold(
        title = "Your location",
        subtitle = "Used to rank technicians and suppliers",
        onBack = onBack
    ) {
        item {
            FixCard(accent = Copper) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Icon(
                        imageVector = Icons.Filled.LocationOn,
                        contentDescription = null,
                        tint = Copper
                    )
                    Spacer(modifier = Modifier.width(10.dp))
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = area,
                            style = MaterialTheme.typography.titleMedium,
                            color = MaterialTheme.colorScheme.onBackground
                        )
                        Text(
                            text = if (fromGps) {
                                "Detected automatically"
                            } else {
                                "Set manually"
                            },
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                }
                Spacer(modifier = Modifier.height(12.dp))
                PrimaryButton(
                    text = "Use my current location",
                    onClick = {
                        AppStore.setArea(MockPeople.currentCustomer.city, fromGps = true)
                    },
                    modifier = Modifier.fillMaxWidth()
                )
                Spacer(modifier = Modifier.height(6.dp))
                Text(
                    text = "The live build reads GPS here; the demo resets to the seeded " +
                        "home area.",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
        }
        item {
            SectionHeader(
                title = "Choose an area",
                subtitle = "${technicians.size} technicians across the covered areas"
            )
        }
        items(MockCatalog.areas.size) { index ->
            val option = MockCatalog.areas[index]
            val count = technicians.count { it.area == option }
            SelectableRow(
                title = option,
                subtitle = if (count == 0) {
                    "No technicians listed yet"
                } else {
                    "$count technician${if (count == 1) "" else "s"}"
                },
                selected = option == area,
                onClick = {
                    AppStore.setArea(option, fromGps = false)
                    onBack()
                },
                trailing = {
                    if (option == area) {
                        Pill(
                            text = "Current",
                            background = MaterialTheme.colorScheme.primaryContainer,
                            contentColor = Copper
                        )
                    }
                }
            )
        }
    }
}
