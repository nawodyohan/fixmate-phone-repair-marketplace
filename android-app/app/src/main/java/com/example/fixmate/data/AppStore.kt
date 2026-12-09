package com.example.fixmate.data

import com.example.fixmate.domain.ChatMessage
import com.example.fixmate.domain.ChatThread
import com.example.fixmate.domain.CostRange
import com.example.fixmate.domain.Quotation
import com.example.fixmate.domain.QuotationStatus
import com.example.fixmate.domain.RepairRequest
import com.example.fixmate.domain.Report
import com.example.fixmate.domain.RequestStatus
import com.example.fixmate.domain.Review
import com.example.fixmate.domain.SparePart
import com.example.fixmate.domain.StatusEvent
import com.example.fixmate.domain.Technician
import com.example.fixmate.domain.TechnicianService
import com.example.fixmate.domain.User
import com.example.fixmate.domain.UserRole
import com.example.fixmate.domain.formatLkr
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow

/**
 * Single in-memory source of truth for the demo build.
 *
 * The concept document puts a REST API or Firebase behind the app in a later
 * phase; this object is the seam where that goes. Screens never touch the mock
 * objects directly for mutable data — they observe these flows, so swapping the
 * body of each function for a network call leaves the UI untouched.
 *
 * State lives for the lifetime of the process and is not persisted.
 */
object AppStore {

    // ---------------------------------------------------------------- session

    private val _session = MutableStateFlow<User?>(null)
    val session: StateFlow<User?> = _session.asStateFlow()

    private val _locationArea = MutableStateFlow(MockPeople.currentCustomer.city)
    val locationArea: StateFlow<String> = _locationArea.asStateFlow()

    /** True when the location came from (simulated) GPS rather than a manual pick. */
    private val _locationFromGps = MutableStateFlow(true)
    val locationFromGps: StateFlow<Boolean> = _locationFromGps.asStateFlow()

    fun signIn(role: UserRole) {
        _session.value = when (role) {
            UserRole.CUSTOMER -> MockPeople.currentCustomer
            UserRole.TECHNICIAN -> MockPeople.currentTechnicianUser
            UserRole.ADMIN -> MockPeople.currentAdminUser
        }
    }

    fun signOut() {
        _session.value = null
    }

    fun updateProfile(name: String, phone: String, city: String) {
        val current = _session.value ?: return
        _session.value = current.copy(name = name, phone = phone, city = city)
        _locationArea.value = city
    }

    fun setArea(area: String, fromGps: Boolean = false) {
        _locationArea.value = area
        _locationFromGps.value = fromGps
    }

    /** The technician profile tied to the signed-in technician account. */
    val signedInTechnicianId: String = "t-001"

    // ------------------------------------------------------------- favourites

    private val _savedTechnicians = MutableStateFlow(setOf("t-001", "t-010"))
    val savedTechnicians: StateFlow<Set<String>> = _savedTechnicians.asStateFlow()

    private val _savedParts = MutableStateFlow(setOf("p-010", "p-005"))
    val savedParts: StateFlow<Set<String>> = _savedParts.asStateFlow()

    fun toggleSavedTechnician(id: String) {
        val current = _savedTechnicians.value
        _savedTechnicians.value = if (current.contains(id)) current - id else current + id
    }

    fun toggleSavedPart(id: String) {
        val current = _savedParts.value
        _savedParts.value = if (current.contains(id)) current - id else current + id
    }

    // ------------------------------------------------------------ technicians

    private val _technicians = MutableStateFlow(MockPeople.technicians)
    val technicians: StateFlow<List<Technician>> = _technicians.asStateFlow()

    fun setAvailability(technicianId: String, available: Boolean) {
        _technicians.value = _technicians.value.map {
            if (it.id == technicianId) it.copy(available = available) else it
        }
    }

    fun setWorkingHours(technicianId: String, hours: String) {
        _technicians.value = _technicians.value.map {
            if (it.id == technicianId) it.copy(workingHours = hours) else it
        }
    }

    fun setVerified(technicianId: String, verified: Boolean) {
        _technicians.value = _technicians.value.map {
            if (it.id == technicianId) it.copy(verified = verified) else it
        }
    }

    fun upsertService(technicianId: String, service: TechnicianService) {
        _technicians.value = _technicians.value.map { tech ->
            if (tech.id != technicianId) {
                tech
            } else {
                val existing = tech.services.any { it.id == service.id }
                val services = if (existing) {
                    tech.services.map { if (it.id == service.id) service else it }
                } else {
                    tech.services + service
                }
                tech.copy(services = services)
            }
        }
    }

    fun removeService(technicianId: String, serviceId: String) {
        _technicians.value = _technicians.value.map { tech ->
            if (tech.id == technicianId) {
                tech.copy(services = tech.services.filterNot { it.id == serviceId })
            } else {
                tech
            }
        }
    }

    fun technicianById(id: String?): Technician? =
        if (id == null) null else _technicians.value.firstOrNull { it.id == id }

