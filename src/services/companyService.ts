import { collection, doc, getDoc, getDocs, query, where } from 'firebase/firestore';
import { db } from './firebase';
import {
  extractSpecializations,
  isApprovedActiveCompany,
  isCompanyAccount,
} from '../constants/categories';
import { CompanyDirectoryItem, ProductItem, ServiceItem } from '../types/models';

const EXCLUDED_STATUSES = new Set(['rejected', 'suspended', 'inactive', 'disabled']);

function mapCompanyDoc(id: string, data: Record<string, any>): CompanyDirectoryItem {
  const companyName = String(
    data.companyName ||
      data.company ||
      data.businessName ||
      data.business_name ||
      data.organizationName ||
      data.organization ||
      ''
  ).trim();

  return {
    id,
    companyName: companyName || 'Company',
    ownerName: String(data.ownerName || data.name || data.fullName || data.username || '').trim(),
    email: String(data.email || '').trim(),
    phone: String(data.phone || data.phoneNumber || '').trim(),
    location: String(
      data.address || data.fullAddress || data.companyAddress || data.location || data.city || ''
    ).trim(),
    about: String(data.about || '').trim(),
    companyType: String(data.companyType || data.type || '').trim(),
    specializations: extractSpecializations(data),
    verified: isApprovedActiveCompany(data),
    status: String(data.status || '').trim().toLowerCase(),
    raw: data,
  };
}

export async function fetchCompaniesDirectory(): Promise<CompanyDirectoryItem[]> {
  const snapshot = await getDocs(collection(db, 'users'));
  const companies: CompanyDirectoryItem[] = [];

  snapshot.forEach((docSnap) => {
    const data = docSnap.data() || {};
    if (!isCompanyAccount(data)) return;

    const status = String(data.status || '').trim().toLowerCase();
    if (
      EXCLUDED_STATUSES.has(status) ||
      data.suspended === true ||
      data.isSuspended === true ||
      data.active === false ||
      data.isActive === false
    ) {
      return;
    }

    const companyName = String(
      data.companyName ||
        data.company ||
        data.businessName ||
        data.business_name ||
        data.organizationName ||
        data.organization ||
        ''
    ).trim();
    if (!companyName) return;

    companies.push(mapCompanyDoc(docSnap.id, data));
  });

  companies.sort((a, b) => {
    if (a.verified !== b.verified) return a.verified ? -1 : 1;
    return a.companyName.localeCompare(b.companyName);
  });

  return companies;
}

export async function fetchCompanyById(userId: string): Promise<CompanyDirectoryItem | null> {
  if (!userId) return null;
  const snap = await getDoc(doc(db, 'users', userId));
  if (!snap.exists()) return null;
  return mapCompanyDoc(snap.id, snap.data() || {});
}

export async function fetchCompanyOfferings(
  userId: string
): Promise<{ products: ProductItem[]; services: ServiceItem[] }> {
  const [prodSnap, servSnap] = await Promise.all([
    getDocs(query(collection(db, 'products'), where('userId', '==', userId))),
    getDocs(query(collection(db, 'services'), where('userId', '==', userId))),
  ]);

  const products: ProductItem[] = [];
  prodSnap.forEach((d) => products.push({ id: d.id, ...(d.data() as any) }));

  const services: ServiceItem[] = [];
  servSnap.forEach((d) => services.push({ id: d.id, ...(d.data() as any) }));

  return { products, services };
}

export function searchAndRankCompanies(
  companies: CompanyDirectoryItem[],
  rawQuery: string
): CompanyDirectoryItem[] {
  const text = rawQuery.trim().toLowerCase();
  if (!text) return companies;

  const matches = companies.filter((c) => {
    const haystack = [
      c.companyName,
      c.ownerName,
      c.email,
      c.phone,
      c.location,
      c.about,
      c.companyType,
      ...c.specializations,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(text);
  });

  matches.sort((a, b) => {
    const aName = a.companyName.toLowerCase();
    const bName = b.companyName.toLowerCase();
    const rank = (name: string) =>
      name === text ? 0 : name.startsWith(text) ? 1 : name.includes(text) ? 2 : 3;
    const diff = rank(aName) - rank(bName);
    if (diff !== 0) return diff;
    if (a.verified !== b.verified) return a.verified ? -1 : 1;
    return a.companyName.localeCompare(b.companyName);
  });

  return matches;
}
