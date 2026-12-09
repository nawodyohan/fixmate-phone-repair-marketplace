/** Shared types for the FixMate web app. These mirror the API responses. */

export type Role = 'customer' | 'technician' | 'supplier' | 'admin'

export type RepairCategoryId =
  | 'display' | 'battery' | 'charging' | 'board' | 'water'
  | 'camera' | 'audio' | 'network' | 'software' | 'other'

export type PartQuality = 'original' | 'oem_plus' | 'copy' | 'refurbished'

export type RequestStatus = 'open' | 'quoted' | 'in_progress' | 'completed' | 'cancelled'

export type QuotationStatus = 'pending' | 'accepted' | 'declined' | 'withdrawn'

export interface User {
  id: string
  name: string
  email: string
  phone: string
  role: Role
  area: string
  joined: string
  blocked: boolean
  technicianId: string | null
  supplierId: string | null
}

export interface Brand { id: string; name: string }

export interface PhoneModel {
  id: string
  brandId: string
  name: string
  year: number
  tier: 'budget' | 'mid' | 'flagship'
}

export interface Problem {
  id: string
  name: string
  description: string
  category: RepairCategoryId
  needsPart: boolean
  basePartLow: number
  basePartHigh: number
  baseLabour: number
  repairHoursLow: number
  repairHoursHigh: number
}

export interface Area { name: string; lat: number; lng: number }

export interface Catalog {
  brands: Brand[]
  models: PhoneModel[]
  problems: Problem[]
  areas: Area[]
  repairCategories: { id: RepairCategoryId; label: string }[]
  partCategories: { id: string; label: string }[]
  defaultArea: Area
}

export interface Estimate {
  problemId: string
  problemName: string
  modelId: string | null
  modelName: string | null
  category: RepairCategoryId
  needsPart: boolean
  partLow: number
  partHigh: number
  labour: number
  totalLow: number
  totalHigh: number
  timeLabel: string
  confidence: string
  disclaimer: string
}

export interface TechnicianService {
  id: string
  category: RepairCategoryId
  name: string
  low: number
  high: number
  time: string
}

export interface Technician {
  id: string
  userId: string
  name: string
  shopName: string
  initials: string
  lat: number
  lng: number
  area: string
  city: string
  rating: number
  reviewCount: number
  completedRepairs: number
  categories: RepairCategoryId[]
  serviceChargeLow: number
  serviceChargeHigh: number
  workingHours: string
  available: boolean
  verified: boolean
  phone: string
  whatsapp: string
  about: string
  yearsExperience: number
  services: TechnicianService[]
  distanceKm?: number | null
}

export interface Supplier {
  id: string
  name: string
  area: string
  city: string
  lat: number
  lng: number
  rating: number
  reviewCount: number
  phone: string
  verified: boolean
  hours: string
  partCount?: number
}

export interface Part {
  id: string
  name: string
  category: string
  quality: PartQuality
  models: string[]
  note: string
  price: number
  inStock: boolean
  stock: number
  supplierId: string
  warrantyMonths: number
  supplierName?: string
  supplierArea?: string
  supplierRating?: number
  distanceKm?: number | null
  compatibleModels?: string[]
}

export interface RepairRequest {
  id: string
  customerId: string
  customerName: string
  brandId: string
  modelId: string
  problemId: string
  notes: string
  photos: string[]
  area: string
  lat: number
  lng: number
  preferredTime: string
  budgetLow: number | null
  budgetHigh: number | null
  estimateLow: number
  estimateHigh: number
  status: RequestStatus
  assignedTechnicianId: string | null
  createdAt: string
  updatedAt: string
  // added by the API
  brandName?: string
  modelName?: string
  problemName?: string
  category?: RepairCategoryId
  quotationCount?: number
  technicianName?: string | null
  distanceKm?: number | null
  alreadyQuoted?: boolean
  matchesCategory?: boolean
}

export interface Quotation {
  id: string
  requestId: string
  technicianId: string
  technicianName: string
  priceLow: number
  priceHigh: number
  timeEstimate: string
  partsNeeded: string
  available: string
  note: string
  status: QuotationStatus
  createdAt: string
  technicianRating?: number
  technicianVerified?: boolean
  technicianArea?: string
  distanceKm?: number | null
  request?: RepairRequest
}

export interface Review {
  id: string
  technicianId: string
  authorId: string | null
  authorName: string
  requestId: string | null
  rating: number
  repairQuality: number
  serviceQuality: number
  priceSatisfaction: number
  timeTaken: number
  text: string
  date: string
  verified: boolean
  hidden: boolean
  technicianName?: string
}

export interface Message {
  id: string
  threadId: string
  requestId: string | null
  customerId: string
  technicianId: string
  senderId: string
  senderRole: 'customer' | 'technician'
  text: string
  createdAt: string
  read: boolean
}

export interface Thread {
  threadId: string
  requestId: string | null
  title: string
  subtitle: string
  initials: string
  lastMessage: string
  lastAt: string
  unread: number
}

export interface Notification {
  id: string
  userId: string
  type: string
  title: string
  body: string
  link: string
  read: boolean
  createdAt: string
}

export interface Favorite {
  id: string
  userId: string
  kind: 'technician' | 'part'
  targetId: string
  createdAt: string
  target?: Technician | Part
}

export interface Report {
  id: string
  subject: string
  subjectType: string
  reportedBy: string
  reason: string
  date: string
  resolved: boolean
}

export interface Paged<T> {
  items: T[]
  page: number
  perPage: number
  total: number
  totalPages: number
}
