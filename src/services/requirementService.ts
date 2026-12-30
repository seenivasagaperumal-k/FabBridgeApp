import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  where,
} from 'firebase/firestore';
import { db } from './firebase';
import { formatTimestampMs } from '../constants/tracking';
import { notifyMatchingCompaniesForRequirement } from './notificationService';
import { RequirementItem } from '../types/models';

export async function fetchAllRequirements(): Promise<RequirementItem[]> {
  const snap = await getDocs(collection(db, 'requirements'));
  const list: RequirementItem[] = [];
  snap.forEach((d) => list.push({ id: d.id, ...(d.data() as any) }));
  list.sort((a, b) => formatTimestampMs(b.createdAt) - formatTimestampMs(a.createdAt));
  return list;
}

export async function fetchMyRequirements(userId: string): Promise<RequirementItem[]> {
  const snap = await getDocs(
    query(collection(db, 'requirements'), where('userId', '==', userId))
  );
  const list: RequirementItem[] = [];
  snap.forEach((d) => list.push({ id: d.id, ...(d.data() as any) }));
  list.sort((a, b) => formatTimestampMs(b.createdAt) - formatTimestampMs(a.createdAt));
  return list;
}

export async function fetchRequirementById(id: string): Promise<RequirementItem | null> {
  const snap = await getDoc(doc(db, 'requirements', id));
  if (!snap.exists()) return null;
  return { id: snap.id, ...(snap.data() as any) };
}

export async function postRequirement(params: {
  userId: string;
  customerEmail: string;
  title: string;
  category: string;
  subcategory: string;
  description: string;
  quantity: string;
  budget: string;
  deadline: string;
  drawingImage?: string;
  drawingName?: string;
  drawingType?: string;
}): Promise<string> {
  const payload: Record<string, any> = {
    userId: params.userId,
    customerEmail: params.customerEmail,
    title: params.title.trim(),
    category: params.category.trim(),
    subcategory: params.subcategory.trim(),
    description: params.description.trim(),
    quantity: params.quantity.trim(),
    budget: params.budget.trim(),
    deadline: params.deadline.trim(),
    status: 'Pending',
    createdAt: new Date().toISOString(),
  };

  if (params.drawingImage) {
    payload.drawingImage = params.drawingImage;
    payload.drawingName = params.drawingName || '';
    payload.drawingType = params.drawingType || 'image/jpeg';
  }

  const ref = await addDoc(collection(db, 'requirements'), payload);

  try {
    await notifyMatchingCompaniesForRequirement({
      requirementId: ref.id,
      requirementData: payload,
      posterUserId: params.userId,
    });
  } catch {
    // Notification failure shouldn't block requirement creation
  }

  return ref.id;
}

export async function deleteRequirementById(requirementId: string): Promise<void> {
  await deleteDoc(doc(db, 'requirements', requirementId));
}
