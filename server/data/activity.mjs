/**
 * Demo activity shared by the offline seed (server/seed.mjs) and the Supabase
 * demo script (scripts/demo-users.mjs): customers, repair requests, quotations
 * and chat messages. Ids like u-001 are placeholders - the Supabase script maps
 * them to real auth user ids.
 */

export const iso = (daysAgo, hour = 10) => {
  const d = new Date('2026-10-15T00:00:00Z')
  d.setUTCDate(d.getUTCDate() - daysAgo)
  d.setUTCHours(hour, 0, 0, 0)
  return d.toISOString()
}

export const customers = [
  { id: 'u-001', name: 'Methsara Chiranga', email: 'methsara@example.com', phone: '+94 77 123 4567', area: 'Colombo 06 - Wellawatte', joined: '2026-01-14' },
  { id: 'u-002', name: 'Dilani Fernando', email: 'dilani@example.com', phone: '+94 76 220 1188', area: 'Nugegoda', joined: '2026-02-03' },
  { id: 'u-003', name: 'Kasun Jayawardena', email: 'kasunj@example.com', phone: '+94 77 554 9021', area: 'Dehiwala', joined: '2026-02-19' },
  { id: 'u-004', name: 'Fathima Rizwan', email: 'fathima.r@example.com', phone: '+94 75 318 7764', area: 'Colombo 04 - Bambalapitiya', joined: '2026-03-07' },
  { id: 'u-005', name: 'Saman Kumara', email: 'saman.k@example.com', phone: '+94 78 661 4432', area: 'Maharagama', joined: '2026-04-21' },
  { id: 'u-006', name: 'Tharindu Silva', email: 'tharindu@example.com', phone: '+94 71 990 5512', area: 'Moratuwa', joined: '2026-05-30', blocked: true },
]

export const requests = [
  {
    id: 'req-900', customerId: 'u-002', customerName: 'Dilani Fernando',
    brandId: 'apple', modelId: 'ip13', problemId: 'display',
    notes: 'Dropped on tiles, bottom third of the screen is black but touch still works.',
    photos: [], area: 'Nugegoda', lat: 6.8649, lng: 79.8997,
    preferredTime: 'Weekday afternoon', budgetLow: 10000, budgetHigh: 20000,
    estimateLow: 24150, estimateHigh: 34900,
    status: 'completed', assignedTechnicianId: 't-001',
    createdAt: iso(21), updatedAt: iso(19),
  },
  {
    id: 'req-901', customerId: 'u-003', customerName: 'Kasun Jayawardena',
    brandId: 'apple', modelId: 'ip12', problemId: 'no-power',
    notes: 'Completely dead after charging overnight with a cheap charger.',
    photos: [], area: 'Dehiwala', lat: 6.8511, lng: 79.8653,
    preferredTime: 'Any time', budgetLow: 8000, budgetHigh: 25000,
    estimateLow: 8000, estimateHigh: 25100,
    status: 'completed', assignedTechnicianId: 't-001',
    createdAt: iso(32), updatedAt: iso(27),
  },
  {
    id: 'req-902', customerId: 'u-004', customerName: 'Fathima Rizwan',
    brandId: 'samsung', modelId: 'a34', problemId: 'battery',
    notes: 'Drops from 60% to 10% in half an hour. Phone is about 18 months old.',
    photos: [], area: 'Colombo 04 - Bambalapitiya', lat: 6.8921, lng: 79.8565,
    preferredTime: 'Saturday morning', budgetLow: 3000, budgetHigh: 8000,
    estimateLow: 6150, estimateHigh: 9400,
    status: 'completed', assignedTechnicianId: 't-002',
    createdAt: iso(9), updatedAt: iso(6),
  },
  {
    id: 'req-903', customerId: 'u-001', customerName: 'Methsara Chiranga',
    brandId: 'xiaomi', modelId: 'note13p', problemId: 'software',
    notes: 'Stuck on the MIUI logo after an update. No important data on the phone.',
    photos: [], area: 'Colombo 06 - Wellawatte', lat: 6.8742, lng: 79.8614,
    preferredTime: 'Weekday evening', budgetLow: 2000, budgetHigh: 5000,
    estimateLow: 2750, estimateHigh: 2750,
    status: 'completed', assignedTechnicianId: 't-002',
    createdAt: iso(14), updatedAt: iso(13),
  },
  {
    id: 'req-904', customerId: 'u-001', customerName: 'Methsara Chiranga',
    brandId: 'samsung', modelId: 's23', problemId: 'charging-port',
    notes: 'Cable only charges when I hold it at an angle. Port looks clean.',
    photos: [], area: 'Colombo 06 - Wellawatte', lat: 6.8742, lng: 79.8614,
    preferredTime: 'Weekday evening', budgetLow: 3000, budgetHigh: 7000,
    estimateLow: 6700, estimateHigh: 11000,
    status: 'quoted', assignedTechnicianId: null,
    createdAt: iso(2, 14), updatedAt: iso(1, 9),
  },
  {
    id: 'req-905', customerId: 'u-005', customerName: 'Saman Kumara',
    brandId: 'vivo', modelId: 'y27', problemId: 'water',
    notes: 'Fell into a bucket of water. Switched off immediately, has not been turned on since.',
    photos: [], area: 'Maharagama', lat: 6.8464, lng: 79.9265,
    preferredTime: 'As soon as possible', budgetLow: 4000, budgetHigh: 12000,
    estimateLow: 6150, estimateHigh: 16450,
    status: 'open', assignedTechnicianId: null,
    createdAt: iso(1, 16), updatedAt: iso(1, 16),
  },
  {
    id: 'req-906', customerId: 'u-002', customerName: 'Dilani Fernando',
    brandId: 'samsung', modelId: 'a55', problemId: 'camera',
    notes: 'Rear camera shakes and the preview is blurred after a fall.',
    photos: [], area: 'Nugegoda', lat: 6.8649, lng: 79.8997,
    preferredTime: 'Weekend', budgetLow: 4000, budgetHigh: 10000,
    estimateLow: 6000, estimateHigh: 13700,
    status: 'in_progress', assignedTechnicianId: 't-002',
    createdAt: iso(4, 11), updatedAt: iso(1, 15),
  },
  {
    id: 'req-907', customerId: 'u-003', customerName: 'Kasun Jayawardena',
    brandId: 'xiaomi', modelId: 'redmi13c', problemId: 'speaker',
    notes: 'Loudspeaker crackles on calls, earpiece is fine.',
    photos: [], area: 'Dehiwala', lat: 6.8511, lng: 79.8653,
    preferredTime: 'Any time', budgetLow: 1500, budgetHigh: 4000,
    estimateLow: 2650, estimateHigh: 4150,
    status: 'open', assignedTechnicianId: null,
    createdAt: iso(0, 8), updatedAt: iso(0, 8),
  },
]

