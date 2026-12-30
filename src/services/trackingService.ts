import {
  addDoc,
  arrayUnion,
  collection,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from './firebase';
import {
  formatTimestampMs,
  getStageIndex,
  MANUFACTURING_STAGES,
} from '../constants/tracking';
import { QuotationItem } from '../types/models';

export function subscribeOrdersForRole(
  userId: string,
  role: 'customer' | 'company',
  onUpdate: (orders: QuotationItem[]) => void,
  onError?: (err: Error) => void
): () => void {
  const field = role === 'customer' ? 'customerId' : 'manufacturerId';
  const q = query(collection(db, 'quotations'), where(field, '==', userId));

  return onSnapshot(
    q,
    (snap) => {
      const orders: QuotationItem[] = [];
      snap.forEach((docSnap) => {
        const data = docSnap.data() || {};
        if (String(data.status || '').trim().toLowerCase() === 'accepted') {
          orders.push({ id: docSnap.id, ...(data as any) });
        }
      });
      orders.sort(
        (a, b) =>
          formatTimestampMs(b.manufacturingUpdatedAt || b.createdAt) -
          formatTimestampMs(a.manufacturingUpdatedAt || a.createdAt)
      );
      onUpdate(orders);
    },
    (err) => {
      if (onError) onError(err);
    }
  );
}

export async function updateManufacturingStage(params: {
  quotation: QuotationItem;
  newStage: string;
  note: string;
}): Promise<void> {
  const { quotation, newStage, note } = params;
  const stageIdx = getStageIndex(newStage);
  const completedStages = MANUFACTURING_STAGES.slice(0, stageIdx + 1);
  const trimmedNote = note.trim() || `Stage updated to ${newStage}.`;

  await updateDoc(doc(db, 'quotations', quotation.id), {
    manufacturingStage: newStage,
    manufacturingStagesCompleted: completedStages,
    manufacturingNotes: trimmedNote,
    manufacturingUpdatedAt: serverTimestamp(),
    manufacturingHistory: arrayUnion({
      stage: newStage,
      note: trimmedNote,
      timestamp: new Date().toISOString(),
    }),
  });

  if (quotation.requirementId) {
    try {
      await updateDoc(doc(db, 'manufacturingOrders', quotation.requirementId), {
        currentStage: newStage,
        stagesCompleted: completedStages,
        status: newStage === 'Delivered' ? 'Completed' : 'Active',
        notes: trimmedNote,
        updatedAt: serverTimestamp(),
      });
    } catch {
      // Legacy order may not exist in manufacturingOrders
    }
  }

  if (quotation.customerId) {
    await addDoc(collection(db, 'notifications'), {
      userId: quotation.customerId,
      type: 'manufacturing_update',
      title: 'Manufacturing Stage Updated',
      message: `${quotation.manufacturerName || 'Manufacturer'} updated "${quotation.requirementTitle || 'your order'}" to "${newStage}".`,
      requirementId: quotation.requirementId || '',
      quotationId: quotation.id,
      actionUrl: 'tracking.html',
      actionLabel: 'Track Order',
      read: false,
      createdAt: serverTimestamp(),
    });
  }
}
