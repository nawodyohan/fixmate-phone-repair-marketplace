package com.example.fixmate.ui.screens.diagnose

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.Clear
import androidx.compose.material.icons.filled.Send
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
import com.example.fixmate.data.MockParts
import com.example.fixmate.domain.CostEstimate
import com.example.fixmate.domain.EstimateEngine
import com.example.fixmate.domain.Technician
import com.example.fixmate.domain.formatLkr
import com.example.fixmate.domain.formatLkrRange
import com.example.fixmate.ui.components.DetailRow
import com.example.fixmate.ui.components.EmptyState
import com.example.fixmate.ui.components.FixCard
import com.example.fixmate.ui.components.LabelledField
import com.example.fixmate.ui.components.LinkButton
import com.example.fixmate.ui.components.NoticeBox
import com.example.fixmate.ui.components.PickerField
import com.example.fixmate.ui.components.Pill
import com.example.fixmate.ui.components.PrimaryButton
import com.example.fixmate.ui.components.ScreenScaffold
import com.example.fixmate.ui.components.SecondaryButton
import com.example.fixmate.ui.components.SectionHeader
import com.example.fixmate.ui.components.SelectableRow
import com.example.fixmate.ui.components.TechnicianCard
import com.example.fixmate.ui.components.ThinDivider
import com.example.fixmate.ui.theme.Amber
import com.example.fixmate.ui.theme.Copper
import com.example.fixmate.ui.theme.Teal
import com.example.fixmate.ui.vm.DiagnoseViewModel

