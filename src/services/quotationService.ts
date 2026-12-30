import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  runTransaction,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import { db } from './firebase';
import { formatTimestampMs } from '../constants/tracking';
import { QuotationItem, RequirementItem, UserProfile } from '../types/models';

export function normalizeQuotationStatus(status?: string | null): 'waiting' | 'accepted' | 'rejected' {
  const clean = String(status || 'Waiting').trim().toLowerCase();
  if (clean === 'accepted') return 'accepted';
  if (clean === 'rejected') return 'rejected';
  return 'waiting';
}

export async function fetchCustomerQuotations(customerId: string): Promise<QuotationItem[]> {
  if (!customerId) return [];
  const snap = await getDocs(
    query(collection(db, 'quotations'), where('customerId', '==', customerId))
  );
  const list: QuotationItem[] = [];
  snap.forEach((d) => list.push({ id: d.id, ...(d.data() as any) }));
  list.sort((a, b) => formatTimestampMs(b.createdAt) - formatTimestampMs(a.createdAt));
  return list;
}

export async function fetchManufacturerQuotations(manufacturerId: string): Promise<QuotationItem[]> {
  if (!manufacturerId) return [];
  const snap = await getDocs(
    query(collection(db, 'quotations'), where('manufacturerId', '==', manufacturerId))
  );
  const list: QuotationItem[] = [];
  snap.forEach((d) => list.push({ id: d.id, ...(d.data() as any) }));
  list.sort((a, b) => formatTimestampMs(b.createdAt) - formatTimestampMs(a.createdAt));
  return list;
}

export async function submitQuotation(params: {
  requirement: RequirementItem;
  manufacturer: UserProfile;
  price: number;
  delivery: string;
  description: string;
  rating?: number;
}): Promise<string> {
  const { requirement, manufacturer, price, delivery, description, rating = 5 } = params;
  const customerId = requirement.userId;
  if (!customerId) throw new Error('Requirement owner not found.');
  if (customerId === manufacturer.uid) {
    throw new Error('You cannot submit a quotation for your own requirement.');
  }

  const manufacturerName =
    manufacturer.companyName || manufacturer.ownerName || manufacturer.email || 'Manufacturer';
  const requirementTitle = requirement.title || requirement.requirementTitle || 'Requirement';

  const quotationRef = await addDoc(collection(db, 'quotations'), {
    requirementId: requirement.id,
    requirementTitle,
    requirementCategory: requirement.category || '',
    requirementDescription: requirement.description || '',
    customerId,
    customerName: requirement.customerEmail || '',
    customerEmail: requirement.customerEmail || '',
    manufacturerId: manufacturer.uid,
    manufacturerName,
    manufacturerEmail: manufacturer.email || '',
    price,
    delivery: delivery.trim(),
    rating,
    description: description.trim(),
    status: 'Waiting',
    createdAt: serverTimestamp(),
  });

  await addDoc(collection(db, 'notifications'), {
    userId: customerId,
    type: 'new_quotation',
    title: 'New Quotation Received',
    message: `${manufacturerName} submitted a quotation for "${requirementTitle}" (₹${price.toLocaleString('en-IN')}).`,
    requirementId: requirement.id,
    requirementTitle,
    quotationId: quotationRef.id,
    actionUrl: 'received-quotations.html',
    actionLabel: 'Review Quotation',
    read: false,
    createdAt: serverTimestamp(),
  });

  return quotationRef.id;
}

