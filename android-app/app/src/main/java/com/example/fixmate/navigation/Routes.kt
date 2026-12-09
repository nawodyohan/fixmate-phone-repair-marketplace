package com.example.fixmate.navigation

/**
 * Route table. Routes are plain strings so the graph stays readable and works
 * with the stable Navigation Compose API.
 */
object Routes {

    // Auth
    const val ROLE_PICKER = "auth/role"
    const val LOGIN = "auth/login"
    const val REGISTER = "auth/register"

    // Customer bottom-navigation destinations
    const val HOME = "home"
    const val REPAIRS = "repairs"
    const val PARTS = "parts"
    const val TECHNICIANS = "technicians"
    const val PROFILE = "profile"

    // Diagnose wizard (module 6.2)
    const val DIAGNOSE_BRAND = "diagnose/brand"
    const val DIAGNOSE_MODEL = "diagnose/model"
    const val DIAGNOSE_PROBLEM = "diagnose/problem"
    const val DIAGNOSE_DETAILS = "diagnose/details"
    const val DIAGNOSE_ESTIMATE = "diagnose/estimate"

    // Detail screens
    private const val TECHNICIAN_DETAIL_BASE = "technician"
    const val TECHNICIAN_DETAIL = "$TECHNICIAN_DETAIL_BASE/{technicianId}"
    fun technicianDetail(id: String) = "$TECHNICIAN_DETAIL_BASE/$id"

    private const val PART_DETAIL_BASE = "part"
    const val PART_DETAIL = "$PART_DETAIL_BASE/{partId}"
    fun partDetail(id: String) = "$PART_DETAIL_BASE/$id"

    private const val REQUEST_DETAIL_BASE = "request"
    const val REQUEST_DETAIL = "$REQUEST_DETAIL_BASE/{requestId}"
    fun requestDetail(id: String) = "$REQUEST_DETAIL_BASE/$id"

    private const val RATE_BASE = "rate"
    const val RATE_REPAIR = "$RATE_BASE/{requestId}"
    fun rateRepair(requestId: String) = "$RATE_BASE/$requestId"

    // Chat (module 6.8)
    const val CHAT_LIST = "chats"
    private const val CHAT_BASE = "chat"
    const val CHAT_THREAD = "$CHAT_BASE/{threadId}"
    fun chatThread(threadId: String) = "$CHAT_BASE/$threadId"

    // Profile sub-screens (module 6.9)
    const val SAVED_TECHNICIANS = "profile/saved-technicians"
    const val SAVED_PARTS = "profile/saved-parts"
    const val MY_REVIEWS = "profile/reviews"
    const val SETTINGS = "profile/settings"
    const val LOCATION_PICKER = "location"

    // Technician dashboard (module 6.10)
    const val TECH_HOME = "tech/home"
    const val TECH_LEADS = "tech/leads"
    const val TECH_JOBS = "tech/jobs"
    const val TECH_SERVICES = "tech/services"
    const val TECH_PARTS = "tech/parts"
    const val TECH_RATINGS = "tech/ratings"
    const val TECH_EARNINGS = "tech/earnings"
    const val TECH_PROFILE = "tech/profile"

    private const val TECH_QUOTE_BASE = "tech/quote"
    const val TECH_QUOTE = "$TECH_QUOTE_BASE/{requestId}"
    fun techQuote(requestId: String) = "$TECH_QUOTE_BASE/$requestId"

    private const val TECH_JOB_BASE = "tech/job"
    const val TECH_JOB_DETAIL = "$TECH_JOB_BASE/{requestId}"
    fun techJob(requestId: String) = "$TECH_JOB_BASE/$requestId"

    // Admin panel (module 6.11)
    const val ADMIN_OVERVIEW = "admin/overview"
    const val ADMIN_USERS = "admin/users"
    const val ADMIN_TECHNICIANS = "admin/technicians"
    const val ADMIN_SUPPLIERS = "admin/suppliers"
    const val ADMIN_CATALOG = "admin/catalog"
    const val ADMIN_REVIEWS = "admin/reviews"
    const val ADMIN_REPORTS = "admin/reports"
    const val ADMIN_REQUESTS = "admin/requests"

    // Argument keys
    const val ARG_TECHNICIAN_ID = "technicianId"
    const val ARG_PART_ID = "partId"
    const val ARG_REQUEST_ID = "requestId"
    const val ARG_THREAD_ID = "threadId"
}
