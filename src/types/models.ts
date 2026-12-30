export type AppRole = 'admin' | 'company' | 'customer';

export interface UserProfile {
  uid: string;
  companyName?: string;
  company?: string;
  ownerName?: string;
  name?: string;
  fullName?: string;
  email?: string;
  phone?: string;
  phoneNumber?: string;
  address?: string;
  location?: string;
  city?: string;
  about?: string;
  companyType?: string;
  userType?: string;
  role?: string;
  status?: string;
  verified?: boolean;
  suspended?: boolean;
  isActive?: boolean;
  specializations?: string[];
  specialization?: string;
  createdAt?: any;
  [key: string]: any;
}

export interface CompanyDirectoryItem {
  id: string;
  companyName: string;
  ownerName: string;
  email: string;
  phone: string;
  location: string;
  about: string;
  companyType: string;
  specializations: string[];
  verified: boolean;
  status: string;
  raw: Record<string, any>;
}

export interface RequirementItem {
  id: string;
  userId: string;
  customerEmail?: string;
  title?: string;
  requirementTitle?: string;
  category?: string;
  subcategory?: string;
  description?: string;
  quantity?: string | number;
  budget?: string | number;
  deadline?: string;
  status?: string;
  acceptedQuotationId?: string;
  acceptedManufacturerId?: string;
  drawingImage?: string;
  drawingName?: string;
  drawingType?: string;
  createdAt?: any;
  [key: string]: any;
}

export interface QuotationHistoryEntry {
  stage: string;
  note?: string;
  timestamp?: string;
}

export interface QuotationItem {
  id: string;
  requirementId?: string;
  requirementTitle?: string;
  requirementCategory?: string;
  requirementDescription?: string;
  customerId?: string;
  customerName?: string;
  customerEmail?: string;
  manufacturerId?: string;
  manufacturerName?: string;
  manufacturerEmail?: string;
  companyName?: string;
  price?: number | string;
  delivery?: string;
  deliveryTime?: string;
  rating?: number;
  description?: string;
  status?: string;
  manufacturingOrderId?: string;
  manufacturingStage?: string;
  manufacturingStagesCompleted?: string[];
  manufacturingNotes?: string;
  manufacturingHistory?: QuotationHistoryEntry[];
  manufacturingUpdatedAt?: any;
  createdAt?: any;
  [key: string]: any;
}

export interface ManufacturingOrderItem {
  id: string;
  requirementId?: string;
  quotationId?: string;
  customerId?: string;
  customerName?: string;
  manufacturerId?: string;
  manufacturerName?: string;
  requirementTitle?: string;
  price?: number | string;
  delivery?: string;
  currentStage?: string;
  stagesCompleted?: string[];
  status?: string;
  notes?: string;
  history?: QuotationHistoryEntry[];
  createdAt?: any;
  updatedAt?: any;
}

export interface ProductItem {
  id: string;
  userId: string;
  ownerEmail?: string;
  productName?: string;
  category?: string;
  description?: string;
  price?: number | string;
  quantity?: number | string;
  productImage?: string;
  productImageName?: string;
  productImageType?: string;
  createdAt?: any;
  updatedAt?: any;
}

export interface ServiceItem {
  id: string;
  userId: string;
  ownerEmail?: string;
  serviceName?: string;
  category?: string;
  price?: number | string;
  description?: string;
  createdAt?: any;
}

export interface AppNotification {
  id: string;
  userId: string;
  type?: string;
  title?: string;
  message?: string;
  read: boolean;
  requirementId?: string;
  requirementTitle?: string;
  quotationId?: string;
  actionUrl?: string;
  actionLabel?: string;
  submitUrl?: string;
  createdAt?: any;
}
