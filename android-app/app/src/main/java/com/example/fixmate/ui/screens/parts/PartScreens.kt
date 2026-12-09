package com.example.fixmate.ui.screens.parts

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Call
import androidx.compose.material.icons.filled.Favorite
import androidx.compose.material.icons.filled.FavoriteBorder
import androidx.compose.material.icons.filled.Place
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
import com.example.fixmate.data.MockCatalog
import com.example.fixmate.data.MockPeople
import com.example.fixmate.domain.PartCategory
import com.example.fixmate.domain.formatDistance
import com.example.fixmate.domain.formatLkr
import com.example.fixmate.ui.components.CategoryTile
import com.example.fixmate.ui.components.DetailRow
import com.example.fixmate.ui.components.EmptyState
import com.example.fixmate.ui.components.FixCard
import com.example.fixmate.ui.components.LinkButton
import com.example.fixmate.ui.components.NoticeBox
import com.example.fixmate.ui.components.PartCard
import com.example.fixmate.ui.components.Pill
import com.example.fixmate.ui.components.PrimaryButton
import com.example.fixmate.ui.components.RatingRow
import com.example.fixmate.ui.components.ScreenScaffold
import com.example.fixmate.ui.components.SearchField
import com.example.fixmate.ui.components.SecondaryButton
import com.example.fixmate.ui.components.SectionHeader
import com.example.fixmate.ui.components.ThinDivider
import com.example.fixmate.ui.components.VerifiedBadge
import com.example.fixmate.ui.theme.Amber
import com.example.fixmate.ui.theme.Copper
import com.example.fixmate.ui.theme.Teal
import com.example.fixmate.ui.vm.BrowseViewModel

