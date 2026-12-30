import { collection, doc, getDocs, updateDoc } from 'firebase/firestore';
import { db } from './firebase';
import { formatTimestampMs } from '../constants/tracking';
import { QuotationItem, RequirementItem, UserProfile } from '../types/models';

export async function fetchAllUsersAdmin(): Promise<UserProfile[]> {
  const snap = await getDocs(collection(db, 'users'));
  const list: UserProfile[] = [];
  snap.forEach((d) => list.push({ uid: d.id, ...(d.data() as any) }));
  list.sort((a, b) => formatTimestampMs(b.createdAt) - formatTimestampMs(a.createdAt));
  return list;
}

export async function updateUserVerificationAdmin(
  uid: string,
  action: 'approve' | 'reject' | 'suspend'
): Promise<void> {
  const ref = doc(db, 'users', uid);
  if (action === 'approve') {
    await updateDoc(ref, { status: 'approved', verified: true, suspended: false });
  } else if (action === 'reject') {
    await updateDoc(ref, { status: 'rejected', verified: false });
  } else {
    await updateDoc(ref, { status: 'suspended', verified: false, suspended: true });
  }
}

export async function fetchAllQuotationsAdmin(): Promise<QuotationItem[]> {
  const snap = await getDocs(collection(db, 'quotations'));
  const list: QuotationItem[] = [];
  snap.forEach((d) => list.push({ id: d.id, ...(d.data() as any) }));
  list.sort((a, b) => formatTimestampMs(b.createdAt) - formatTimestampMs(a.createdAt));
  return list;
}

export async function fetchAdminOverview(): Promise<{
  usersCount: number;
  pendingCount: number;
  companiesCount: number;
  requirementsCount: number;
  quotationsCount: number;
}> {
  const [uSnap, rSnap, qSnap] = await Promise.all([
    getDocs(collection(db, 'users')),
    getDocs(collection(db, 'requirements')),
    getDocs(collection(db, 'quotations')),
  ]);

  let pendingCount = 0;
  let companiesCount = 0;
  uSnap.forEach((d) => {
    const data = d.data() || {};
    const status = String(data.status || 'pending').toLowerCase();
    const ut = String(data.userType || '').toLowerCase();
    const role = String(data.role || '').toLowerCase();
    if (status === 'pending') pendingCount++;
    if (['company', 'manufacturer', 'service provider'].includes(ut) || ['company', 'manufacturer', 'service provider'].includes(role)) {
      companiesCount++;
    }
  });

  return {
    usersCount: uSnap.size,
    pendingCount,
    companiesCount,
    requirementsCount: rSnap.size,
    quotationsCount: qSnap.size,
  };
}