    // ------------------------------------------------------------------ parts

    private val _parts = MutableStateFlow(MockParts.parts)
    val parts: StateFlow<List<SparePart>> = _parts.asStateFlow()

    fun upsertPart(part: SparePart) {
        val existing = _parts.value.any { it.id == part.id }
        _parts.value = if (existing) {
            _parts.value.map { if (it.id == part.id) part else it }
        } else {
            _parts.value + part
        }
    }

    fun removePart(partId: String) {
        _parts.value = _parts.value.filterNot { it.id == partId }
    }

    fun setPartStock(partId: String, count: Int) {
        _parts.value = _parts.value.map {
            if (it.id == partId) it.copy(stockCount = count, inStock = count > 0) else it
        }
    }

    // --------------------------------------------------------------- requests

    private val _requests = MutableStateFlow(MockRequests.requests)
    val requests: StateFlow<List<RepairRequest>> = _requests.asStateFlow()

    private val _quotations = MutableStateFlow(MockRequests.quotations)
    val quotations: StateFlow<List<Quotation>> = _quotations.asStateFlow()

    private var requestSeq = 3000

    fun nextRequestId(): String = "req-${++requestSeq}"

    fun addRequest(request: RepairRequest) {
        _requests.value = listOf(request) + _requests.value
    }

    fun requestById(id: String): RepairRequest? =
        _requests.value.firstOrNull { it.id == id }

    fun requestsForCustomer(customerId: String): List<RepairRequest> =
        _requests.value.filter { it.customerId == customerId }

    fun quotationsForRequest(requestId: String): List<Quotation> =
        _quotations.value.filter { it.requestId == requestId }

    /** Leads a technician can still quote on: open, nearby, matching category. */
    fun openLeadsFor(technicianId: String): List<RepairRequest> {
        val tech = technicianById(technicianId) ?: return emptyList()
        val alreadyQuoted = _quotations.value
            .filter { it.technicianId == technicianId }
            .map { it.requestId }
            .toSet()
        return _requests.value.filter { request ->
            val category = MockCatalog.problem(request.problemId)?.category
            request.status == RequestStatus.OPEN &&
                !alreadyQuoted.contains(request.id) &&
                request.customerId != MockPeople.currentCustomer.id &&
                category != null && tech.categories.contains(category)
        }
    }

    fun quotationsSentBy(technicianId: String): List<Quotation> =
        _quotations.value.filter { it.technicianId == technicianId }

    fun jobsFor(technicianId: String): List<RepairRequest> =
        _requests.value.filter { it.assignedTechnicianId == technicianId }

    fun addQuotation(quotation: Quotation) {
        _quotations.value = _quotations.value + quotation
        val request = requestById(quotation.requestId) ?: return
        if (request.status == RequestStatus.OPEN) {
            replaceRequest(
                request.copy(
                    status = RequestStatus.QUOTED,
                    statusHistory = request.statusHistory +
                        StatusEvent(RequestStatus.QUOTED, "just now", "Quotation received")
                )
            )
        }
    }

    /** The customer picks one quotation; the rest are declined. */
    fun acceptQuotation(quotationId: String) {
        val accepted = _quotations.value.firstOrNull { it.id == quotationId } ?: return
        _quotations.value = _quotations.value.map { quotation ->
            when {
                quotation.id == quotationId ->
                    quotation.copy(status = QuotationStatus.ACCEPTED)
                quotation.requestId == accepted.requestId ->
                    quotation.copy(status = QuotationStatus.DECLINED)
                else -> quotation
            }
        }
        val request = requestById(accepted.requestId) ?: return
        val shopName = technicianById(accepted.technicianId)?.shopName ?: "Technician"
        replaceRequest(
            request.copy(
                status = RequestStatus.ACCEPTED,
                assignedTechnicianId = accepted.technicianId,
                agreedPrice = accepted.priceLow,
                statusHistory = request.statusHistory + StatusEvent(
                    RequestStatus.ACCEPTED,
                    "just now",
                    "$shopName assigned at ${formatLkr(accepted.priceLow)}"
                )
            )
        )
    }

    fun updateRequestStatus(requestId: String, status: RequestStatus, note: String = "") {
        val request = requestById(requestId) ?: return
        replaceRequest(
            request.copy(
                status = status,
                statusHistory = request.statusHistory + StatusEvent(status, "just now", note)
            )
        )
    }

    fun cancelRequest(requestId: String) {
        updateRequestStatus(requestId, RequestStatus.CANCELLED, "Cancelled by customer")
    }

    private fun replaceRequest(updated: RepairRequest) {
        _requests.value = _requests.value.map { if (it.id == updated.id) updated else it }
    }

    // --------------------------------------------------------------- reviews

    private val _reviews = MutableStateFlow(MockPeople.reviews)
    val reviews: StateFlow<List<Review>> = _reviews.asStateFlow()

    private var reviewSeq = 500