/** Module 6.4 — spare-parts finder. */
@Composable
fun PartsScreen(
    viewModel: BrowseViewModel,
    onPart: (String) -> Unit
) {
    val all by AppStore.parts.collectAsState()
    val filters by viewModel.partFilters.collectAsState()
    var showFilters by remember { mutableStateOf(false) }

    val results = viewModel.applyPartFilters(all, filters)
    val modelOptions = listOf("All models") + MockCatalog.models.map { it.name }

    ScreenScaffold(
        title = "Spare parts",
        subtitle = "${results.size} parts from ${MockPeople.suppliers.size} suppliers"
    ) {
        item {
            SearchField(
                value = filters.query,
                onValueChange = { viewModel.setPartQuery(it) },
                placeholder = "Part name, category or model"
            )
        }
        item {
            Row(verticalAlignment = Alignment.CenterVertically) {
                LinkButton(
                    text = if (showFilters) "Hide filters" else "Filters",
                    onClick = { showFilters = !showFilters }
                )
                LinkButton(
                    text = if (filters.sortByPriceAscending) {
                        "Price: low to high"
                    } else {
                        "Price: high to low"
                    },
                    onClick = { viewModel.togglePartPriceSort() }
                )
            }
        }

        if (showFilters) {
            item {
                FixCard {
                    Text(
                        text = "Compatible model",
                        style = MaterialTheme.typography.labelLarge,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                    Spacer(modifier = Modifier.height(8.dp))
                    com.example.fixmate.ui.components.PickerField(
                        label = "",
                        value = filters.modelId?.let { MockCatalog.modelName(it) }
                            ?: "All models",
                        options = modelOptions,
                        onSelect = { name ->
                            val model = MockCatalog.models.firstOrNull { it.name == name }
                            viewModel.setPartModel(model?.id)
                        }
                    )
                    Spacer(modifier = Modifier.height(10.dp))
                    ThinDivider()
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Text(
                            text = "In stock only",
                            style = MaterialTheme.typography.bodyMedium,
                            color = MaterialTheme.colorScheme.onBackground,
                            modifier = Modifier.weight(1f)
                        )
                        Switch(
                            checked = filters.inStockOnly,
                            onCheckedChange = { viewModel.togglePartStockOnly() }
                        )
                    }
                    SecondaryButton(
                        text = "Clear filters",
                        onClick = { viewModel.clearPartFilters() },
                        modifier = Modifier.fillMaxWidth()
                    )
                }
            }
        }

        // ---------------------------------------------------- categories
        item {
            SectionHeader(
                title = "Categories",
                subtitle = "Every part category FixMate tracks"
            )
        }
        item {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                PartCategory.entries.chunked(2).forEach { row ->
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        row.forEach { category ->
                            val count = all.count { it.category == category }
                            CategoryTile(
                                label = category.label,
                                count = if (count == 1) "1 part" else "$count parts",
                                onClick = {
                                    viewModel.setPartCategory(
                                        if (filters.category == category) null else category
                                    )
                                },
                                accent = if (filters.category == category) Copper else Teal,
                                modifier = Modifier.weight(1f)
                            )
                        }
                        if (row.size == 1) {
                            Spacer(modifier = Modifier.weight(1f))
                        }
                    }
                }
            }
        }
        if (filters.category != null) {
            item {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Pill(
                        text = "Filtered: ${filters.category?.label}",
                        background = MaterialTheme.colorScheme.primaryContainer,
                        contentColor = Copper
                    )
                    LinkButton(
                        text = "Clear",
                        onClick = { viewModel.setPartCategory(null) }
                    )
                }
            }
        }

        // --------------------------------------------------------- list
        item {
            SectionHeader(
                title = "Parts",
                subtitle = "Price, quality and nearest supplier"
            )
        }
        if (results.isEmpty()) {
            item {
                EmptyState(
                    title = "No parts match",
                    message = "Try another category, or clear the model filter.",
                    action = {
                        SecondaryButton(
                            text = "Clear filters",
                            onClick = { viewModel.clearPartFilters() }
                        )
                    }
                )
            }
        }
        items(results.size) { index ->
            val part = results[index]
            PartCard(part = part, onClick = { onPart(part.id) })
        }
        item {
            NoticeBox(
                text = "Part prices are indicative market rates. Confirm with the supplier " +
                    "before travelling, since stock moves quickly.",
                background = MaterialTheme.colorScheme.surfaceVariant,
                accent = Amber
            )
        }
    }
}