/** Four-dot progress indicator across the wizard. */
@Composable
private fun StepProgress(step: Int, modifier: Modifier = Modifier) {
    Row(
        modifier = modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.spacedBy(6.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        for (index in 1..4) {
            Box(
                modifier = Modifier
                    .weight(1f)
                    .height(4.dp)
                    .background(
                        color = if (index <= step) Copper else MaterialTheme.colorScheme.outlineVariant,
                        shape = RoundedCornerShape(2.dp)
                    )
            )
        }
        Spacer(modifier = Modifier.width(8.dp))
        Text(
            text = "Step $step of 4",
            style = MaterialTheme.typography.labelSmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant
        )
    }
}

/** Sticky bottom action used by every wizard step. */
@Composable
private fun WizardBottomBar(
    label: String,
    enabled: Boolean,
    onClick: () -> Unit,
    helper: String? = null
) {
    Surface(color = MaterialTheme.colorScheme.surface) {
        Column(modifier = Modifier.padding(16.dp)) {
            if (helper != null) {
                Text(
                    text = helper,
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
                Spacer(modifier = Modifier.height(8.dp))
            }
            PrimaryButton(
                text = label,
                onClick = onClick,
                enabled = enabled,
                modifier = Modifier.fillMaxWidth()
            )
        }
    }
}

/** Step 1 — select brand. */
@Composable
fun DiagnoseBrandScreen(
    viewModel: DiagnoseViewModel,
    onNext: () -> Unit,
    onBack: () -> Unit
) {
    val state by viewModel.state.collectAsState()

    ScreenScaffold(
        title = "Select brand",
        subtitle = "Which phone needs repair?",
        onBack = onBack,
        bottomBar = {
            WizardBottomBar(
                label = "Continue",
                enabled = state.brandId != null,
                onClick = onNext,
                helper = state.brandId?.let { "Selected: ${MockCatalog.brandName(it)}" }
            )
        }
    ) {
        item { StepProgress(step = 1) }
        items(MockCatalog.brands.size) { index ->
            val brand = MockCatalog.brands[index]
            val count = MockCatalog.modelsForBrand(brand.id).size
            SelectableRow(
                title = brand.name,
                subtitle = if (brand.id == "other") {
                    "Model not in the list"
                } else {
                    "$count models"
                },
                selected = state.brandId == brand.id,
                onClick = {
                    viewModel.selectBrand(brand.id)
                    onNext()
                },
                trailing = {
                    if (state.brandId == brand.id) {
                        Icon(
                            imageVector = Icons.Filled.Check,
                            contentDescription = null,
                            tint = Copper
                        )
                    }
                }
            )
        }
    }
}

/** Step 2 — select model, filtered by the chosen brand. */
@Composable
fun DiagnoseModelScreen(
    viewModel: DiagnoseViewModel,
    onNext: () -> Unit,
    onBack: () -> Unit
) {
    val state by viewModel.state.collectAsState()
    val models = state.brandId?.let { MockCatalog.modelsForBrand(it) } ?: emptyList()

    ScreenScaffold(
        title = "Select model",
        subtitle = state.brandName,
        onBack = onBack,
        bottomBar = {
            WizardBottomBar(
                label = "Continue",
                enabled = state.modelId != null,
                onClick = onNext,
                helper = state.modelId?.let { "Selected: ${MockCatalog.modelName(it)}" }
            )
        }
    ) {
        item { StepProgress(step = 2) }
        if (models.isEmpty()) {
            item {
                EmptyState(
                    title = "No models listed",
                    message = "Go back and pick a brand first."
                )
            }
        }
        items(models.size) { index ->
            val model = models[index]
            SelectableRow(
                title = model.name,
                subtitle = "${model.year}  ·  ${model.tier.name.lowercase()} tier",
                selected = state.modelId == model.id,
                onClick = {
                    viewModel.selectModel(model.id)
                    onNext()
                },
                trailing = {
                    if (state.modelId == model.id) {
                        Icon(
                            imageVector = Icons.Filled.Check,
                            contentDescription = null,
                            tint = Copper
                        )
                    }
                }
            )
        }
        item {
            NoticeBox(
                text = "Part prices differ by model, so picking the exact model gives a " +
                    "much closer estimate.",
                background = MaterialTheme.colorScheme.surfaceVariant,
                accent = Teal
            )
        }
    }
}

/** Step 3 — select the fault. */
@Composable
fun DiagnoseProblemScreen(
    viewModel: DiagnoseViewModel,
    onNext: () -> Unit,
    onBack: () -> Unit
) {
    val state by viewModel.state.collectAsState()
    val model = state.modelId?.let { MockCatalog.model(it) }

    ScreenScaffold(
        title = "What is the problem?",
        subtitle = "${state.brandName} ${state.modelName}",
        onBack = onBack,
        bottomBar = {
            WizardBottomBar(
                label = "Continue",
                enabled = state.problemId != null,
                onClick = onNext,
                helper = state.problemId?.let { id ->
                    val problem = MockCatalog.problem(id)
                    val estimate = problem?.let { EstimateEngine.estimate(it, model) }
                    if (estimate == null) {
                        null
                    } else {
                        "Estimated ${formatLkrRange(estimate.totalLow, estimate.totalHigh)}"
                    }
                }
            )
        }
    ) {
        item { StepProgress(step = 3) }
        items(MockCatalog.problems.size) { index ->
            val problem = MockCatalog.problems[index]
            val estimate = EstimateEngine.estimate(problem, model)
            SelectableRow(
                title = problem.name,
                subtitle = problem.description,
                selected = state.problemId == problem.id,
                onClick = {
                    viewModel.selectProblem(problem.id)
                    onNext()
                },
                trailing = {
                    Column(horizontalAlignment = Alignment.End) {
                        Text(
                            text = formatLkrRange(estimate.totalLow, estimate.totalHigh),
                            style = MaterialTheme.typography.labelMedium,
                            color = Copper
                        )
                        Text(
                            text = estimate.timeLabel,
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                }
            )
        }
    }
}

/** Step 4 — photos, notes, location, preferred time and budget. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun DiagnoseDetailsScreen(
    viewModel: DiagnoseViewModel,
    onNext: () -> Unit,
    onBack: () -> Unit
) {
    val state by viewModel.state.collectAsState()

    ScreenScaffold(
        title = "Add details",
        subtitle = "Optional, but it makes quotations more accurate",
        onBack = onBack,
        bottomBar = {
            WizardBottomBar(
                label = "See my estimate",
                enabled = true,
                onClick = onNext
            )
        }
    ) {
        item { StepProgress(step = 4) }
        item {
            FixCard {
                Text(
                    text = "${state.brandName} ${state.modelName}",
                    style = MaterialTheme.typography.titleMedium,
                    color = MaterialTheme.colorScheme.onBackground
                )
                Spacer(modifier = Modifier.height(2.dp))
                Text(
                    text = state.problemName,
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
        }

        // ------------------------------------------------ photo / video
        item {
            SectionHeader(
                title = "Photos or video",
                subtitle = "Helps technicians quote accurately"
            )
        }
        item {
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                repeat(state.attachmentCount) { index ->
                    Surface(
                        color = MaterialTheme.colorScheme.secondaryContainer,
                        shape = MaterialTheme.shapes.small,
                        modifier = Modifier.size(72.dp)
                    ) {
                        Box(contentAlignment = Alignment.Center) {
                            Text(
                                text = "Photo ${index + 1}",
                                style = MaterialTheme.typography.labelSmall,
                                color = Teal
                            )
                        }
                    }
                }
                Surface(
                    color = MaterialTheme.colorScheme.surface,
                    shape = MaterialTheme.shapes.small,
                    border = androidx.compose.foundation.BorderStroke(
                        1.dp,
                        MaterialTheme.colorScheme.outline
                    ),
                    modifier = Modifier.size(72.dp),
                    onClick = { viewModel.addAttachment() }
                ) {
                    Box(contentAlignment = Alignment.Center) {
                        Icon(
                            imageVector = Icons.Filled.Add,
                            contentDescription = "Add photo",
                            tint = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                }
            }
        }
        if (state.attachmentCount > 0) {
            item {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Pill(
                        text = "${state.attachmentCount} attached",
                        background = MaterialTheme.colorScheme.secondaryContainer,
                        contentColor = Teal
                    )
                    LinkButton(
                        text = "Remove last",
                        onClick = { viewModel.removeAttachment() },
                        color = MaterialTheme.colorScheme.error
                    )
                }
            }
        }
        item {
            NoticeBox(
                text = "The demo build records how many files you attached but does not " +
                    "store the media itself.",
                background = MaterialTheme.colorScheme.surfaceVariant,
                accent = Amber
            )
        }

        // ------------------------------------------------------- notes
        item {
            LabelledField(
                label = "Describe the problem",
                value = state.notes,
                onValueChange = { viewModel.setNotes(it) },
                placeholder = "When did it start? Any drop, water or charger involved?",
                singleLine = false,
                minLines = 3
            )
        }
        item {
            PickerField(
                label = "Your area",
                value = state.area,
                options = MockCatalog.areas,
                onSelect = { viewModel.setArea(it) }
            )
        }
        item {
            PickerField(
                label = "Preferred repair time",
                value = state.preferredTime,
                options = viewModel.preferredTimeOptions,
                onSelect = { viewModel.setPreferredTime(it) }
            )
        }
        item {
            LabelledField(
                label = "Budget ceiling (optional)",
                value = state.budgetText,
                onValueChange = { viewModel.setBudget(it) },
                placeholder = "e.g. 20000",
                numeric = true,
                supportingText = "Technicians see this and will not waste your time with " +
                    "quotations far above it."
            )
        }
    }
}

/** The estimate itself (module 6.3), plus the matching technicians and parts. */
@Composable
fun DiagnoseEstimateScreen(
    viewModel: DiagnoseViewModel,
    onBack: () -> Unit,
    onTechnician: (String) -> Unit,
    onRequestSent: (String) -> Unit,
    onFindParts: () -> Unit
) {
    val state by viewModel.state.collectAsState()
    val technicians by AppStore.technicians.collectAsState()
    val estimate = state.estimate
    val problem = state.problemId?.let { MockCatalog.problem(it) }
    val matching = if (problem == null) {
        emptyList()
    } else {
        technicians
            .filter { it.categories.contains(problem.category) }
            .sortedWith(compareBy<Technician>({ !it.available }, { it.distanceKm }))
            .take(4)
    }
    val compatibleParts = state.modelId?.let { MockParts.partsForModel(it) } ?: emptyList()

    ScreenScaffold(
        title = "Your estimate",
        subtitle = "${state.brandName} ${state.modelName}",
        onBack = onBack,
        bottomBar = {
            Surface(color = MaterialTheme.colorScheme.surface) {
                Column(modifier = Modifier.padding(16.dp)) {
                    PrimaryButton(
                        text = "Send repair request",
                        onClick = {
                            val id = viewModel.submitRequest()
                            if (id != null) onRequestSent(id)
                        },
                        icon = Icons.Filled.Send,
                        modifier = Modifier.fillMaxWidth()
                    )
                    Spacer(modifier = Modifier.height(8.dp))
                    Text(
                        text = "Nearby technicians will respond with their own quotations.",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }
        }
    ) {
        if (estimate == null || problem == null) {
            item {
                EmptyState(
                    title = "Nothing to estimate yet",
                    message = "Go back and choose a brand, model and problem."
                )
            }
            return@ScreenScaffold
        }

        // -------------------------------------------------- the estimate
        item {
            FixCard(accent = Copper) {
                Text(
                    text = problem.name,
                    style = MaterialTheme.typography.titleMedium,
                    color = MaterialTheme.colorScheme.onBackground
                )
                Spacer(modifier = Modifier.height(12.dp))
                Text(
                    text = "Estimated total",
                    style = MaterialTheme.typography.labelMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
                Text(
                    text = formatLkrRange(estimate.totalLow, estimate.totalHigh),
                    style = MaterialTheme.typography.displaySmall,
                    color = Copper,
                    fontWeight = FontWeight.Bold
                )
                Spacer(modifier = Modifier.height(6.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    Pill(
                        text = estimate.timeLabel,
                        background = MaterialTheme.colorScheme.secondaryContainer,
                        contentColor = Teal
                    )
                    Pill(
                        text = EstimateEngine.confidenceLabel(problem),
                        background = MaterialTheme.colorScheme.tertiaryContainer,
                        contentColor = Amber
                    )
                }
                Spacer(modifier = Modifier.height(14.dp))
                ThinDivider()
                Spacer(modifier = Modifier.height(10.dp))
                if (estimate.needsPart) {
                    DetailRow(
                        label = "Spare part",
                        value = formatLkrRange(estimate.partLow, estimate.partHigh)
                    )
                } else {
                    DetailRow(label = "Spare part", value = "Not required")
                }
                DetailRow(label = "Labour / service charge", value = formatLkr(estimate.labour))
                DetailRow(
                    label = "Estimated total",
                    value = formatLkrRange(estimate.totalLow, estimate.totalHigh),
                    emphasise = true
                )
                DetailRow(label = "Repair time", value = estimate.timeLabel)
            }
        }
        item {
            NoticeBox(
                title = "Please note",
                text = CostEstimate.DISCLAIMER
            )
        }

        // ------------------------------------------- matching technicians
        item {
            SectionHeader(
                title = "Technicians for this repair",
                subtitle = "${matching.size} nearby can handle ${problem.category.label.lowercase()}"
            )
        }
        items(matching.size) { index ->
            val technician = matching[index]
            TechnicianCard(
                technician = technician,
                onClick = { onTechnician(technician.id) }
            )
        }

        // -------------------------------------------------------- parts
        if (estimate.needsPart && compatibleParts.isNotEmpty()) {
            item {
                SectionHeader(
                    title = "Parts available nearby",
                    subtitle = "${compatibleParts.size} listed for ${state.modelName}",
                    trailing = { LinkButton(text = "Browse", onClick = onFindParts) }
                )
            }
            item {
                FixCard(onClick = onFindParts) {
                    compatibleParts.take(3).forEach { part ->
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(vertical = 5.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text(
                                    text = part.name,
                                    style = MaterialTheme.typography.bodyMedium,
                                    color = MaterialTheme.colorScheme.onBackground
                                )
                                Text(
                                    text = part.quality.label,
                                    style = MaterialTheme.typography.labelSmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                )
                            }
                            Text(
                                text = formatLkr(part.price),
                                style = MaterialTheme.typography.labelLarge,
                                color = Copper
                            )
                        }
                    }
                }
            }
        }

        // ------------------------------------------------- what happens next
        item {
            SectionHeader(title = "What happens next")
        }
        item {
            FixCard {
                NextStep(
                    number = "1",
                    text = "Your request goes to verified technicians nearby who handle " +
                        "${problem.category.label.lowercase()} repairs."
                )
                NextStep(
                    number = "2",
                    text = "They reply with a quotation, repair time, parts and availability."
                )
                NextStep(
                    number = "3",
                    text = "You compare the quotations side by side and pick one."
                )
                NextStep(
                    number = "4",
                    text = "After the repair you rate the technician so others can judge too.",
                    last = true
                )
            }
        }
        item {
            SecondaryButton(
                text = "Start over",
                onClick = {
                    viewModel.reset()
                    onBack()
                },
                icon = Icons.Filled.Clear,
                modifier = Modifier.fillMaxWidth()
            )
        }
    }
}

@Composable
private fun NextStep(number: String, text: String, last: Boolean = false) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .padding(bottom = if (last) 0.dp else 10.dp)
    ) {
        Surface(
            color = MaterialTheme.colorScheme.primaryContainer,
            shape = RoundedCornerShape(50),
            modifier = Modifier.size(22.dp)
        ) {
            Box(contentAlignment = Alignment.Center) {
                Text(
                    text = number,
                    style = MaterialTheme.typography.labelSmall,
                    color = Copper,
                    fontWeight = FontWeight.Bold
                )
            }
        }
        Spacer(modifier = Modifier.width(10.dp))
        Text(
            text = text,
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            modifier = Modifier.weight(1f)
        )
    }
}
