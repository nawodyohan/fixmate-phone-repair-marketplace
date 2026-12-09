package com.example.fixmate.ui.components

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.LocationOn
import androidx.compose.material.icons.filled.Place
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Icon
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.example.fixmate.data.MockCatalog
import com.example.fixmate.data.MockPeople
import com.example.fixmate.domain.PartQuality
import com.example.fixmate.domain.Quotation
import com.example.fixmate.domain.RepairRequest
import com.example.fixmate.domain.RequestStatus
import com.example.fixmate.domain.Review
import com.example.fixmate.domain.SparePart
import com.example.fixmate.domain.StatusEvent
import com.example.fixmate.domain.Technician
import com.example.fixmate.domain.formatDistance
import com.example.fixmate.domain.formatLkr
import com.example.fixmate.domain.formatLkrRange
import com.example.fixmate.ui.theme.AlertRed
import com.example.fixmate.ui.theme.Amber
import com.example.fixmate.ui.theme.Copper
import com.example.fixmate.ui.theme.Teal

/** Bordered container every card in the app is built from. */
@Composable
fun FixCard(
    modifier: Modifier = Modifier,
    onClick: (() -> Unit)? = null,
    accent: Color? = null,
    content: @Composable () -> Unit
) {
    val base = Modifier
        .fillMaxWidth()
        .then(if (onClick != null) Modifier.clickable { onClick() } else Modifier)
    Surface(
        modifier = modifier.then(base),
        color = MaterialTheme.colorScheme.surface,
        shape = MaterialTheme.shapes.medium,
        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline)
    ) {
        Column {
            if (accent != null) {
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(3.dp)
                        .background(accent)
                )
            }
            Column(modifier = Modifier.padding(14.dp)) {
                content()
            }
        }
    }
}

