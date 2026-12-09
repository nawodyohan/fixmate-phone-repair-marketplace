/** Module 6.8 - in-app chat between a customer and a technician. */

import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useApp } from '../../context/AppContext'
import { useAsync } from '../../utils/useAsync'
import { get, post } from '../../lib/api'
import { Avatar, Badge, Button, EmptyState, Loading } from '../../components/ui'
import { IconChat, IconArrowRight } from '../../components/ui/Icons'
import { clockTime, timeAgo } from '../../utils/format'
import type { Message, Thread } from '../../types'

export default function Messages() {
  const { user, refreshNotifications } = useApp()
  const [params] = useSearchParams()

  const [activeThread, setActiveThread] = useState<string | null>(null)
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const bodyRef = useRef<HTMLDivElement>(null)

  const presetTechnician = params.get('technician')
  const presetRequest = params.get('request')

  const { data: threadData, loading, reload: reloadThreads } =
    useAsync(() => get<{ items: Thread[] }>('/api/messages/threads'), [])

  const threads = threadData?.items || []

  /* Open the thread named in the URL, otherwise the most recent one. */
  useEffect(() => {
    if (activeThread) return
    if (presetRequest && presetTechnician) {
      setActiveThread(`${presetRequest}:${presetTechnician}`)
      return
    }
    if (threads.length) setActiveThread(threads[0].threadId)
  }, [threads, activeThread, presetRequest, presetTechnician])

  const { data: messageData, reload: reloadMessages } = useAsync(
    () => activeThread
      ? get<{ items: Message[] }>(`/api/messages/${encodeURIComponent(activeThread)}`)
      : Promise.resolve({ items: [] as Message[] }),
    [activeThread],
  )

  const messages = messageData?.items || []

  /* Keep the newest message in view. */
  useEffect(() => {
    if (bodyRef.current) bodyRef.current.scrollTop = bodyRef.current.scrollHeight
  }, [messages.length, activeThread])

  /* Light polling keeps the conversation live without websockets. */
  useEffect(() => {
    const timer = setInterval(() => {
      if (activeThread) reloadMessages()
      reloadThreads()
    }, 15000)
    return () => clearInterval(timer)
  }, [activeThread, reloadMessages, reloadThreads])

  async function send() {
    const text = draft.trim()
    if (!text || !activeThread) return

    const [requestId, technicianId] = activeThread.split(':')
    setSending(true)
    try {
      await post('/api/messages', {
        text,
        requestId: requestId.startsWith('direct-') ? '' : requestId,
        technicianId,
      })
      setDraft('')
      await reloadMessages()
      await reloadThreads()
      refreshNotifications()
    } finally {
      setSending(false)
    }
  }

  if (loading) return <div className="page"><Loading label="Loading your messages" /></div>

  const active = threads.find((t) => t.threadId === activeThread)

  return (
    <div className="page page--wide">
      <div className="page-head">
        <div className="eyebrow">Messages</div>
        <h1>Your conversations</h1>
        <p className="lede">
          Ask about the part quality, the warranty or the timing before you accept a
          quotation. Everything stays attached to the repair request.
        </p>
      </div>

      {threads.length === 0 ? (
        <EmptyState
          icon={<IconChat className="ic" />}
          title="No conversations yet"
          body="When you send a repair request or message a technician from their profile, the conversation appears here."
        />
      ) : (
        <div className="panel">
          <div className="chat">
            {/* thread list */}
            <div className="chat-list">
              {threads.map((t) => (
                <button
                  key={t.threadId}
                  className="list-item"
                  style={{
                    width: '100%', border: 0, cursor: 'pointer', textAlign: 'left',
                    background: t.threadId === activeThread ? 'var(--copper-soft)' : undefined,
                  }}
                  onClick={() => setActiveThread(t.threadId)}
                >
                  <Avatar initials={t.initials} size="sm" />
                  <div className="body">
                    <div className="row-between">
                      <span className="title truncate">{t.title}</span>
                      {t.unread > 0 && <Badge tone="red">{t.unread}</Badge>}
                    </div>
                    <div className="sub">{t.lastMessage}</div>
                    <div className="tiny soft">{t.subtitle || timeAgo(t.lastAt)}</div>
                  </div>
                </button>
              ))}
            </div>

            {/* conversation */}
            <div className="chat-main">
              {active && (
                <div className="chat-head row-between">
                  <div>
                    <b>{active.title}</b>
                    <div className="tiny muted">{active.subtitle}</div>
                  </div>
                  {active.requestId && (
                    <a className="btn btn--ghost btn--sm" href={`/requests/${active.requestId}`}>
                      Open request <IconArrowRight size={14} />
                    </a>
                  )}
                </div>
              )}

              <div className="chat-body" ref={bodyRef}>
                {messages.length === 0 && (
                  <p className="small soft center" style={{ margin: 'auto' }}>
                    No messages in this conversation yet. Say hello.
                  </p>
                )}
                {messages.map((m) => {
                  const mine = m.senderId === user?.id
                  return (
                    <div key={m.id} className={`bubble ${mine ? 'mine' : ''}`.trim()}>
                      {m.text}
                      <span className="time">{clockTime(m.createdAt)}</span>
                    </div>
                  )
                })}
              </div>

              <div className="chat-compose">
                <input
                  className="input"
                  value={draft}
                  placeholder="Write a message"
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } }}
                />
                <Button variant="copper" loading={sending} onClick={send} disabled={!draft.trim()}>
                  Send
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
