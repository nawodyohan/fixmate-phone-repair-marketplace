package com.example.fixmate.ui.screens.home

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Build
import androidx.compose.material.icons.filled.Email
import androidx.compose.material.icons.filled.LocationOn
import androidx.compose.material.icons.filled.Place
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.Star
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.example.fixmate.data.AppStore
import com.example.fixmate.data.MockCatalog
import com.example.fixmate.domain.RequestStatus
import com.example.fixmate.domain.formatLkrRange
import com.example.fixmate.ui.components.EmptyState
import com.example.fixmate.ui.components.FixCard
import com.example.fixmate.ui.components.LinkButton
import com.example.fixmate.ui.components.Pill
import com.example.fixmate.ui.components.PrimaryButton
import com.example.fixmate.ui.components.QuickActionTile
import com.example.fixmate.ui.components.RequestCard
import com.example.fixmate.ui.components.SectionHeader
import com.example.fixmate.ui.components.TechnicianCard
import com.example.fixmate.ui.theme.Amber
import com.example.fixmate.ui.theme.Copper
import com.example.fixmate.ui.theme.Ink
import com.example.fixmate.ui.theme.Teal

/**
 * Home screen described in section 7: the "What's wrong with your phone?"
 * prompt, the five quick actions, nearby technicians and anything in flight.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun HomeScreen(
    onDiagnose: () -> Unit,
    onFindTechnician: () -> Unit,
    onFindParts: () -> Unit,
    onOpenRequests: () -> Unit,
    onOpenChats: () -> Unit,
    onTechnician: (String) -> Unit,
    onRequest: (String) -> Unit,
    onRate: (String) -> Unit,
    onChangeLocation: () -> Unit
) {
    val session by AppStore.session.collectAsState()
    val area by AppStore.locationArea.collectAsState()
    val fromGps by AppStore.locationFromGps.collectAsState()
    val technicians by AppStore.technicians.collectAsState()
    val requests by AppStore.requests.collectAsState()
    val threads by AppStore.threads.collectAsState()

    val myRequests = requests.filter { it.customerId == (session?.id ?: "") }
    val active = myRequests.filter {
        it.status == RequestStatus.OPEN || it.status == RequestStatus.QUOTED ||
            it.status == RequestStatus.ACCEPTED || it.status == RequestStatus.IN_PROGRESS ||
            it.status == RequestStatus.READY
    }
    val awaitingRating = myRequests.filter {
        it.status == RequestStatus.COMPLETED && !it.rated
    }
    val nearby = technicians.sortedBy { it.distanceKm }.take(3)
    val unread = threads.sumOf { it.unread }

    LazyColumn(
        modifier = Modifier.fillMaxWidth(),
        contentPadding = androidx.compose.foundation.layout.PaddingValues(
            start = 16.dp, end = 16.dp, top = 16.dp, bottom = 28.dp
        ),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        // ---------------------------------------------------- location bar
        item {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = "Hello, ${session?.name?.substringBefore(' ') ?: "there"}",
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        modifier = Modifier.clickable { onChangeLocation() }
                    ) {
                        Icon(
                            imageVector = Icons.Filled.LocationOn,
                            contentDescription = null,
                            tint = Copper,
                            modifier = Modifier.size(15.dp)
                        )
                        Spacer(modifier = Modifier.width(4.dp))
                        Text(
                            text = area,
                            style = MaterialTheme.typography.titleSmall,
                            color = MaterialTheme.colorScheme.onBackground
                        )
                        Spacer(modifier = Modifier.width(6.dp))
                        Text(
                            text = "Change",
                            style = MaterialTheme.typography.labelSmall,
                            color = Copper
                        )
                    }
                }
                if (unread > 0) {
                    Surface(
                        color = MaterialTheme.colorScheme.primaryContainer,
                        shape = RoundedCornerShape(50),
                        onClick = onOpenChats
                    ) {
                        Row(
                            modifier = Modifier.padding(horizontal = 12.dp, vertical = 7.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Icon(
                                imageVector = Icons.Filled.Email,
                                contentDescription = null,
                                tint = Copper,
                                modifier = Modifier.size(14.dp)
                            )
                            Spacer(modifier = Modifier.width(5.dp))
                            Text(
                                text = "$unread new",
                                style = MaterialTheme.typography.labelMedium,
                                color = Copper
                            )
                        }
                    }
                }
            }
        }

        // ------------------------------------------------------- hero card
        item {
            Surface(
                modifier = Modifier.fillMaxWidth(),
                color = Ink,
                shape = MaterialTheme.shapes.large
            ) {
                Column(modifier = Modifier.padding(20.dp)) {
                    Text(
                        text = "What's wrong with your phone?",
                        style = MaterialTheme.typography.headlineSmall,
                        color = MaterialTheme.colorScheme.inverseOnSurface,
                        fontWeight = FontWeight.Bold
                    )
                    Spacer(modifier = Modifier.height(8.dp))
                    Text(
                        text = "Tell us the brand, model and fault. You will see an " +
                            "estimated repair cost before contacting any technician.",
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.inverseOnSurface
                    )
                    Spacer(modifier = Modifier.height(16.dp))
                    PrimaryButton(
                        text = "Diagnose my phone",
                        onClick = onDiagnose,
                        icon = Icons.Filled.Build,
                        modifier = Modifier.fillMaxWidth()
                    )
                    Spacer(modifier = Modifier.height(10.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(16.dp)) {
                        HeroStat(value = "${technicians.size}", label = "technicians nearby")
                        HeroStat(value = "${MockCatalog.problems.size}", label = "faults covered")
                        HeroStat(value = "LKR", label = "transparent pricing")
                    }
                }
            }
        }

        // ------------------------------------------------- awaiting rating
        if (awaitingRating.isNotEmpty()) {
            item {
                val request = awaitingRating.first()
                FixCard(accent = Amber) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(
                            imageVector = Icons.Filled.Star,
                            contentDescription = null,
                            tint = Amber
                        )
                        Spacer(modifier = Modifier.width(10.dp))
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = "Rate your last repair",
                                style = MaterialTheme.typography.titleSmall,
                                color = MaterialTheme.colorScheme.onBackground
                            )
                            Text(
                                text = MockCatalog.problemName(request.problemId) +
                                    " · " + MockCatalog.modelName(request.modelId),
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                        LinkButton(text = "Rate", onClick = { onRate(request.id) })
                    }
                }
            }
        }

        // ---------------------------------------------------- quick actions
        item {
            SectionHeader(
                title = "Quick actions",
                subtitle = "Everything FixMate does, one tap away"
            )
        }
        item {
            Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                QuickActionTile(
                    title = "Find a technician",
                    subtitle = "Nearby, rated, verified",
                    icon = Icons.Filled.Place,
                    accent = Teal,
                    onClick = onFindTechnician,
                    modifier = Modifier.weight(1f)
                )
                QuickActionTile(
                    title = "Check repair cost",
                    subtitle = "Instant estimate",
                    icon = Icons.Filled.Build,
                    accent = Copper,
                    onClick = onDiagnose,
                    modifier = Modifier.weight(1f)
                )
            }
        }
        item {
            Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                QuickActionTile(
                    title = "Find spare parts",
                    subtitle = "Price and availability",
                    icon = Icons.Filled.Search,
                    accent = Amber,
                    onClick = onFindParts,
                    modifier = Modifier.weight(1f)
                )
                QuickActionTile(
                    title = "Nearby repair shops",
                    subtitle = "Map and list view",
                    icon = Icons.Filled.LocationOn,
                    accent = Ink,
                    onClick = onFindTechnician,
                    modifier = Modifier.weight(1f)
                )
            }
        }

        // -------------------------------------------------- active repairs
        item {
            SectionHeader(
                title = "Your repairs",
                subtitle = if (active.isEmpty()) {
                    "Nothing in progress"
                } else {
                    "${active.size} in progress"
                },
                trailing = {
                    LinkButton(text = "See all", onClick = onOpenRequests)
                }
            )
        }
        if (active.isEmpty()) {
            item {
                EmptyState(
                    title = "No active repairs",
                    message = "Start with a diagnosis and we will send your request to " +
                        "nearby technicians for quotations.",
                    action = {
                        PrimaryButton(text = "Diagnose my phone", onClick = onDiagnose)
                    }
                )
            }
        } else {
            items(active.take(2).size) { index ->
                val request = active[index]
                RequestCard(
                    request = request,
                    onClick = { onRequest(request.id) },
                    quotationCount = AppStore.quotationsForRequest(request.id).size
                )
            }
        }

        // ------------------------------------------------ nearby technicians
        item {
            SectionHeader(
                title = "Technicians near you",
                subtitle = area,
                trailing = {
                    LinkButton(text = "See all", onClick = onFindTechnician)
                }
            )
        }
        items(nearby.size) { index ->
            val technician = nearby[index]
            TechnicianCard(
                technician = technician,
                onClick = { onTechnician(technician.id) }
            )
        }

        // ------------------------------------------------- popular problems
        item {
            SectionHeader(
                title = "Common faults",
                subtitle = "Typical cost for a mid-range handset"
            )
        }
        items(4) { index ->
            val problem = MockCatalog.problems[index]
            val estimate = com.example.fixmate.domain.EstimateEngine.estimate(problem, null)
            FixCard(onClick = onDiagnose) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = problem.name,
                            style = MaterialTheme.typography.titleSmall,
                            color = MaterialTheme.colorScheme.onBackground
                        )
                        Spacer(modifier = Modifier.height(2.dp))
                        Text(
                            text = estimate.timeLabel,
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                    Text(
                        text = formatLkrRange(estimate.totalLow, estimate.totalHigh),
                        style = MaterialTheme.typography.titleSmall,
                        color = Copper
                    )
                }
            }
        }

        // ------------------------------------------------------ gps notice
        item {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Pill(
                    text = if (fromGps) "Location from GPS" else "Location set manually",
                    background = MaterialTheme.colorScheme.surfaceVariant,
                    contentColor = MaterialTheme.colorScheme.onSurfaceVariant
                )
                Spacer(modifier = Modifier.width(8.dp))
                LinkButton(text = "Change area", onClick = onChangeLocation)
            }
        }
    }
}

@Composable
private fun HeroStat(value: String, label: String) {
    Column {
        Text(
            text = value,
            style = MaterialTheme.typography.titleMedium,
            color = Copper,
            fontWeight = FontWeight.Bold
        )
        Text(
            text = label,
            style = MaterialTheme.typography.labelSmall,
            color = MaterialTheme.colorScheme.inverseOnSurface
        )
    }
}
