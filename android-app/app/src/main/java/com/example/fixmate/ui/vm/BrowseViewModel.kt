package com.example.fixmate.ui.vm

import androidx.lifecycle.ViewModel
import com.example.fixmate.data.AppStore
import com.example.fixmate.domain.PartCategory
import com.example.fixmate.domain.RepairCategory
import com.example.fixmate.domain.SparePart
import com.example.fixmate.domain.Technician
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow

/** Sort options for the technician finder (module 6.5). */
enum class TechnicianSort(val label: String) {
    DISTANCE("Distance"),
    RATING("Rating"),
    PRICE("Price"),
    REPAIRS("Experience")
}

data class TechnicianFilters(
    val query: String = "",
    val sort: TechnicianSort = TechnicianSort.DISTANCE,
    val category: RepairCategory? = null,
    val availableOnly: Boolean = false,
    val verifiedOnly: Boolean = false,
    val maxDistanceKm: Int = 15,
    val minRating: Int = 0
)

data class PartFilters(
    val query: String = "",
    val category: PartCategory? = null,
    val modelId: String? = null,
    val inStockOnly: Boolean = false,
    val sortByPriceAscending: Boolean = true
)

/**
 * Filtering and sorting for the two browse surfaces. Kept in a ViewModel so a
 * user's filters survive navigating into a detail screen and back.
 */
class BrowseViewModel : ViewModel() {

    private val _technicianFilters = MutableStateFlow(TechnicianFilters())
    val technicianFilters: StateFlow<TechnicianFilters> = _technicianFilters.asStateFlow()

    private val _partFilters = MutableStateFlow(PartFilters())
    val partFilters: StateFlow<PartFilters> = _partFilters.asStateFlow()

    private val _mapView = MutableStateFlow(false)
    val mapView: StateFlow<Boolean> = _mapView.asStateFlow()

    fun toggleMapView() {
        _mapView.value = !_mapView.value
    }

    // ------------------------------------------------------------ technicians

    fun setTechnicianQuery(query: String) {
        _technicianFilters.value = _technicianFilters.value.copy(query = query)
    }

    fun setSort(sort: TechnicianSort) {
        _technicianFilters.value = _technicianFilters.value.copy(sort = sort)
    }

    fun setCategory(category: RepairCategory?) {
        _technicianFilters.value = _technicianFilters.value.copy(category = category)
    }

    fun toggleAvailableOnly() {
        val current = _technicianFilters.value
        _technicianFilters.value = current.copy(availableOnly = !current.availableOnly)
    }

    fun toggleVerifiedOnly() {
        val current = _technicianFilters.value
        _technicianFilters.value = current.copy(verifiedOnly = !current.verifiedOnly)
    }

    fun setMaxDistance(km: Int) {
        _technicianFilters.value = _technicianFilters.value.copy(maxDistanceKm = km)
    }

    fun setMinRating(stars: Int) {
        _technicianFilters.value = _technicianFilters.value.copy(minRating = stars)
    }

    fun clearTechnicianFilters() {
        _technicianFilters.value = TechnicianFilters()
    }

    /** Applies the filter set, then the chosen sort. */
    fun applyTechnicianFilters(
        all: List<Technician>,
        filters: TechnicianFilters
    ): List<Technician> {
        val query = filters.query.trim().lowercase()
        val filtered = all.filter { technician ->
            val matchesQuery = query.isEmpty() ||
                technician.shopName.lowercase().contains(query) ||
                technician.name.lowercase().contains(query) ||
                technician.area.lowercase().contains(query) ||
                technician.categories.any { it.label.lowercase().contains(query) }
            val matchesCategory = filters.category == null ||
                technician.categories.contains(filters.category)
            val matchesAvailability = !filters.availableOnly || technician.available
            val matchesVerified = !filters.verifiedOnly || technician.verified
            val matchesDistance = technician.distanceKm <= filters.maxDistanceKm
            val matchesRating = technician.rating >= filters.minRating

            matchesQuery && matchesCategory && matchesAvailability &&
                matchesVerified && matchesDistance && matchesRating
        }
        return when (filters.sort) {
            TechnicianSort.DISTANCE -> filtered.sortedBy { it.distanceKm }
            TechnicianSort.RATING -> filtered.sortedByDescending { it.rating }
            TechnicianSort.PRICE -> filtered.sortedBy { it.serviceChargeLow }
            TechnicianSort.REPAIRS -> filtered.sortedByDescending { it.completedRepairs }
        }
    }

    /** Technicians who can take on a given fault, nearest first. */
    fun techniciansForCategory(category: RepairCategory): List<Technician> =
        AppStore.technicians.value
            .filter { it.categories.contains(category) && it.available }
            .sortedBy { it.distanceKm }

    // ------------------------------------------------------------------ parts

    fun setPartQuery(query: String) {
        _partFilters.value = _partFilters.value.copy(query = query)
    }

    fun setPartCategory(category: PartCategory?) {
        _partFilters.value = _partFilters.value.copy(category = category)
    }

    fun setPartModel(modelId: String?) {
        _partFilters.value = _partFilters.value.copy(modelId = modelId)
    }

    fun togglePartStockOnly() {
        val current = _partFilters.value
        _partFilters.value = current.copy(inStockOnly = !current.inStockOnly)
    }

    fun togglePartPriceSort() {
        val current = _partFilters.value
        _partFilters.value = current.copy(sortByPriceAscending = !current.sortByPriceAscending)
    }

    fun clearPartFilters() {
        _partFilters.value = PartFilters()
    }

    fun applyPartFilters(all: List<SparePart>, filters: PartFilters): List<SparePart> {
        val query = filters.query.trim().lowercase()
        val filtered = all.filter { part ->
            val matchesQuery = query.isEmpty() ||
                part.name.lowercase().contains(query) ||
                part.category.label.lowercase().contains(query) ||
                part.compatibilityNote.lowercase().contains(query)
            val matchesCategory = filters.category == null || part.category == filters.category
            val matchesModel = filters.modelId == null ||
                part.compatibleModelIds.contains(filters.modelId)
            val matchesStock = !filters.inStockOnly || part.inStock
            matchesQuery && matchesCategory && matchesModel && matchesStock
        }
        return if (filters.sortByPriceAscending) {
            filtered.sortedBy { it.price }
        } else {
            filtered.sortedByDescending { it.price }
        }
    }
}
