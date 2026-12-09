/** Spare-part supplier interface - stock, prices and listings. */

import { useState } from 'react'
import { useApp } from '../../context/AppContext'
import { useAsync } from '../../utils/useAsync'
import { del, get, patch, post } from '../../lib/api'
import {
  Badge, Button, EmptyState, Field, Loading, Modal, Stat,
} from '../../components/ui'
import { IconChip, IconPlus, IconTrash, IconEdit } from '../../components/ui/Icons'
import { lkr, QUALITY_LABEL, QUALITY_TONE } from '../../utils/format'
import type { Part } from '../../types'

const BLANK = {
  name: '', category: 'display', quality: 'oem_plus',
  price: '', stock: '', warrantyMonths: '', note: '', models: [] as string[],
}

export default function SupplierDashboard() {
  const { catalog, toast, user } = useApp()
  const { data, loading, reload } = useAsync(() => get<{ items: Part[] }>('/api/supplier/parts'), [])

  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Part | null>(null)
  const [form, setForm] = useState({ ...BLANK })
  const [busy, setBusy] = useState(false)

  if (loading) return <div className="page"><Loading label="Loading your stock" /></div>

  const parts = data?.items || []
  const inStock = parts.filter((p) => p.inStock)
  const outOfStock = parts.filter((p) => !p.inStock)
  const stockValue = parts.reduce((sum, p) => sum + p.price * p.stock, 0)

  function openNew() {
    setEditing(null)
    setForm({ ...BLANK })
    setOpen(true)
  }

  function openEdit(part: Part) {
    setEditing(part)
    setForm({
      name: part.name, category: part.category, quality: part.quality,
      price: String(part.price), stock: String(part.stock),
      warrantyMonths: String(part.warrantyMonths), note: part.note, models: part.models,
    })
    setOpen(true)
  }

  async function save() {
    if (!form.name.trim()) {
      toast('Enter the part name', 'err')
      return
    }
    setBusy(true)
    const payload = {
      ...form,
      price: Number(form.price) || 0,
      stock: Number(form.stock) || 0,
      warrantyMonths: Number(form.warrantyMonths) || 0,
    }
    try {
      if (editing) {
        await patch(`/api/supplier/parts/${editing.id}`, payload)
        toast('Part updated', 'ok')
      } else {
        await post('/api/supplier/parts', payload)
        toast('Part listed', 'ok')
      }
      setOpen(false)
      reload()
    } catch (err) {
      toast((err as Error).message, 'err')
    } finally {
      setBusy(false)
    }
  }

  async function adjustStock(part: Part, delta: number) {
    const next = Math.max(0, part.stock + delta)
    try {
      await patch(`/api/supplier/parts/${part.id}`, { stock: next })
      reload()
    } catch (err) {
      toast((err as Error).message, 'err')
    }
  }

  async function removePart(part: Part) {
    try {
      await del(`/api/supplier/parts/${part.id}`)
      toast('Listing removed', 'ok')
      reload()
    } catch (err) {
      toast((err as Error).message, 'err')
    }
  }

  function toggleModel(id: string) {
    setForm((f) => ({
      ...f,
      models: f.models.includes(id) ? f.models.filter((m) => m !== id) : [...f.models, id],
    }))
  }

  return (
    <div className="page page--wide">
      <div className="row-between mb-2" style={{ flexWrap: 'wrap', gap: 12 }}>
        <div className="page-head" style={{ marginBottom: 0 }}>
          <div className="eyebrow">Supplier dashboard</div>
          <h1>{user?.name}</h1>
          <p className="lede">
            Keep your stock and prices current - technicians and customers search
            these listings when a repair needs a part.
          </p>
        </div>
        <Button variant="copper" onClick={openNew}><IconPlus size={16} /> List a part</Button>
      </div>

      <div className="grid grid-4 mb-3">
        <Stat k="Listings" v={parts.length} d="spare parts published" tone="copper" />
        <Stat k="In stock" v={inStock.length} d={`${outOfStock.length} out of stock`} tone="teal" />
        <Stat k="Units held" v={parts.reduce((s, p) => s + p.stock, 0)} d="across all listings" />
        <Stat k="Stock value" v={lkr(stockValue)} d="at listed prices" />
      </div>

      {parts.length === 0 ? (
        <EmptyState
          icon={<IconChip className="ic" />}
          title="No parts listed yet"
          body="List your first spare part and it will appear in the FixMate parts finder straight away."
          action={<Button variant="copper" onClick={openNew}>List a part</Button>}
        />
      ) : (
        <div className="panel">
          <div className="panel-head"><h3>Your stock</h3></div>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Part</th>
                  <th>Quality</th>
                  <th>Fits</th>
                  <th className="num">Price</th>
                  <th className="num">Stock</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {parts.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <b>{p.name}</b>
                      <div className="tiny muted clamp-2">{p.note}</div>
                    </td>
                    <td><Badge tone={QUALITY_TONE[p.quality]}>{QUALITY_LABEL[p.quality]}</Badge></td>
                    <td className="tiny muted">
                      {p.models.map((m) => catalog?.models.find((x) => x.id === m)?.name).filter(Boolean).slice(0, 2).join(', ')}
                      {p.models.length > 2 && ` +${p.models.length - 2}`}
                    </td>
                    <td className="num bold nowrap">{lkr(p.price)}</td>
                    <td className="num">
                      <div className="row" style={{ justifyContent: 'flex-end', gap: 5 }}>
                        <button className="icon-btn" style={{ width: 27, height: 27 }} onClick={() => adjustStock(p, -1)} aria-label="Decrease">-</button>
                        <b style={{ minWidth: 26, textAlign: 'center' }}>{p.stock}</b>
                        <button className="icon-btn" style={{ width: 27, height: 27 }} onClick={() => adjustStock(p, 1)} aria-label="Increase">+</button>
                      </div>
                    </td>
                    <td className="right nowrap">
                      <button className="icon-btn" onClick={() => openEdit(p)} aria-label="Edit"><IconEdit size={15} /></button>
                      <button className="icon-btn" onClick={() => removePart(p)} aria-label="Remove"><IconTrash size={15} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? 'Edit listing' : 'List a spare part'}
        wide
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button variant="copper" loading={busy} onClick={save}>
              {editing ? 'Save changes' : 'Publish listing'}
            </Button>
          </>
        }
      >
        <div className="stack">
          <Field label="Part name" required>
            <input
              className="input" placeholder="iPhone 13 OLED display assembly"
              value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </Field>

          <div className="grid grid-2" style={{ gap: 12 }}>
            <Field label="Category">
              <select className="select" value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {(catalog?.partCategories || []).map((c) => (
                  <option key={c.id} value={c.id}>{c.label}</option>
                ))}
              </select>
            </Field>
            <Field label="Quality grade">
              <select className="select" value={form.quality}
                onChange={(e) => setForm({ ...form, quality: e.target.value })}>
                <option value="original">Original</option>
                <option value="oem_plus">OEM+</option>
                <option value="copy">Copy</option>
                <option value="refurbished">Refurbished</option>
              </select>
            </Field>
          </div>

          <div className="grid grid-3" style={{ gap: 12 }}>
            <Field label="Price (LKR)" required>
              <input className="input" type="number" value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })} />
            </Field>
            <Field label="Units in stock">
              <input className="input" type="number" min={0} value={form.stock}
                onChange={(e) => setForm({ ...form, stock: e.target.value })} />
            </Field>
            <Field label="Warranty (months)">
              <input className="input" type="number" min={0} value={form.warrantyMonths}
                onChange={(e) => setForm({ ...form, warrantyMonths: e.target.value })} />
            </Field>
          </div>

          <Field label="Fitting note" hint="Anything a technician must check before buying.">
            <input className="input" value={form.note}
              onChange={(e) => setForm({ ...form, note: e.target.value })} />
          </Field>

          <Field label="Compatible models" hint="Customers filter the parts finder by model.">
            <div className="row-wrap" style={{ maxHeight: 180, overflowY: 'auto' }}>
              {(catalog?.models || []).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className={`chip ${form.models.includes(m.id) ? 'is-active' : ''}`.trim()}
                  onClick={() => toggleModel(m.id)}
                >
                  {m.name}
                </button>
              ))}
            </div>
          </Field>
        </div>
      </Modal>
    </div>
  )
}
