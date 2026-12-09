package com.example.fixmate.ui.screens.auth

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Build
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material3.Checkbox
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.example.fixmate.data.MockCatalog
import com.example.fixmate.ui.components.LabelledField
import com.example.fixmate.ui.components.LinkButton
import com.example.fixmate.ui.components.NoticeBox
import com.example.fixmate.ui.components.PickerField
import com.example.fixmate.ui.components.PrimaryButton
import com.example.fixmate.ui.components.SecondaryButton
import com.example.fixmate.ui.components.SelectableRow
import com.example.fixmate.ui.theme.Copper
import com.example.fixmate.ui.theme.Ink
import com.example.fixmate.ui.theme.Teal

/** Brand lockup reused by all three auth screens. */
@Composable
private fun BrandHeader(modifier: Modifier = Modifier) {
    Column(modifier = modifier.fillMaxWidth()) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(
                modifier = Modifier
                    .size(44.dp)
                    .background(Ink, RoundedCornerShape(12.dp)),
                contentAlignment = Alignment.Center
            ) {
                Icon(
                    imageVector = Icons.Filled.Build,
                    contentDescription = null,
                    tint = Copper,
                    modifier = Modifier.size(22.dp)
                )
            }
            Spacer(modifier = Modifier.size(12.dp))
            Column {
                Text(
                    text = "FixMate",
                    style = MaterialTheme.typography.headlineMedium,
                    color = MaterialTheme.colorScheme.onBackground,
                    fontWeight = FontWeight.Bold
                )
                Text(
                    text = "Mobile Repair & Technician Finder",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
        }
    }
}

/**
 * Entry screen. The concept document describes three interfaces (customer,
 * technician, admin), so the demo build lets you choose which one to open.
 */
@Composable
fun RolePickerScreen(
    onCustomer: () -> Unit,
    onTechnician: () -> Unit,
    onAdmin: () -> Unit
) {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background)
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 20.dp, vertical = 32.dp)
    ) {
        BrandHeader()
        Spacer(modifier = Modifier.height(28.dp))
        Text(
            text = "Diagnose. Estimate. Repair.",
            style = MaterialTheme.typography.displaySmall,
            color = MaterialTheme.colorScheme.onBackground
        )
        Spacer(modifier = Modifier.height(8.dp))
        Text(
            text = "Trusted technicians, nearby. Get an estimated repair cost before you " +
                "contact anyone, then compare quotations from verified technicians.",
            style = MaterialTheme.typography.bodyLarge,
            color = MaterialTheme.colorScheme.onSurfaceVariant
        )
        Spacer(modifier = Modifier.height(28.dp))
        Text(
            text = "Open FixMate as",
            style = MaterialTheme.typography.titleMedium,
            color = MaterialTheme.colorScheme.onBackground
        )
        Spacer(modifier = Modifier.height(12.dp))
        SelectableRow(
            title = "Customer",
            subtitle = "Diagnose a phone, get estimates, find technicians",
            onClick = onCustomer,
            trailing = {
                Icon(
                    imageVector = Icons.Filled.Person,
                    contentDescription = null,
                    tint = Copper
                )
            }
        )
        Spacer(modifier = Modifier.height(10.dp))
        SelectableRow(
            title = "Technician",
            subtitle = "Receive repair requests, send quotations, manage jobs",
            onClick = onTechnician,
            trailing = {
                Icon(
                    imageVector = Icons.Filled.Build,
                    contentDescription = null,
                    tint = Teal
                )
            }
        )
        Spacer(modifier = Modifier.height(10.dp))
        SelectableRow(
            title = "Admin",
            subtitle = "Verify technicians, moderate reviews, manage the catalogue",
            onClick = onAdmin,
            trailing = {
                Icon(
                    imageVector = Icons.Filled.Settings,
                    contentDescription = null,
                    tint = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
        )
        Spacer(modifier = Modifier.height(24.dp))
        NoticeBox(
            title = "Demo build",
            text = "Authentication is simulated and all data is local mock data. The " +
                "technician and admin options sign in directly so every interface can be " +
                "reviewed without a backend."
        )
    }
}

/** Customer sign-in (module 6.10 lists the same for technicians). */
@Composable
fun LoginScreen(
    onSignIn: () -> Unit,
    onRegister: () -> Unit,
    onBack: () -> Unit
) {
    var email by remember { mutableStateOf("methsara@example.com") }
    var password by remember { mutableStateOf("demo1234") }
    var keepSignedIn by remember { mutableStateOf(true) }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background)
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 20.dp, vertical = 32.dp)
    ) {
        BrandHeader()
        Spacer(modifier = Modifier.height(28.dp))
        Text(
            text = "Welcome back",
            style = MaterialTheme.typography.headlineMedium,
            color = MaterialTheme.colorScheme.onBackground
        )
        Spacer(modifier = Modifier.height(4.dp))
        Text(
            text = "Sign in to see your repairs and saved technicians.",
            style = MaterialTheme.typography.bodyMedium,
            color = MaterialTheme.colorScheme.onSurfaceVariant
        )
        Spacer(modifier = Modifier.height(24.dp))
        LabelledField(
            label = "Email or phone",
            value = email,
            onValueChange = { email = it },
            placeholder = "you@example.com"
        )
        Spacer(modifier = Modifier.height(14.dp))
        LabelledField(
            label = "Password",
            value = password,
            onValueChange = { password = it }
        )
        Spacer(modifier = Modifier.height(10.dp))
        Row(verticalAlignment = Alignment.CenterVertically) {
            Checkbox(checked = keepSignedIn, onCheckedChange = { keepSignedIn = it })
            Text(
                text = "Keep me signed in",
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onBackground,
                modifier = Modifier.weight(1f)
            )
            LinkButton(text = "Forgot password?", onClick = { })
        }
        Spacer(modifier = Modifier.height(14.dp))
        PrimaryButton(
            text = "Sign in",
            onClick = onSignIn,
            modifier = Modifier.fillMaxWidth(),
            enabled = email.isNotBlank() && password.isNotBlank()
        )
        Spacer(modifier = Modifier.height(10.dp))
        SecondaryButton(
            text = "Create an account",
            onClick = onRegister,
            modifier = Modifier.fillMaxWidth()
        )
        Spacer(modifier = Modifier.height(10.dp))
        LinkButton(text = "Back", onClick = onBack)
    }
}

