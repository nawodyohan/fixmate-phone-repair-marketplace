import React, { useEffect, useState } from 'react'
import { useApp } from '../store'
import { get } from '../lib/api'
import { Card, Chip, Empty, ErrorBox, Field, Hscroll, Loading, Page, Row, T, useLive } from '../ui'
import { lkr } from '../theme'

/* eslint-disable @typescript-eslint/no-explicit-any */
const QUALITY: Record<string, string> = { original: 'Original', oem_plus: 'OEM+', copy: 'Compatible', refurbished: 'Refurbished' }

export default function Parts() {
  const { catalog, user } = useApp()
  const [q, setQ] = useState('')
  const [debounced, setDebounced] = useState('')
  const [category, setCategory] = useState('')
  useEffect(() => { const t = setTimeout(() => setDebounced(q), 300); return () => clearTimeout(t) }, [q])
  const { data, loading, error, reload } = useLive(
    () => get<{ items: any[] }>('/api/parts', { q: debounced, category, area: user?.area, perPage: 40, sort: 'relevance' }), [debounced, category])

  return (
    <Page title="Spare parts" onRefresh={reload}>
      <Field placeholder="Search parts or phone models..." value={q} onChangeText={setQ} />
      <Hscroll>
        <Chip label="All" active={!category} onPress={() => setCategory('')} />
        {(catalog?.partCategories || []).map((c: any) => <Chip key={c.id} label={c.label} active={category === c.id} onPress={() => setCategory(c.id)} />)}
      </Hscroll>
      {loading ? <Loading /> : error ? <ErrorBox text={error} onRetry={reload} /> : !data?.items.length ? <Empty text="No parts found." /> : data.items.map((p) => (
        <Card key={p.id}>
          <Row><T weight="700" style={{ flex: 1 }}>{p.name}</T><T weight="700" color="copper">{lkr(p.price)}</T></Row>
          <T size={13} color="muted">{QUALITY[p.quality] || p.quality} - {p.warrantyMonths ? `${p.warrantyMonths} mo warranty` : 'No warranty'}</T>
          <T size={13} color="muted">{p.supplierName} - {p.distanceKm != null ? `${p.distanceKm} km` : p.supplierArea}</T>
          <T size={12} color={p.inStock ? 'teal' : 'red'}>{p.inStock ? `In stock (${p.stock})` : 'Out of stock'}</T>
        </Card>
      ))}
    </Page>
  )
}
