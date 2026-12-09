package com.example.fixmate.ui.screens.chat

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
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Call
import androidx.compose.material.icons.filled.Place
import androidx.compose.material.icons.filled.Send
import androidx.compose.material.icons.filled.Share
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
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
import com.example.fixmate.ui.components.EmptyState
import com.example.fixmate.ui.components.FixCard
import com.example.fixmate.ui.components.InitialsAvatar
import com.example.fixmate.ui.components.NoticeBox
import com.example.fixmate.ui.components.Pill
import com.example.fixmate.ui.components.PlainScaffold
import com.example.fixmate.ui.components.ScreenScaffold
import com.example.fixmate.ui.components.SecondaryButton
import com.example.fixmate.ui.theme.Copper
import com.example.fixmate.ui.theme.Teal

/** Conversation list (module 6.8). */
@Composable
fun ChatListScreen(
    onBack: () -> Unit,
    onThread: (String) -> Unit
) {
    val threads by AppStore.threads.collectAsState()
    val technicians by AppStore.technicians.collectAsState()
    val requests by AppStore.requests.collectAsState()

    ScreenScaffold(
        title = "Messages",
        subtitle = "${threads.size} conversations",
        onBack = onBack
    ) {
        if (threads.isEmpty()) {
            item {
                EmptyState(
                    title = "No messages yet",
                    message = "Chats start when you contact a technician or accept a quotation."
                )
            }
        }
        items(threads.size) { index ->
            val thread = threads[index]
            val technician = technicians.firstOrNull { it.id == thread.technicianId }
            val request = thread.requestId?.let { id -> requests.firstOrNull { it.id == id } }
            FixCard(onClick = { onThread(thread.id) }) {
                Row(verticalAlignment = Alignment.Top) {
                    InitialsAvatar(initials = technician?.photoInitials ?: "?", size = 44)
                    Spacer(modifier = Modifier.width(12.dp))
                    Column(modifier = Modifier.weight(1f)) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Text(
                                text = technician?.shopName ?: "Technician",
                                style = MaterialTheme.typography.titleSmall,
                                color = MaterialTheme.colorScheme.onBackground,
                                modifier = Modifier.weight(1f)
                            )
                            Text(
                                text = thread.lastTime,
                                style = MaterialTheme.typography.labelSmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                        Spacer(modifier = Modifier.height(4.dp))
                        Text(
                            text = thread.lastMessage,
                            style = MaterialTheme.typography.bodySmall,
                            color = if (thread.unread > 0) {
                                MaterialTheme.colorScheme.onBackground
                            } else {
                                MaterialTheme.colorScheme.onSurfaceVariant
                            },
                            fontWeight = if (thread.unread > 0) {
                                FontWeight.SemiBold
                            } else {
                                FontWeight.Normal
                            },
                            maxLines = 2
                        )
                        if (request != null) {
                            Spacer(modifier = Modifier.height(6.dp))
                            Pill(
                                text = MockCatalog.problemName(request.problemId),
                                background = MaterialTheme.colorScheme.surfaceVariant,
                                contentColor = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                    }
                    if (thread.unread > 0) {
                        Spacer(modifier = Modifier.width(8.dp))
                        Surface(
                            color = Copper,
                            shape = MaterialTheme.shapes.extraLarge,
                            modifier = Modifier.size(20.dp)
                        ) {
                            Box(contentAlignment = Alignment.Center) {
                                Text(
                                    text = "${thread.unread}",
                                    style = MaterialTheme.typography.labelSmall,
                                    color = MaterialTheme.colorScheme.surface
                                )
                            }
                        }
                    }
                }
            }
        }
        item {
            NoticeBox(
                text = "In-app chat, calls and WhatsApp all appear here. The demo build " +
                    "stores messages in memory only.",
                background = MaterialTheme.colorScheme.surfaceVariant,
                accent = Teal
            )
        }
    }
}

/** One conversation, with the contact options from module 6.8. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ChatThreadScreen(
    threadId: String,
    onBack: () -> Unit,
    onTechnician: (String) -> Unit
) {
    val messages by AppStore.messages.collectAsState()
    val threads by AppStore.threads.collectAsState()
    val technicians by AppStore.technicians.collectAsState()
    var draft by remember { mutableStateOf("") }

    val thread = threads.firstOrNull { it.id == threadId }
    val technician = technicians.firstOrNull { it.id == thread?.technicianId }
    val threadMessages = messages.filter { it.threadId == threadId }

    if (thread == null) {
        ScreenScaffold(title = "Chat", onBack = onBack) {
            item {
                EmptyState(
                    title = "Conversation not found",
                    message = "This thread is no longer available."
                )
            }
        }
        return
    }

    // Opening a thread clears its unread badge.
    androidx.compose.runtime.LaunchedEffect(threadId) {
        AppStore.markThreadRead(threadId)
    }

    PlainScaffold(
        title = technician?.shopName ?: "Technician",
        subtitle = technician?.let {
            if (it.available) "Available now" else "Busy · replies later"
        },
        onBack = onBack,
        actions = {
            IconButton(onClick = { technician?.let { onTechnician(it.id) } }) {
                Icon(
                    imageVector = Icons.Filled.Call,
                    contentDescription = "Technician profile",
                    tint = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
        },
        bottomBar = {
            Surface(color = MaterialTheme.colorScheme.surface) {
                Column {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(horizontal = 12.dp),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        SecondaryButton(
                            text = "Call",
                            onClick = { },
                            icon = Icons.Filled.Call,
                            modifier = Modifier.weight(1f)
                        )
                        SecondaryButton(
                            text = "WhatsApp",
                            onClick = { },
                            icon = Icons.Filled.Share,
                            modifier = Modifier.weight(1f)
                        )
                        SecondaryButton(
                            text = "Location",
                            onClick = {
                                AppStore.sendMessage(
                                    threadId,
                                    "Shared my location: ${AppStore.locationArea.value}"
                                )
                            },
                            icon = Icons.Filled.Place,
                            modifier = Modifier.weight(1f)
                        )
                    }
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(12.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        OutlinedTextField(
                            value = draft,
                            onValueChange = { draft = it },
                            modifier = Modifier.weight(1f),
                            placeholder = { Text(text = "Write a message") },
                            shape = MaterialTheme.shapes.small,
                            maxLines = 4
                        )
                        Spacer(modifier = Modifier.width(8.dp))
                        IconButton(
                            onClick = {
                                AppStore.sendMessage(threadId, draft)
                                draft = ""
                            },
                            enabled = draft.isNotBlank()
                        ) {
                            Icon(
                                imageVector = Icons.Filled.Send,
                                contentDescription = "Send",
                                tint = if (draft.isNotBlank()) {
                                    Copper
                                } else {
                                    MaterialTheme.colorScheme.onSurfaceVariant
                                }
                            )
                        }
                    }
                }
            }
        }
    ) { innerPadding ->
        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding),
            contentPadding = androidx.compose.foundation.layout.PaddingValues(16.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            if (threadMessages.isEmpty()) {
                item {
                    EmptyState(
                        title = "No messages yet",
                        message = "Say hello, describe the fault, or ask what the final " +
                            "price would be."
                    )
                }
            }
            items(threadMessages.size) { index ->
                val message = threadMessages[index]
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = if (message.fromMe) {
                        Arrangement.End
                    } else {
                        Arrangement.Start
                    }
                ) {
                    Surface(
                        color = if (message.fromMe) {
                            MaterialTheme.colorScheme.primaryContainer
                        } else {
                            MaterialTheme.colorScheme.surface
                        },
                        shape = MaterialTheme.shapes.medium,
                        border = if (message.fromMe) {
                            null
                        } else {
                            androidx.compose.foundation.BorderStroke(
                                1.dp,
                                MaterialTheme.colorScheme.outline
                            )
                        },
                        modifier = Modifier.fillMaxWidth(0.82f)
                    ) {
                        Column(modifier = Modifier.padding(12.dp)) {
                            Text(
                                text = message.text,
                                style = MaterialTheme.typography.bodyMedium,
                                color = MaterialTheme.colorScheme.onBackground
                            )
                            Spacer(modifier = Modifier.height(4.dp))
                            Text(
                                text = message.time,
                                style = MaterialTheme.typography.labelSmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                    }
                }
            }
        }
    }
}