export const quotations = [
  { id: 'q-001', requestId: 'req-904', technicianId: 't-001', technicianName: 'FixPoint Mobile Care', priceLow: 5500, priceHigh: 7500, timeEstimate: '3 hours', partsNeeded: 'USB-C connector 16-pin, board rework', available: 'Today after 2 PM', note: 'Most likely a worn connector rather than the sub-board. Price confirmed after inspection.', status: 'pending', createdAt: iso(2, 16) },
  { id: 'q-002', requestId: 'req-904', technicianId: 't-004', technicianName: 'Pettah Phone Clinic', priceLow: 3500, priceHigh: 4500, timeEstimate: '1 hour', partsNeeded: 'Compatible charging port', available: 'Walk in any time', note: 'Cheapest option, compatible part with one month warranty.', status: 'pending', createdAt: iso(2, 17) },
  { id: 'q-003', requestId: 'req-904', technicianId: 't-010', technicianName: 'iRepair Lanka', priceLow: 8500, priceHigh: 11000, timeEstimate: '2 hours', partsNeeded: 'Samsung service-pack charging flex', available: 'Tomorrow 10 AM', note: 'Original Samsung part with six-month warranty.', status: 'pending', createdAt: iso(1, 9) },
  { id: 'q-004', requestId: 'req-906', technicianId: 't-002', technicianName: 'Mobile Care Centre', priceLow: 6500, priceHigh: 9000, timeEstimate: '2 hours', partsNeeded: 'A55 rear camera module', available: 'In workshop now', note: 'Module ordered, fitting tomorrow morning.', status: 'accepted', createdAt: iso(4, 13) },
  { id: 'q-005', requestId: 'req-905', technicianId: 't-006', technicianName: 'Quick Mobile Hospital', priceLow: 5500, priceHigh: 9500, timeEstimate: '1-2 days', partsNeeded: 'Ultrasonic clean, possible charging flex', available: 'Drop off today', note: 'Do not try to charge it. Bring it in as it is.', status: 'pending', createdAt: iso(1, 18) },
  { id: 'q-006', requestId: 'req-905', technicianId: 't-008', technicianName: 'Irfan Mobile Solutions', priceLow: 4500, priceHigh: 14000, timeEstimate: '2-4 days', partsNeeded: 'Depends on corrosion level', available: 'Mon-Sat', note: 'Free diagnosis. If the board is unrepairable you pay nothing.', status: 'pending', createdAt: iso(0, 11) },
]

export const messages = [
  { id: 'm-001', threadId: 'req-904:t-001', requestId: 'req-904', customerId: 'u-001', technicianId: 't-001', senderId: 'u-001', senderRole: 'customer', text: 'Hi, is this something you can look at today?', createdAt: iso(2, 15), read: true },
  { id: 'm-002', threadId: 'req-904:t-001', requestId: 'req-904', customerId: 'u-001', technicianId: 't-001', senderId: 'u-t01', senderRole: 'technician', text: 'Yes, bring it after 2 PM. If it is only the connector it will be ready the same evening.', createdAt: iso(2, 16), read: true },
  { id: 'm-003', threadId: 'req-904:t-001', requestId: 'req-904', customerId: 'u-001', technicianId: 't-001', senderId: 'u-001', senderRole: 'customer', text: 'Does the price include the part?', createdAt: iso(1, 10), read: true },
  { id: 'm-004', threadId: 'req-904:t-001', requestId: 'req-904', customerId: 'u-001', technicianId: 't-001', senderId: 'u-t01', senderRole: 'technician', text: 'Yes, part and labour both. 3-month warranty on the work.', createdAt: iso(1, 11), read: false },
  { id: 'm-005', threadId: 'req-904:t-004', requestId: 'req-904', customerId: 'u-001', technicianId: 't-004', senderId: 'u-t04', senderRole: 'technician', text: 'We have the port in stock. Walk in any time before 6 PM.', createdAt: iso(2, 18), read: false },
  { id: 'm-006', threadId: 'req-906:t-002', requestId: 'req-906', customerId: 'u-002', technicianId: 't-002', senderId: 'u-t02', senderRole: 'technician', text: 'Camera module arrived. Fitting it tomorrow morning, will update you.', createdAt: iso(1, 15), read: true },
]

export const favorites = [
  { id: 'f-001', userId: 'u-001', kind: 'technician', targetId: 't-001', createdAt: iso(20) },
  { id: 'f-002', userId: 'u-001', kind: 'technician', targetId: 't-010', createdAt: iso(12) },
  { id: 'f-003', userId: 'u-001', kind: 'part', targetId: 'p-004', createdAt: iso(5) },
]