/** Customer registration. */
@Composable
fun RegisterScreen(
    onRegistered: () -> Unit,
    onBack: () -> Unit
) {
    var name by remember { mutableStateOf("") }
    var phone by remember { mutableStateOf("") }
    var email by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    var area by remember { mutableStateOf(MockCatalog.areas.first()) }
    var accepted by remember { mutableStateOf(false) }

    val complete = name.isNotBlank() && phone.isNotBlank() &&
        email.isNotBlank() && password.length >= 6 && accepted

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background)
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 20.dp, vertical = 32.dp)
    ) {
        BrandHeader()
        Spacer(modifier = Modifier.height(24.dp))
        Text(
            text = "Create your account",
            style = MaterialTheme.typography.headlineMedium,
            color = MaterialTheme.colorScheme.onBackground
        )
        Spacer(modifier = Modifier.height(20.dp))
        Column(verticalArrangement = Arrangement.spacedBy(14.dp)) {
            LabelledField(
                label = "Full name",
                value = name,
                onValueChange = { name = it },
                placeholder = "Your name"
            )
            LabelledField(
                label = "Mobile number",
                value = phone,
                onValueChange = { phone = it },
                placeholder = "+94 7X XXX XXXX",
                numeric = false
            )
            LabelledField(
                label = "Email",
                value = email,
                onValueChange = { email = it },
                placeholder = "you@example.com"
            )
            LabelledField(
                label = "Password",
                value = password,
                onValueChange = { password = it },
                supportingText = "At least 6 characters"
            )
            PickerField(
                label = "Your area",
                value = area,
                options = MockCatalog.areas,
                onSelect = { area = it }
            )
        }
        Spacer(modifier = Modifier.height(12.dp))
        Row(verticalAlignment = Alignment.CenterVertically) {
            Checkbox(checked = accepted, onCheckedChange = { accepted = it })
            Text(
                text = "I agree to the terms of service and privacy policy",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onBackground
            )
        }
        Spacer(modifier = Modifier.height(14.dp))
        PrimaryButton(
            text = "Create account",
            onClick = onRegistered,
            modifier = Modifier.fillMaxWidth(),
            enabled = complete
        )
        Spacer(modifier = Modifier.height(10.dp))
        LinkButton(text = "I already have an account", onClick = onBack)
    }
}
