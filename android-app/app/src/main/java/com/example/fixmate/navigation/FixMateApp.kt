package com.example.fixmate.navigation

import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.List
import androidx.compose.material.icons.filled.Build
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.Search
import androidx.compose.material3.Badge
import androidx.compose.material3.BadgedBox
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.navigation.NavHostController
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import androidx.compose.runtime.collectAsState
import com.example.fixmate.data.AppStore
import com.example.fixmate.domain.UserRole
import com.example.fixmate.ui.screens.admin.AdminCatalogScreen
import com.example.fixmate.ui.screens.admin.AdminOverviewScreen
import com.example.fixmate.ui.screens.admin.AdminReportsScreen
import com.example.fixmate.ui.screens.admin.AdminRequestsScreen
import com.example.fixmate.ui.screens.admin.AdminReviewsScreen
import com.example.fixmate.ui.screens.admin.AdminSuppliersScreen
import com.example.fixmate.ui.screens.admin.AdminTechniciansScreen
import com.example.fixmate.ui.screens.admin.AdminUsersScreen
import com.example.fixmate.ui.screens.auth.LoginScreen
import com.example.fixmate.ui.screens.auth.RegisterScreen
import com.example.fixmate.ui.screens.auth.RolePickerScreen
import com.example.fixmate.ui.screens.chat.ChatListScreen
import com.example.fixmate.ui.screens.chat.ChatThreadScreen
import com.example.fixmate.ui.screens.diagnose.DiagnoseBrandScreen
import com.example.fixmate.ui.screens.diagnose.DiagnoseDetailsScreen
import com.example.fixmate.ui.screens.diagnose.DiagnoseEstimateScreen
import com.example.fixmate.ui.screens.diagnose.DiagnoseModelScreen
import com.example.fixmate.ui.screens.diagnose.DiagnoseProblemScreen
import com.example.fixmate.ui.screens.home.HomeScreen
import com.example.fixmate.ui.screens.parts.PartDetailScreen
import com.example.fixmate.ui.screens.parts.PartsScreen
import com.example.fixmate.ui.screens.profile.LocationPickerScreen
import com.example.fixmate.ui.screens.profile.MyReviewsScreen
import com.example.fixmate.ui.screens.profile.ProfileScreen
import com.example.fixmate.ui.screens.profile.SavedPartsScreen
import com.example.fixmate.ui.screens.profile.SavedTechniciansScreen
import com.example.fixmate.ui.screens.profile.SettingsScreen
import com.example.fixmate.ui.screens.requests.RateRepairScreen
import com.example.fixmate.ui.screens.requests.RequestDetailScreen
import com.example.fixmate.ui.screens.requests.RequestsScreen
import com.example.fixmate.ui.screens.technician.TechEarningsScreen
import com.example.fixmate.ui.screens.technician.TechHomeScreen
import com.example.fixmate.ui.screens.technician.TechJobDetailScreen
import com.example.fixmate.ui.screens.technician.TechJobsScreen
import com.example.fixmate.ui.screens.technician.TechLeadsScreen
import com.example.fixmate.ui.screens.technician.TechPartsScreen
import com.example.fixmate.ui.screens.technician.TechProfileScreen
import com.example.fixmate.ui.screens.technician.TechQuoteScreen
import com.example.fixmate.ui.screens.technician.TechRatingsScreen
import com.example.fixmate.ui.screens.technician.TechServicesScreen
import com.example.fixmate.ui.screens.technicians.TechnicianDetailScreen
import com.example.fixmate.ui.screens.technicians.TechniciansScreen
import com.example.fixmate.ui.vm.BrowseViewModel
import com.example.fixmate.ui.vm.DiagnoseViewModel

/**
 * Root composable. Chooses between the auth flow, the customer app with its
 * bottom navigation, the technician dashboard and the admin panel, all based on
 * the signed-in role.
 */
@Composable
fun FixMateApp() {
    val session by AppStore.session.collectAsState()

    Surface(
        modifier = Modifier.fillMaxSize(),
        color = MaterialTheme.colorScheme.background
    ) {
        // Each flow owns its own NavController, so switching role starts with a
        // clean back stack instead of replaying another role's graph.
        when (session?.role) {
            null -> AuthFlow()
            UserRole.CUSTOMER -> CustomerShell()
            UserRole.TECHNICIAN -> TechnicianFlow()
            UserRole.ADMIN -> AdminFlow()
        }
    }
}

