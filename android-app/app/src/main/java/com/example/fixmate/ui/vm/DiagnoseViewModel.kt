package com.example.fixmate.ui.vm

import androidx.lifecycle.ViewModel
import com.example.fixmate.data.AppStore
import com.example.fixmate.data.MockCatalog
import com.example.fixmate.data.MockPeople
import com.example.fixmate.domain.CostEstimate
import com.example.fixmate.domain.EstimateEngine
import com.example.fixmate.domain.RepairRequest
import com.example.fixmate.domain.RequestStatus
import com.example.fixmate.domain.StatusEvent
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow

/**
 * Holds the four-step diagnose flow (module 6.2) and the estimate it produces
 * (module 6.3). The same instance is shared across the wizard screens, so
 * stepping back and forth keeps the user's answers.
 */
data class DiagnoseState(
    val brandId: String? = null,
    val modelId: String? = null,
    val problemId: String? = null,
    val notes: String = "",
    val attachmentCount: Int = 0,
    val area: String = MockPeople.currentCustomer.city,
    val preferredTime: String = "As soon as possible",
    val budgetText: String = "",
    val submittedRequestId: String? = null
) {
    val brandName: String get() = brandId?.let { MockCatalog.brandName(it) } ?: ""
    val modelName: String get() = modelId?.let { MockCatalog.modelName(it) } ?: ""
    val problemName: String get() = problemId?.let { MockCatalog.problemName(it) } ?: ""

    val estimate: CostEstimate?
        get() {
            val problem = problemId?.let { MockCatalog.problem(it) } ?: return null
            return EstimateEngine.estimate(problem, modelId?.let { MockCatalog.model(it) })
        }
}

class DiagnoseViewModel : ViewModel() {

    private val _state = MutableStateFlow(DiagnoseState(area = AppStore.locationArea.value))
    val state: StateFlow<DiagnoseState> = _state.asStateFlow()

    val preferredTimeOptions = listOf(
        "As soon as possible",
        "Today",
        "Today evening",
        "Tomorrow morning",
        "Tomorrow afternoon",
        "This weekend",
        "Any weekday",
        "Flexible"
    )

    fun selectBrand(brandId: String) {
        val current = _state.value
        // Changing brand invalidates the model choice.
        _state.value = if (current.brandId == brandId) {
            current
        } else {
            current.copy(brandId = brandId, modelId = null)
        }
    }

    fun selectModel(modelId: String) {
        _state.value = _state.value.copy(modelId = modelId)
    }

    fun selectProblem(problemId: String) {
        _state.value = _state.value.copy(problemId = problemId)
    }

    fun setNotes(notes: String) {
        _state.value = _state.value.copy(notes = notes)
    }

    fun setArea(area: String) {
        _state.value = _state.value.copy(area = area)
    }

    fun setPreferredTime(time: String) {
        _state.value = _state.value.copy(preferredTime = time)
    }

    fun setBudget(text: String) {
        _state.value = _state.value.copy(budgetText = text.filter { it.isDigit() })
    }

    /** Stands in for the photo/video picker in step 4. */
    fun addAttachment() {
        _state.value = _state.value.copy(attachmentCount = _state.value.attachmentCount + 1)
    }

    fun removeAttachment() {
        val current = _state.value.attachmentCount
        if (current > 0) _state.value = _state.value.copy(attachmentCount = current - 1)
    }

    fun reset() {
        _state.value = DiagnoseState(area = AppStore.locationArea.value)
    }

    /** Creates the repair request described by module 6.7 and returns its id. */
    fun submitRequest(): String? {
        val current = _state.value
        val estimate = current.estimate ?: return null
        val brandId = current.brandId ?: return null
        val modelId = current.modelId ?: return null
        val problemId = current.problemId ?: return null

        val id = AppStore.nextRequestId()
        val request = RepairRequest(
            id = id,
            customerId = MockPeople.currentCustomer.id,
            brandId = brandId,
            modelId = modelId,
            problemId = problemId,
            notes = current.notes,
            attachmentCount = current.attachmentCount,
            area = current.area,
            preferredTime = current.preferredTime,
            budgetCeiling = current.budgetText.toIntOrNull(),
            estimate = estimate,
            status = RequestStatus.OPEN,
            createdAt = "Just now",
            statusHistory = listOf(
                StatusEvent(
                    status = RequestStatus.OPEN,
                    at = "just now",
                    note = "Request sent to nearby technicians"
                )
            )
        )
        AppStore.addRequest(request)
        _state.value = current.copy(submittedRequestId = id)
        return id
    }
}