    fun addReview(review: Review) {
        _reviews.value = listOf(review) + _reviews.value
        val request = review.requestId?.let { requestById(it) } ?: return
        replaceRequest(request.copy(rated = true))
        // Recompute the technician's headline rating from visible reviews.
        val visible = _reviews.value.filter { it.technicianId == review.technicianId && !it.hidden }
        if (visible.isNotEmpty()) {
            val average = visible.sumOf { it.stars }.toDouble() / visible.size
            _technicians.value = _technicians.value.map { tech ->
                if (tech.id == review.technicianId) {
                    tech.copy(
                        rating = (average * 10).toInt() / 10.0,
                        reviewCount = tech.reviewCount + 1
                    )
                } else {
                    tech
                }
            }
        }
    }

    fun nextReviewId(): String = "r-${++reviewSeq}"

    fun reviewsFor(technicianId: String): List<Review> =
        _reviews.value.filter { it.technicianId == technicianId && !it.hidden }

    fun reviewsByCustomer(name: String): List<Review> =
        _reviews.value.filter { it.customerName == name }

    fun setReviewHidden(reviewId: String, hidden: Boolean) {
        _reviews.value = _reviews.value.map {
            if (it.id == reviewId) it.copy(hidden = hidden) else it
        }
    }

    // ------------------------------------------------------------------- chat

    private val _threads = MutableStateFlow(MockRequests.threads)
    val threads: StateFlow<List<ChatThread>> = _threads.asStateFlow()

    private val _messages = MutableStateFlow(MockRequests.messages)
    val messages: StateFlow<List<ChatMessage>> = _messages.asStateFlow()

    private var messageSeq = 900

    fun messagesFor(threadId: String): List<ChatMessage> =
        _messages.value.filter { it.threadId == threadId }

    fun threadFor(technicianId: String, requestId: String? = null): ChatThread {
        val existing = _threads.value.firstOrNull { it.technicianId == technicianId }
        if (existing != null) return existing
        val thread = ChatThread(
            id = "th-${technicianId}",
            technicianId = technicianId,
            requestId = requestId,
            lastMessage = "No messages yet",
            lastTime = "now",
            unread = 0
        )
        _threads.value = _threads.value + thread
        return thread
    }

    fun threadById(id: String): ChatThread? = _threads.value.firstOrNull { it.id == id }

    fun sendMessage(threadId: String, text: String, fromMe: Boolean = true) {
        val trimmed = text.trim()
        if (trimmed.isEmpty()) return
        _messages.value = _messages.value + ChatMessage(
            id = "m-${++messageSeq}",
            threadId = threadId,
            fromMe = fromMe,
            text = trimmed,
            time = "now"
        )
        _threads.value = _threads.value.map {
            if (it.id == threadId) it.copy(lastMessage = trimmed, lastTime = "now", unread = 0) else it
        }
    }

    fun markThreadRead(threadId: String) {
        _threads.value = _threads.value.map {
            if (it.id == threadId) it.copy(unread = 0) else it
        }
    }

    // ------------------------------------------------------------------ admin

    private val _users = MutableStateFlow(MockPeople.users)
    val users: StateFlow<List<User>> = _users.asStateFlow()

    fun setUserBlocked(userId: String, blocked: Boolean) {
        _users.value = _users.value.map {
            if (it.id == userId) it.copy(blocked = blocked) else it
        }
    }

    private val _reports = MutableStateFlow(MockPeople.reports)
    val reports: StateFlow<List<Report>> = _reports.asStateFlow()

    fun resolveReport(reportId: String) {
        _reports.value = _reports.value.map {
            if (it.id == reportId) it.copy(resolved = true) else it
        }
    }

    /** Admin-editable cost bands, seeded from the mock problem catalogue. */
    private val _costRanges = MutableStateFlow(
        MockCatalog.problems.map {
            CostRange(it.id, it.basePartLow, it.basePartHigh, it.baseLabour)
        }
    )
    val costRanges: StateFlow<List<CostRange>> = _costRanges.asStateFlow()

    fun updateCostRange(problemId: String, partLow: Int, partHigh: Int, labour: Int) {
        _costRanges.value = _costRanges.value.map {
            if (it.problemId == problemId) {
                it.copy(partLow = partLow, partHigh = partHigh, labour = labour)
            } else {
                it
            }
        }
    }

    /** Resets everything to the seeded mock data. Used by the admin panel. */
    fun resetDemoData() {
        _technicians.value = MockPeople.technicians
        _parts.value = MockParts.parts
        _requests.value = MockRequests.requests
        _quotations.value = MockRequests.quotations
        _reviews.value = MockPeople.reviews
        _threads.value = MockRequests.threads
        _messages.value = MockRequests.messages
        _users.value = MockPeople.users
        _reports.value = MockPeople.reports
        _costRanges.value = MockCatalog.problems.map {
            CostRange(it.id, it.basePartLow, it.basePartHigh, it.baseLabour)
        }
    }
}