export async function acceptQuotation(quotationId: string, currentUserId: string): Promise<void> {
  const quotationRef = doc(db, 'quotations', quotationId);
  const preSnap = await getDoc(quotationRef);
  if (!preSnap.exists()) throw new Error('Quotation not found.');

  const preData = preSnap.data() || {};
  if (preData.customerId !== currentUserId) {
    throw new Error('Only the customer who posted this requirement can accept its quotation.');
  }

  const requirementId = preData.requirementId;
  if (!requirementId) throw new Error('Requirement ID is missing from this quotation.');

  // Check siblings to prevent duplicate acceptance
  const siblingSnap = await getDocs(
    query(collection(db, 'quotations'), where('requirementId', '==', requirementId))
  );
  siblingSnap.forEach((sibDoc) => {
    if (normalizeQuotationStatus(sibDoc.data().status) === 'accepted') {
      if (sibDoc.id === quotationId) {
        throw new Error('This quotation has already been accepted.');
      }
      throw new Error('Another quotation has already been accepted for this requirement.');
    }
  });

  const requirementRef = doc(db, 'requirements', requirementId);
  const orderRef = doc(db, 'manufacturingOrders', requirementId);
  const notifRef = doc(db, 'notifications', `quote_accepted_${quotationId}`);

  await runTransaction(db, async (tx) => {
    const qSnap = await tx.get(quotationRef);
    if (!qSnap.exists()) throw new Error('Quotation not found.');

    const qData = qSnap.data() || {};
    if (qData.customerId !== currentUserId) {
      throw new Error('Unauthorized: You do not own this quotation.');
    }

    const qStatus = normalizeQuotationStatus(qData.status);
    if (qStatus === 'accepted') throw new Error('This quotation has already been accepted.');
    if (qStatus === 'rejected') throw new Error('A rejected quotation cannot be accepted.');

    const reqSnap = await tx.get(requirementRef);
    if (!reqSnap.exists()) throw new Error('Associated requirement not found.');
    const reqData = reqSnap.data() || {};
    if (reqData.userId && reqData.userId !== currentUserId) {
      throw new Error('Unauthorized: You do not own the requirement.');
    }
    if (
      reqData.acceptedQuotationId ||
      String(reqData.status || '').trim().toLowerCase() === 'accepted'
    ) {
      throw new Error('Only one quotation can be accepted per requirement.');
    }

    const orderSnap = await tx.get(orderRef);
    if (orderSnap.exists()) {
      throw new Error('A manufacturing order already exists for this requirement.');
    }

    const requirementTitle = qData.requirementTitle || reqData.title || 'the requirement';
    const manufacturerId = qData.manufacturerId || '';
    const manufacturerName = qData.manufacturerName || qData.companyName || 'Manufacturer';

    tx.update(quotationRef, {
      status: 'Accepted',
      updatedAt: serverTimestamp(),
      acceptedAt: serverTimestamp(),
      respondedBy: currentUserId,
      manufacturingOrderId: requirementId,
      manufacturingStage: 'Order Confirmed',
      manufacturingStagesCompleted: ['Order Confirmed'],
      manufacturingNotes: 'Order confirmed. Manufacturing process initialized.',
      manufacturingUpdatedAt: serverTimestamp(),
      manufacturingHistory: [
        {
          stage: 'Order Confirmed',
          note: 'Order confirmed by customer.',
          timestamp: new Date().toISOString(),
        },
      ],
    });

    tx.update(requirementRef, {
      status: 'Accepted',
      acceptedQuotationId: quotationId,
      acceptedManufacturerId: manufacturerId,
      acceptedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    tx.set(orderRef, {
      requirementId,
      quotationId,
      customerId: currentUserId,
      customerName: qData.customerName || '',
      manufacturerId,
      manufacturerName,
      requirementTitle,
      price: qData.price || '',
      delivery: qData.delivery || '',
      currentStage: 'Order Confirmed',
      stagesCompleted: ['Order Confirmed'],
      status: 'Active',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    if (manufacturerId) {
      tx.set(notifRef, {
        userId: manufacturerId,
        type: 'quotation_accepted',
        title: 'Quotation Accepted',
        message: `Your quotation for "${requirementTitle}" has been accepted.`,
        quotationId,
        requirementId,
        requirementTitle,
        customerId: currentUserId,
        actionUrl: 'tracking.html',
        actionLabel: 'Track Manufacturing',
        read: false,
        createdAt: serverTimestamp(),
      });
    }
  });
}

export async function rejectQuotation(quotationId: string, currentUserId: string): Promise<void> {
  const quotationRef = doc(db, 'quotations', quotationId);
  const notifRef = doc(db, 'notifications', `quote_rejected_${quotationId}`);

  await runTransaction(db, async (tx) => {
    const qSnap = await tx.get(quotationRef);
    if (!qSnap.exists()) throw new Error('Quotation not found.');
    const qData = qSnap.data() || {};
    if (qData.customerId !== currentUserId) {
      throw new Error('Only the requirement owner can reject this quotation.');
    }

    const qStatus = normalizeQuotationStatus(qData.status);
    if (qStatus === 'accepted') throw new Error('An accepted quotation cannot be rejected.');
    if (qStatus === 'rejected') throw new Error('This quotation has already been rejected.');

    tx.update(quotationRef, {
      status: 'Rejected',
      updatedAt: serverTimestamp(),
      rejectedAt: serverTimestamp(),
      respondedBy: currentUserId,
    });

    const manufacturerId = qData.manufacturerId || '';
    const requirementTitle = qData.requirementTitle || 'the requirement';
    if (manufacturerId) {
      tx.set(notifRef, {
        userId: manufacturerId,
        type: 'quotation_rejected',
        title: 'Quotation Rejected',
        message: `Your quotation for "${requirementTitle}" was not selected.`,
        quotationId,
        requirementId: qData.requirementId || '',
        requirementTitle,
        customerId: currentUserId,
        actionUrl: 'submitted-quotations.html',
        actionLabel: 'View Quotations',
        read: false,
        createdAt: serverTimestamp(),
      });
    }
  });
}