/** Technician list card for module 6.5. */
@Composable
fun TechnicianCard(
    technician: Technician,
    modifier: Modifier = Modifier,
    onClick: () -> Unit = {},
    priceLabel: String? = null
) {
    FixCard(modifier = modifier, onClick = onClick) {
        Row(verticalAlignment = Alignment.Top) {
            InitialsAvatar(initials = technician.photoInitials, size = 46)
            Spacer(modifier = Modifier.width(12.dp))
            Column(modifier = Modifier.weight(1f)) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(
                        text = technician.shopName,
                        style = MaterialTheme.typography.titleMedium,
                        color = MaterialTheme.colorScheme.onBackground,
                        modifier = Modifier.weight(1f, fill = false)
                    )
                    if (technician.verified) {
                        Spacer(modifier = Modifier.width(6.dp))
                        Icon(
                            imageVector = Icons.Filled.Check,
                            contentDescription = "Verified",
                            tint = Teal,
                            modifier = Modifier.size(14.dp)
                        )
                    }
                }
                Text(
                    text = technician.name,
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
                Spacer(modifier = Modifier.height(6.dp))
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    RatingRow(rating = technician.rating, reviewCount = technician.reviewCount)
                    Text(
                        text = formatDistance(technician.distanceKm),
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
                Spacer(modifier = Modifier.height(4.dp))
                Text(
                    text = "${technician.completedRepairs} repairs completed  ·  ${technician.area}",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
                Spacer(modifier = Modifier.height(8.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    technician.categories.take(3).forEach { category ->
                        Pill(text = category.label)
                    }
                    if (technician.categories.size > 3) {
                        Pill(
                            text = "+${technician.categories.size - 3}",
                            background = MaterialTheme.colorScheme.surfaceVariant,
                            contentColor = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                }
                Spacer(modifier = Modifier.height(8.dp))
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(
                        text = priceLabel ?: "Service charge ${
                            formatLkrRange(technician.serviceChargeLow, technician.serviceChargeHigh)
                        }",
                        style = MaterialTheme.typography.labelLarge,
                        color = Copper,
                        modifier = Modifier.weight(1f)
                    )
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
    }
}

/** Spare-part card for module 6.4. */
@Composable
fun PartCard(
    part: SparePart,
    modifier: Modifier = Modifier,
    onClick: () -> Unit = {}
) {
    val supplier = MockPeople.supplier(part.supplierId)
    FixCard(modifier = modifier, onClick = onClick) {
        Row(verticalAlignment = Alignment.Top) {
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = part.name,
                    style = MaterialTheme.typography.titleMedium,
                    color = MaterialTheme.colorScheme.onBackground
                )
                Spacer(modifier = Modifier.height(4.dp))
                Text(
                    text = part.compatibilityNote,
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
            Spacer(modifier = Modifier.width(10.dp))
            Column(horizontalAlignment = Alignment.End) {
                Text(
                    text = formatLkr(part.price),
                    style = MaterialTheme.typography.titleMedium,
                    color = Copper,
                    fontWeight = FontWeight.SemiBold
                )
                Spacer(modifier = Modifier.height(4.dp))
                Pill(
                    text = if (part.inStock) "In stock (${part.stockCount})" else "Out of stock",
                    background = if (part.inStock) {
                        MaterialTheme.colorScheme.secondaryContainer
                    } else {
                        MaterialTheme.colorScheme.errorContainer
                    },
                    contentColor = if (part.inStock) Teal else AlertRed
                )
            }
        }
        Spacer(modifier = Modifier.height(10.dp))
        Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            Pill(text = part.category.label)
            Pill(
                text = part.quality.label,
                background = qualityBackground(part.quality),
                contentColor = qualityContent(part.quality)
            )
            if (part.warrantyMonths > 0) {
                Pill(
                    text = "${part.warrantyMonths}-month warranty",
                    background = MaterialTheme.colorScheme.surfaceVariant,
                    contentColor = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
        }
        if (supplier != null) {
            Spacer(modifier = Modifier.height(10.dp))
            ThinDivider()
            Spacer(modifier = Modifier.height(10.dp))
            Row(verticalAlignment = Alignment.CenterVertically) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = supplier.name,
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onBackground
                    )
                    Text(
                        text = "${supplier.area}  ·  ${formatDistance(supplier.distanceKm)}",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
                RatingRow(rating = supplier.rating, reviewCount = supplier.reviewCount)
            }
        }
    }
}

@Composable
private fun qualityBackground(quality: PartQuality): Color = when (quality) {
    PartQuality.ORIGINAL -> MaterialTheme.colorScheme.secondaryContainer
    PartQuality.OEM_PLUS -> MaterialTheme.colorScheme.primaryContainer
    PartQuality.COPY -> MaterialTheme.colorScheme.surfaceVariant
    PartQuality.REFURBISHED -> MaterialTheme.colorScheme.tertiaryContainer
}

@Composable
private fun qualityContent(quality: PartQuality): Color = when (quality) {
    PartQuality.ORIGINAL -> Teal
    PartQuality.OEM_PLUS -> Copper
    PartQuality.COPY -> MaterialTheme.colorScheme.onSurfaceVariant
    PartQuality.REFURBISHED -> Amber
}

/** Colour coding shared by every place a request status is shown. */
@Composable
fun statusColor(status: RequestStatus): Color = when (status) {
    RequestStatus.DRAFT -> MaterialTheme.colorScheme.onSurfaceVariant
    RequestStatus.OPEN -> Amber
    RequestStatus.QUOTED -> Copper
    RequestStatus.ACCEPTED -> Teal
    RequestStatus.IN_PROGRESS -> Teal
    RequestStatus.READY -> Teal
    RequestStatus.COMPLETED -> Teal
    RequestStatus.CANCELLED -> AlertRed
}

@Composable
fun StatusPill(status: RequestStatus, modifier: Modifier = Modifier) {
    val color = statusColor(status)
    Pill(
        text = status.label,
        modifier = modifier,
        background = when (status) {
            RequestStatus.CANCELLED -> MaterialTheme.colorScheme.errorContainer
            RequestStatus.OPEN -> MaterialTheme.colorScheme.tertiaryContainer
            RequestStatus.QUOTED -> MaterialTheme.colorScheme.primaryContainer
            else -> MaterialTheme.colorScheme.secondaryContainer
        },
        contentColor = color
    )
}

/** Repair-request card used in the user dashboard and technician lead list. */
@Composable
fun RequestCard(
    request: RepairRequest,
    modifier: Modifier = Modifier,
    onClick: () -> Unit = {},
    quotationCount: Int = 0,
    showCustomer: Boolean = false,
    customerName: String = ""
) {
    FixCard(modifier = modifier, onClick = onClick, accent = statusColor(request.status)) {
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
        Spacer(modifier = Modifier.height(10.dp))
        Row(verticalAlignment = Alignment.CenterVertically) {
            Icon(
                imageVector = Icons.Filled.LocationOn,
                contentDescription = null,
                tint = MaterialTheme.colorScheme.onSurfaceVariant,
                modifier = Modifier.size(13.dp)
            )
            Spacer(modifier = Modifier.width(4.dp))
            Text(
                text = request.area,
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                modifier = Modifier.weight(1f)
            )
            Text(
                text = request.createdAt,
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        }
        if (showCustomer && customerName.isNotEmpty()) {
            Spacer(modifier = Modifier.height(6.dp))
            Text(
                text = "From $customerName",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        }
        Spacer(modifier = Modifier.height(10.dp))
        ThinDivider()
        Spacer(modifier = Modifier.height(10.dp))
        Row(verticalAlignment = Alignment.CenterVertically) {
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = if (request.agreedPrice != null) "Agreed price" else "Estimate",
                    style = MaterialTheme.typography.labelSmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
                Text(
                    text = if (request.agreedPrice != null) {
                        formatLkr(request.agreedPrice)
                    } else {
                        formatLkrRange(request.estimate.totalLow, request.estimate.totalHigh)
                    },
                    style = MaterialTheme.typography.titleMedium,
                    color = Copper
                )
            }
            if (quotationCount > 0) {
                Pill(
                    text = if (quotationCount == 1) "1 quotation" else "$quotationCount quotations",
                    background = MaterialTheme.colorScheme.primaryContainer,
                    contentColor = Copper
                )
            } else if (request.assignedTechnicianId != null) {
                Text(
                    text = MockPeople.technicianName(request.assignedTechnicianId),
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
        }
    }
}

/** One quotation in the comparison list (module 6.7). */
@Composable
fun QuotationCard(
    quotation: Quotation,
    technician: Technician?,
    modifier: Modifier = Modifier,
    cheapest: Boolean = false,
    bestRated: Boolean = false,
    fastest: Boolean = false,
    onAccept: (() -> Unit)? = null,
    onChat: (() -> Unit)? = null,
    actions: @Composable (() -> Unit)? = null
) {
    FixCard(modifier = modifier, accent = if (cheapest) Teal else null) {
        Row(verticalAlignment = Alignment.Top) {
            InitialsAvatar(initials = technician?.photoInitials ?: "?", size = 40)
            Spacer(modifier = Modifier.width(10.dp))
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = technician?.shopName ?: "Technician",
                    style = MaterialTheme.typography.titleMedium,
                    color = MaterialTheme.colorScheme.onBackground
                )
                if (technician != null) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        RatingRow(rating = technician.rating, reviewCount = technician.reviewCount)
                        Text(
                            text = formatDistance(technician.distanceKm),
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                }
            }
            Column(horizontalAlignment = Alignment.End) {
                Text(
                    text = formatLkrRange(quotation.priceLow, quotation.priceHigh),
                    style = MaterialTheme.typography.titleMedium,
                    color = Copper
                )
                Text(
                    text = quotation.sentAt,
                    style = MaterialTheme.typography.labelSmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
        }
        if (cheapest || bestRated || fastest) {
            Spacer(modifier = Modifier.height(10.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                if (cheapest) {
                    Pill(
                        text = "Lowest price",
                        background = MaterialTheme.colorScheme.secondaryContainer,
                        contentColor = Teal
                    )
                }
                if (bestRated) {
                    Pill(
                        text = "Highest rated",
                        background = MaterialTheme.colorScheme.tertiaryContainer,
                        contentColor = Amber
                    )
                }
                if (fastest) {
                    Pill(
                        text = "Fastest",
                        background = MaterialTheme.colorScheme.primaryContainer,
                        contentColor = Copper
                    )
                }
            }
        }
        Spacer(modifier = Modifier.height(10.dp))
        ThinDivider()
        Spacer(modifier = Modifier.height(8.dp))
        DetailRow(label = "Repair time", value = quotation.repairTimeLabel)
        DetailRow(label = "Parts", value = quotation.partsNote)
        DetailRow(
            label = "Part availability",
            value = if (quotation.partAvailable) "In stock" else "Needs ordering"
        )
        DetailRow(label = "Warranty", value = quotation.warrantyLabel)
        if (quotation.message.isNotEmpty()) {
            Spacer(modifier = Modifier.height(8.dp))
            Surface(
                color = MaterialTheme.colorScheme.background,
                shape = MaterialTheme.shapes.small,
                modifier = Modifier.fillMaxWidth()
            ) {
                Text(
                    text = quotation.message,
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.padding(10.dp)
                )
            }
        }
        if (onAccept != null || onChat != null || actions != null) {
            Spacer(modifier = Modifier.height(12.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                if (onAccept != null) {
                    PrimaryButton(
                        text = "Accept",
                        onClick = onAccept,
                        modifier = Modifier.weight(1f)
                    )
                }
                if (onChat != null) {
                    SecondaryButton(
                        text = "Chat",
                        onClick = onChat,
                        modifier = Modifier.weight(1f)
                    )
                }
                if (actions != null) actions()
            }
        }
    }
}

/** Single customer review (module 6.6). */
@Composable
fun ReviewCard(
    review: Review,
    modifier: Modifier = Modifier,
    showBreakdown: Boolean = false,
    moderation: @Composable (() -> Unit)? = null
) {
    FixCard(modifier = modifier) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Column(modifier = Modifier.weight(1f)) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(
                        text = review.customerName,
                        style = MaterialTheme.typography.titleSmall,
                        color = MaterialTheme.colorScheme.onBackground
                    )
                    if (review.verified) {
                        Spacer(modifier = Modifier.width(6.dp))
                        Pill(
                            text = "Verified customer",
                            background = MaterialTheme.colorScheme.secondaryContainer,
                            contentColor = Teal
                        )
                    }
                }
                Spacer(modifier = Modifier.height(4.dp))
                StarRow(stars = review.stars)
            }
            Text(
                text = review.date,
                style = MaterialTheme.typography.labelSmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        }
        Spacer(modifier = Modifier.height(8.dp))
        Text(
            text = review.comment,
            style = MaterialTheme.typography.bodyMedium,
            color = MaterialTheme.colorScheme.onBackground
        )
        if (showBreakdown) {
            Spacer(modifier = Modifier.height(10.dp))
            ThinDivider()
            Spacer(modifier = Modifier.height(8.dp))
            ScoreLine(label = "Repair quality", score = review.repairQuality)
            ScoreLine(label = "Service quality", score = review.serviceQuality)
            ScoreLine(label = "Price satisfaction", score = review.priceSatisfaction)
            ScoreLine(label = "Time taken", score = review.timeTaken)
        }
        if (moderation != null) {
            Spacer(modifier = Modifier.height(12.dp))
            moderation()
        }
    }
}

@Composable
private fun ScoreLine(label: String, score: Int) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .padding(vertical = 3.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Text(
            text = label,
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            modifier = Modifier.weight(1f)
        )
        StarRow(stars = score, size = 11)
    }
}

/**
 * Stand-in for the Google Maps SDK view described in module 6.5. Technician
 * positions are placed by their coordinates relative to the visible set, so the
 * layout is the same shape the real map will have once the SDK key is wired in.
 */
@Composable
fun MapPlaceholder(
    technicians: List<Technician>,
    modifier: Modifier = Modifier,
    selectedId: String? = null,
    onSelect: (String) -> Unit = {},
    heightDp: Int = 220
) {
    val latitudes = technicians.map { it.location.lat }
    val longitudes = technicians.map { it.location.lng }
    val minLat = latitudes.minOrNull() ?: 0.0
    val maxLat = latitudes.maxOrNull() ?: 1.0
    val minLng = longitudes.minOrNull() ?: 0.0
    val maxLng = longitudes.maxOrNull() ?: 1.0
    val latSpan = if (maxLat - minLat < 0.0001) 1.0 else maxLat - minLat
    val lngSpan = if (maxLng - minLng < 0.0001) 1.0 else maxLng - minLng

    Surface(
        modifier = modifier
            .fillMaxWidth()
            .height(heightDp.dp),
        color = MaterialTheme.colorScheme.surfaceVariant,
        shape = MaterialTheme.shapes.medium,
        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline)
    ) {
        Box(modifier = Modifier.fillMaxWidth()) {
            // Grid lines, so the area reads as a map rather than a blank panel.
            Column(modifier = Modifier.fillMaxWidth()) {
                for (row in 0 until 5) {
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .height((heightDp / 5).dp)
                            .background(
                                if (row % 2 == 0) {
                                    MaterialTheme.colorScheme.surfaceVariant
                                } else {
                                    MaterialTheme.colorScheme.background
                                }
                            )
                    )
                }
            }
            technicians.forEachIndexed { index, technician ->
                val xFraction = ((technician.location.lng - minLng) / lngSpan).toFloat()
                val yFraction = 1f - ((technician.location.lat - minLat) / latSpan).toFloat()
                val xDp = (16 + xFraction * 260).dp
                val yDp = (16 + yFraction * (heightDp - 60)).dp
                val selected = technician.id == selectedId
                Column(
                    modifier = Modifier
                        .offset(x = xDp, y = yDp)
                        .clickable { onSelect(technician.id) },
                    horizontalAlignment = Alignment.CenterHorizontally
                ) {
                    Box(
                        modifier = Modifier
                            .size(if (selected) 30.dp else 24.dp)
                            .background(
                                if (selected) Copper else Teal,
                                CircleShape
                            ),
                        contentAlignment = Alignment.Center
                    ) {
                        Icon(
                            imageVector = Icons.Filled.Place,
                            contentDescription = technician.shopName,
                            tint = MaterialTheme.colorScheme.surface,
                            modifier = Modifier.size(if (selected) 18.dp else 14.dp)
                        )
                    }
                    if (selected) {
                        Spacer(modifier = Modifier.height(2.dp))
                        Pill(
                            text = technician.shopName,
                            background = MaterialTheme.colorScheme.surface,
                            contentColor = MaterialTheme.colorScheme.onBackground
                        )
                    } else {
                        Text(
                            text = "${index + 1}",
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                }
            }
            Surface(
                modifier = Modifier
                    .align(Alignment.BottomStart)
                    .padding(8.dp),
                color = MaterialTheme.colorScheme.surface,
                shape = MaterialTheme.shapes.extraSmall
            ) {
                Text(
                    text = "Map preview · Google Maps SDK slots in here",
                    style = MaterialTheme.typography.labelSmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp)
                )
            }
        }
    }
}

/** Vertical status timeline for a repair (module 6.9 / 6.10). */
@Composable
fun StatusTimeline(
    events: List<StatusEvent>,
    modifier: Modifier = Modifier
) {
    Column(modifier = modifier.fillMaxWidth()) {
        events.forEachIndexed { index, event ->
            val last = index == events.lastIndex
            Row(modifier = Modifier.fillMaxWidth()) {
                Column(
                    horizontalAlignment = Alignment.CenterHorizontally,
                    modifier = Modifier.width(24.dp)
                ) {
                    Box(
                        modifier = Modifier
                            .size(11.dp)
                            .background(statusColor(event.status), CircleShape)
                    )
                    if (!last) {
                        Box(
                            modifier = Modifier
                                .width(2.dp)
                                .height(46.dp)
                                .background(MaterialTheme.colorScheme.outlineVariant)
                        )
                    }
                }
                Spacer(modifier = Modifier.width(10.dp))
                Column(modifier = Modifier.weight(1f).padding(bottom = if (last) 0.dp else 10.dp)) {
                    Text(
                        text = event.status.label,
                        style = MaterialTheme.typography.titleSmall,
                        color = MaterialTheme.colorScheme.onBackground
                    )
                    Text(
                        text = event.at,
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                    if (event.note.isNotEmpty()) {
                        Spacer(modifier = Modifier.height(2.dp))
                        Text(
                            text = event.note,
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                }
            }
        }
    }
}