/** Part detail with supplier information and compatible models. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun PartDetailScreen(
    partId: String,
    onBack: () -> Unit,
    onTechnicians: () -> Unit
) {
    val parts by AppStore.parts.collectAsState()
    val saved by AppStore.savedParts.collectAsState()
    val part = parts.firstOrNull { it.id == partId }

    if (part == null) {
        ScreenScaffold(title = "Part", onBack = onBack) {
            item {
                EmptyState(
                    title = "Part not found",
                    message = "This listing is no longer available."
                )
            }
        }
        return
    }

    val supplier = MockPeople.supplier(part.supplierId)
    val alternatives = parts.filter {
        it.id != part.id && it.category == part.category &&
            it.compatibleModelIds.any { modelId -> part.compatibleModelIds.contains(modelId) }
    }
    val isSaved = saved.contains(partId)

    ScreenScaffold(
        title = part.category.label,
        subtitle = part.quality.label,
        onBack = onBack,
        actions = {
            IconButton(onClick = { AppStore.toggleSavedPart(partId) }) {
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
                        text = "Find a technician",
                        onClick = onTechnicians,
                        modifier = Modifier.weight(1f)
                    )
                    SecondaryButton(
                        text = "Call supplier",
                        onClick = { },
                        icon = Icons.Filled.Call,
                        modifier = Modifier.weight(1f)
                    )
                }
            }
        }
    ) {
        item {
            FixCard(accent = Copper) {
                Text(
                    text = part.name,
                    style = MaterialTheme.typography.titleLarge,
                    color = MaterialTheme.colorScheme.onBackground
                )
                Spacer(modifier = Modifier.height(6.dp))
                Text(
                    text = formatLkr(part.price),
                    style = MaterialTheme.typography.displaySmall,
                    color = Copper,
                    fontWeight = FontWeight.Bold
                )
                Spacer(modifier = Modifier.height(8.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    Pill(
                        text = if (part.inStock) {
                            "In stock (${part.stockCount})"
                        } else {
                            "Out of stock"
                        },
                        background = if (part.inStock) {
                            MaterialTheme.colorScheme.secondaryContainer
                        } else {
                            MaterialTheme.colorScheme.errorContainer
                        },
                        contentColor = if (part.inStock) {
                            Teal
                        } else {
                            MaterialTheme.colorScheme.error
                        }
                    )
                    Pill(text = part.quality.label)
                    if (part.warrantyMonths > 0) {
                        Pill(
                            text = "${part.warrantyMonths}-month warranty",
                            background = MaterialTheme.colorScheme.surfaceVariant,
                            contentColor = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                }
            }
        }
        item {
            FixCard {
                DetailRow(label = "Category", value = part.category.label)
                DetailRow(label = "Quality / type", value = part.quality.label)
                DetailRow(label = "Price", value = formatLkr(part.price), emphasise = true)
                DetailRow(
                    label = "Availability",
                    value = if (part.inStock) "${part.stockCount} in stock" else "Out of stock"
                )
                DetailRow(
                    label = "Warranty",
                    value = if (part.warrantyMonths > 0) {
                        "${part.warrantyMonths} months"
                    } else {
                        "No warranty"
                    }
                )
                DetailRow(label = "Fitting note", value = part.compatibilityNote)
            }
        }

        // ------------------------------------------------ compatibility
        item {
            SectionHeader(
                title = "Compatible models",
                subtitle = "${part.compatibleModelIds.size} listed"
            )
        }
        item {
            Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                part.compatibleModelIds.chunked(2).forEach { row ->
                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        row.forEach { modelId ->
                            Pill(
                                text = MockCatalog.modelName(modelId),
                                background = MaterialTheme.colorScheme.surfaceVariant,
                                contentColor = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                    }
                }
            }
        }

        // ---------------------------------------------------- supplier
        if (supplier != null) {
            item {
                SectionHeader(title = "Supplier")
            }
            item {
                FixCard {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Column(modifier = Modifier.weight(1f)) {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Text(
                                    text = supplier.name,
                                    style = MaterialTheme.typography.titleMedium,
                                    color = MaterialTheme.colorScheme.onBackground
                                )
                                if (supplier.verified) {
                                    Spacer(modifier = Modifier.width(8.dp))
                                    VerifiedBadge()
                                }
                            }
                            Spacer(modifier = Modifier.height(4.dp))
                            Text(
                                text = "${supplier.area}  ·  ${
                                    formatDistance(supplier.distanceKm)
                                }",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                        RatingRow(
                            rating = supplier.rating,
                            reviewCount = supplier.reviewCount
                        )
                    }
                    Spacer(modifier = Modifier.height(10.dp))
                    ThinDivider()
                    Spacer(modifier = Modifier.height(6.dp))
                    DetailRow(label = "Phone", value = supplier.phone)
                    DetailRow(label = "Working hours", value = supplier.workingHours)
                    Spacer(modifier = Modifier.height(10.dp))
                    SecondaryButton(
                        text = "Navigate to shop",
                        onClick = { },
                        icon = Icons.Filled.Place,
                        modifier = Modifier.fillMaxWidth()
                    )
                }
            }
        }

        // ------------------------------------------------- alternatives
        if (alternatives.isNotEmpty()) {
            item {
                SectionHeader(
                    title = "Alternatives",
                    subtitle = "Same category, compatible with your model"
                )
            }
            items(alternatives.size) { index ->
                PartCard(part = alternatives[index])
            }
        }
    }
}