// ---------------------------------------------------------------------- auth

@Composable
private fun AuthFlow() {
    val navController = rememberNavController()
    NavHost(navController = navController, startDestination = Routes.ROLE_PICKER) {
        composable(Routes.ROLE_PICKER) {
            RolePickerScreen(
                onCustomer = { navController.navigate(Routes.LOGIN) },
                onTechnician = { AppStore.signIn(UserRole.TECHNICIAN) },
                onAdmin = { AppStore.signIn(UserRole.ADMIN) }
            )
        }
        composable(Routes.LOGIN) {
            LoginScreen(
                onSignIn = { AppStore.signIn(UserRole.CUSTOMER) },
                onRegister = { navController.navigate(Routes.REGISTER) },
                onBack = { navController.popBackStack() }
            )
        }
        composable(Routes.REGISTER) {
            RegisterScreen(
                onRegistered = { AppStore.signIn(UserRole.CUSTOMER) },
                onBack = { navController.popBackStack() }
            )
        }
    }
}

// ------------------------------------------------------------------ customer

private data class BottomTab(
    val route: String,
    val label: String,
    val icon: ImageVector
)

private val customerTabs = listOf(
    BottomTab(Routes.HOME, "Home", Icons.Filled.Home),
    BottomTab(Routes.REPAIRS, "Repairs", Icons.Filled.Build),
    BottomTab(Routes.PARTS, "Parts", Icons.Filled.Search),
    BottomTab(Routes.TECHNICIANS, "Technicians", Icons.AutoMirrored.Filled.List),
    BottomTab(Routes.PROFILE, "Profile", Icons.Filled.Person)
)

/** Bottom navigation from section 7: Home | Repairs | Parts | Technicians | Profile. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun CustomerShell() {
    val navController = rememberNavController()
    // Both view models are hoisted here so the diagnose wizard keeps its answers
    // across its four steps, and browse filters survive a trip into a detail
    // screen and back.
    val diagnoseViewModel: DiagnoseViewModel = viewModel()
    val browseViewModel: BrowseViewModel = viewModel()
    val backStackEntry by navController.currentBackStackEntryAsState()
    val currentRoute = backStackEntry?.destination?.route
    val showBottomBar = customerTabs.any { it.route == currentRoute }
    val threads by AppStore.threads.collectAsState()
    val unread = threads.sumOf { it.unread }

    androidx.compose.material3.Scaffold(
        containerColor = MaterialTheme.colorScheme.background,
        bottomBar = {
            if (showBottomBar) {
                NavigationBar(containerColor = MaterialTheme.colorScheme.surface) {
                    customerTabs.forEach { tab ->
                        val selected = currentRoute == tab.route
                        NavigationBarItem(
                            selected = selected,
                            onClick = {
                                if (!selected) {
                                    navController.navigate(tab.route) {
                                        popUpTo(Routes.HOME) { saveState = true }
                                        launchSingleTop = true
                                        restoreState = true
                                    }
                                }
                            },
                            icon = {
                                if (tab.route == Routes.REPAIRS && unread > 0) {
                                    BadgedBox(badge = { Badge { Text(text = "$unread") } }) {
                                        Icon(imageVector = tab.icon, contentDescription = tab.label)
                                    }
                                } else {
                                    Icon(imageVector = tab.icon, contentDescription = tab.label)
                                }
                            },
                            label = { Text(text = tab.label) }
                        )
                    }
                }
            }
        }
    ) { padding ->
        CustomerNavHost(
            navController = navController,
            diagnoseViewModel = diagnoseViewModel,
            browseViewModel = browseViewModel,
            modifier = Modifier.padding(padding)
        )
    }
}

@Composable
private fun CustomerNavHost(
    navController: NavHostController,
    diagnoseViewModel: DiagnoseViewModel,
    browseViewModel: BrowseViewModel,
    modifier: Modifier = Modifier
) {
    NavHost(
        navController = navController,
        startDestination = Routes.HOME,
        modifier = modifier
    ) {
        composable(Routes.HOME) {
            HomeScreen(
                onDiagnose = { navController.navigate(Routes.DIAGNOSE_BRAND) },
                onFindTechnician = { navController.navigate(Routes.TECHNICIANS) },
                onFindParts = { navController.navigate(Routes.PARTS) },
                onOpenRequests = { navController.navigate(Routes.REPAIRS) },
                onOpenChats = { navController.navigate(Routes.CHAT_LIST) },
                onTechnician = { id -> navController.navigate(Routes.technicianDetail(id)) },
                onRequest = { id -> navController.navigate(Routes.requestDetail(id)) },
                onRate = { id -> navController.navigate(Routes.rateRepair(id)) },
                onChangeLocation = { navController.navigate(Routes.LOCATION_PICKER) }
            )
        }
        composable(Routes.REPAIRS) {
            RequestsScreen(
                onRequest = { id -> navController.navigate(Routes.requestDetail(id)) },
                onDiagnose = { navController.navigate(Routes.DIAGNOSE_BRAND) },
                onChats = { navController.navigate(Routes.CHAT_LIST) }
            )
        }
        composable(Routes.PARTS) {
            PartsScreen(
                viewModel = browseViewModel,
                onPart = { id -> navController.navigate(Routes.partDetail(id)) }
            )
        }
        composable(Routes.TECHNICIANS) {
            TechniciansScreen(
                viewModel = browseViewModel,
                onTechnician = { id -> navController.navigate(Routes.technicianDetail(id)) },
                onChangeLocation = { navController.navigate(Routes.LOCATION_PICKER) }
            )
        }
        composable(Routes.PROFILE) {
            ProfileScreen(
                onSavedTechnicians = { navController.navigate(Routes.SAVED_TECHNICIANS) },
                onSavedParts = { navController.navigate(Routes.SAVED_PARTS) },
                onMyReviews = { navController.navigate(Routes.MY_REVIEWS) },
                onSettings = { navController.navigate(Routes.SETTINGS) },
                onRequests = { navController.navigate(Routes.REPAIRS) },
                onRequest = { id -> navController.navigate(Routes.requestDetail(id)) },
                onChangeLocation = { navController.navigate(Routes.LOCATION_PICKER) },
                onSignOut = { AppStore.signOut() }
            )
        }

        // ------------------------------------------------- diagnose wizard
        composable(Routes.DIAGNOSE_BRAND) {
            DiagnoseBrandScreen(
                viewModel = diagnoseViewModel,
                onNext = { navController.navigate(Routes.DIAGNOSE_MODEL) },
                onBack = { navController.popBackStack() }
            )
        }
        composable(Routes.DIAGNOSE_MODEL) {
            DiagnoseModelScreen(
                viewModel = diagnoseViewModel,
                onNext = { navController.navigate(Routes.DIAGNOSE_PROBLEM) },
                onBack = { navController.popBackStack() }
            )
        }
        composable(Routes.DIAGNOSE_PROBLEM) {
            DiagnoseProblemScreen(
                viewModel = diagnoseViewModel,
                onNext = { navController.navigate(Routes.DIAGNOSE_DETAILS) },
                onBack = { navController.popBackStack() }
            )
        }
        composable(Routes.DIAGNOSE_DETAILS) {
            DiagnoseDetailsScreen(
                viewModel = diagnoseViewModel,
                onNext = { navController.navigate(Routes.DIAGNOSE_ESTIMATE) },
                onBack = { navController.popBackStack() }
            )
        }
        composable(Routes.DIAGNOSE_ESTIMATE) {
            DiagnoseEstimateScreen(
                viewModel = diagnoseViewModel,
                onBack = { navController.popBackStack() },
                onTechnician = { id -> navController.navigate(Routes.technicianDetail(id)) },
                onRequestSent = { requestId ->
                    navController.navigate(Routes.requestDetail(requestId)) {
                        popUpTo(Routes.HOME)
                    }
                },
                onFindParts = { navController.navigate(Routes.PARTS) }
            )
        }

        // -------------------------------------------------------- details
        composable(Routes.TECHNICIAN_DETAIL) { entry ->
            val id = entry.arguments?.getString(Routes.ARG_TECHNICIAN_ID).orEmpty()
            TechnicianDetailScreen(
                technicianId = id,
                onBack = { navController.popBackStack() },
                onChat = { threadId -> navController.navigate(Routes.chatThread(threadId)) },
                onRequestRepair = { navController.navigate(Routes.DIAGNOSE_BRAND) }
            )
        }
        composable(Routes.PART_DETAIL) { entry ->
            val id = entry.arguments?.getString(Routes.ARG_PART_ID).orEmpty()
            PartDetailScreen(
                partId = id,
                onBack = { navController.popBackStack() },
                onTechnicians = { navController.navigate(Routes.TECHNICIANS) }
            )
        }
        composable(Routes.REQUEST_DETAIL) { entry ->
            val id = entry.arguments?.getString(Routes.ARG_REQUEST_ID).orEmpty()
            RequestDetailScreen(
                requestId = id,
                onBack = { navController.popBackStack() },
                onTechnician = { techId -> navController.navigate(Routes.technicianDetail(techId)) },
                onChat = { threadId -> navController.navigate(Routes.chatThread(threadId)) },
                onRate = { requestId -> navController.navigate(Routes.rateRepair(requestId)) }
            )
        }
        composable(Routes.RATE_REPAIR) { entry ->
            val id = entry.arguments?.getString(Routes.ARG_REQUEST_ID).orEmpty()
            RateRepairScreen(
                requestId = id,
                onBack = { navController.popBackStack() },
                onSubmitted = { navController.popBackStack() }
            )
        }

        // ----------------------------------------------------------- chat
        composable(Routes.CHAT_LIST) {
            ChatListScreen(
                onBack = { navController.popBackStack() },
                onThread = { threadId -> navController.navigate(Routes.chatThread(threadId)) }
            )
        }
        composable(Routes.CHAT_THREAD) { entry ->
            val id = entry.arguments?.getString(Routes.ARG_THREAD_ID).orEmpty()
            ChatThreadScreen(
                threadId = id,
                onBack = { navController.popBackStack() },
                onTechnician = { techId -> navController.navigate(Routes.technicianDetail(techId)) }
            )
        }

        // -------------------------------------------------------- profile
        composable(Routes.SAVED_TECHNICIANS) {
            SavedTechniciansScreen(
                onBack = { navController.popBackStack() },
                onTechnician = { id -> navController.navigate(Routes.technicianDetail(id)) }
            )
        }
        composable(Routes.SAVED_PARTS) {
            SavedPartsScreen(
                onBack = { navController.popBackStack() },
                onPart = { id -> navController.navigate(Routes.partDetail(id)) }
            )
        }
        composable(Routes.MY_REVIEWS) {
            MyReviewsScreen(onBack = { navController.popBackStack() })
        }
        composable(Routes.SETTINGS) {
            SettingsScreen(
                onBack = { navController.popBackStack() },
                onSignOut = { AppStore.signOut() }
            )
        }
        composable(Routes.LOCATION_PICKER) {
            LocationPickerScreen(onBack = { navController.popBackStack() })
        }
    }
}

// ---------------------------------------------------------------- technician

@Composable
private fun TechnicianFlow() {
    val navController = rememberNavController()
    NavHost(navController = navController, startDestination = Routes.TECH_HOME) {
        composable(Routes.TECH_HOME) {
            TechHomeScreen(
                onLeads = { navController.navigate(Routes.TECH_LEADS) },
                onJobs = { navController.navigate(Routes.TECH_JOBS) },
                onServices = { navController.navigate(Routes.TECH_SERVICES) },
                onParts = { navController.navigate(Routes.TECH_PARTS) },
                onRatings = { navController.navigate(Routes.TECH_RATINGS) },
                onEarnings = { navController.navigate(Routes.TECH_EARNINGS) },
                onProfile = { navController.navigate(Routes.TECH_PROFILE) },
                onChats = { navController.navigate(Routes.CHAT_LIST) },
                onLead = { id -> navController.navigate(Routes.techQuote(id)) },
                onJob = { id -> navController.navigate(Routes.techJob(id)) },
                onSignOut = { AppStore.signOut() }
            )
        }
        composable(Routes.TECH_LEADS) {
            TechLeadsScreen(
                onBack = { navController.popBackStack() },
                onQuote = { id -> navController.navigate(Routes.techQuote(id)) }
            )
        }
        composable(Routes.TECH_QUOTE) { entry ->
            val id = entry.arguments?.getString(Routes.ARG_REQUEST_ID).orEmpty()
            TechQuoteScreen(
                requestId = id,
                onBack = { navController.popBackStack() },
                onSent = { navController.popBackStack() }
            )
        }
        composable(Routes.TECH_JOBS) {
            TechJobsScreen(
                onBack = { navController.popBackStack() },
                onJob = { id -> navController.navigate(Routes.techJob(id)) }
            )
        }
        composable(Routes.TECH_JOB_DETAIL) { entry ->
            val id = entry.arguments?.getString(Routes.ARG_REQUEST_ID).orEmpty()
            TechJobDetailScreen(
                requestId = id,
                onBack = { navController.popBackStack() },
                onChat = { threadId -> navController.navigate(Routes.chatThread(threadId)) }
            )
        }
        composable(Routes.TECH_SERVICES) {
            TechServicesScreen(onBack = { navController.popBackStack() })
        }
        composable(Routes.TECH_PARTS) {
            TechPartsScreen(onBack = { navController.popBackStack() })
        }
        composable(Routes.TECH_RATINGS) {
            TechRatingsScreen(onBack = { navController.popBackStack() })
        }
        composable(Routes.TECH_EARNINGS) {
            TechEarningsScreen(onBack = { navController.popBackStack() })
        }
        composable(Routes.TECH_PROFILE) {
            TechProfileScreen(
                onBack = { navController.popBackStack() },
                onSignOut = { AppStore.signOut() }
            )
        }
        composable(Routes.CHAT_LIST) {
            ChatListScreen(
                onBack = { navController.popBackStack() },
                onThread = { threadId -> navController.navigate(Routes.chatThread(threadId)) }
            )
        }
        composable(Routes.CHAT_THREAD) { entry ->
            val id = entry.arguments?.getString(Routes.ARG_THREAD_ID).orEmpty()
            ChatThreadScreen(
                threadId = id,
                onBack = { navController.popBackStack() },
                onTechnician = { }
            )
        }
    }
}

// --------------------------------------------------------------------- admin

@Composable
private fun AdminFlow() {
    val navController = rememberNavController()
    NavHost(navController = navController, startDestination = Routes.ADMIN_OVERVIEW) {
        composable(Routes.ADMIN_OVERVIEW) {
            AdminOverviewScreen(
                onUsers = { navController.navigate(Routes.ADMIN_USERS) },
                onTechnicians = { navController.navigate(Routes.ADMIN_TECHNICIANS) },
                onSuppliers = { navController.navigate(Routes.ADMIN_SUPPLIERS) },
                onCatalog = { navController.navigate(Routes.ADMIN_CATALOG) },
                onReviews = { navController.navigate(Routes.ADMIN_REVIEWS) },
                onReports = { navController.navigate(Routes.ADMIN_REPORTS) },
                onRequests = { navController.navigate(Routes.ADMIN_REQUESTS) },
                onSignOut = { AppStore.signOut() }
            )
        }
        composable(Routes.ADMIN_USERS) {
            AdminUsersScreen(onBack = { navController.popBackStack() })
        }
        composable(Routes.ADMIN_TECHNICIANS) {
            AdminTechniciansScreen(onBack = { navController.popBackStack() })
        }
        composable(Routes.ADMIN_SUPPLIERS) {
            AdminSuppliersScreen(onBack = { navController.popBackStack() })
        }
        composable(Routes.ADMIN_CATALOG) {
            AdminCatalogScreen(onBack = { navController.popBackStack() })
        }
        composable(Routes.ADMIN_REVIEWS) {
            AdminReviewsScreen(onBack = { navController.popBackStack() })
        }
        composable(Routes.ADMIN_REPORTS) {
            AdminReportsScreen(onBack = { navController.popBackStack() })
        }
        composable(Routes.ADMIN_REQUESTS) {
            AdminRequestsScreen(onBack = { navController.popBackStack() })
        }
    }
}
