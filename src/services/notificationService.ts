import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db } from './firebase';
import { companyMatchesCategory, isApprovedActiveCompany } from '../constants/categories';
import { formatTimestampMs } from '../constants/tracking';
import { AppNotification } from '../types/models';

export function getNotificationIcon(type?: string): string {
  if (type === 'matching_requirement') return '🎯';
  if (type === 'new_quotation') return '📨';
  if (type === 'quotation_accepted') return '✅';
  if (type === 'quotation_rejected') return '❌';
  if (type === 'manufacturing_update' || type === 'manufacturing_progress') return '🏭';
  return '🔔';
}

export async function fetchUserNotifications(
  userId: string,
  limitCount = 0
): Promise<{ notifications: AppNotification[]; unreadCount: number }> {
  if (!userId) return { notifications: [], unreadCount: 0 };

  const snap = await getDocs(
    query(collection(db, 'notifications'), where('userId', '==', userId))
  );

  const all: AppNotification[] = [];
  let unreadCount = 0;

  snap.forEach((docSnap) => {
    const data = docSnap.data() || {};
    const isRead = data.read === true;
    if (!isRead) unreadCount++;
    all.push({
      id: docSnap.id,
      ...(data as any),
      userId: data.userId || userId,
      read: isRead,
    });
  });

  all.sort((a, b) => formatTimestampMs(b.createdAt) - formatTimestampMs(a.createdAt));
  return {
    notifications: limitCount > 0 ? all.slice(0, limitCount) : all,
    unreadCount,
  };
}

export function subscribeUnreadNotificationsCount(
  userId: string,
  onUpdate: (count: number) => void
): () => void {
  if (!userId) {
    onUpdate(0);
    return () => {};
  }

  return onSnapshot(
    query(collection(db, 'notifications'), where('userId', '==', userId)),
    (snap) => {
      let unread = 0;
      snap.forEach((d) => {
        if (d.data().read !== true) unread++;
      });
      onUpdate(unread);
    },
    () => onUpdate(0)
  );
}

export async function markNotificationAsRead(notificationId: string): Promise<void> {
  await updateDoc(doc(db, 'notifications', notificationId), {
    read: true,
    readAt: serverTimestamp(),
  });
}

export async function markAllNotificationsAsRead(userId: string): Promise<void> {
  const snap = await getDocs(
    query(collection(db, 'notifications'), where('userId', '==', userId))
  );
  const batch = writeBatch(db);
  let count = 0;
  snap.forEach((d) => {
    if (d.data().read !== true) {
      batch.update(d.ref, { read: true, readAt: serverTimestamp() });
      count++;
    }
  });
  if (count > 0) {
    await batch.commit();
  }
}

export async function notifyMatchingCompaniesForRequirement(params: {
  requirementId: string;
  requirementData: Record<string, any>;
  posterUserId: string;
}): Promise<number> {
  const { requirementId, requirementData, posterUserId } = params;
  const reqCategory = String(requirementData.category || '').trim();
  const reqTitle = String(requirementData.title || 'New Requirement').trim();
  if (!requirementId || !reqCategory) return 0;

  const usersSnap = await getDocs(collection(db, 'users'));
  const targets: string[] = [];

  usersSnap.forEach((userDoc) => {
    if (userDoc.id === posterUserId) return;
    const data = userDoc.data() || {};
    if (!isApprovedActiveCompany(data)) return;
    if (!companyMatchesCategory(data, reqCategory)) return;
    targets.push(userDoc.id);
  });

  let created = 0;
  await Promise.all(
    targets.map(async (companyId) => {
      const notifRef = doc(db, 'notifications', `req_match_${requirementId}_${companyId}`);
      try {
        const existing = await getDoc(notifRef);
        if (existing.exists()) return;
        await setDoc(notifRef, {
          userId: companyId,
          type: 'matching_requirement',
          title: 'New Matching Requirement',
          message: `A new ${reqTitle} requirement has been posted.`,
          requirementId,
          requirementTitle: reqTitle,
          requirementCategory: reqCategory,
          requirementSubcategory: requirementData.subcategory || '',
          customerId: posterUserId,
          dedupeKey: `${requirementId}_${companyId}`,
          actionUrl: `marketplace.html?requirementId=${encodeURIComponent(requirementId)}`,
          submitUrl: `submit_quotation.html?requirementId=${encodeURIComponent(requirementId)}`,
          actionLabel: 'View Requirement / Submit Quotation',
          read: false,
          createdAt: serverTimestamp(),
        });
        created++;
      } catch {
        // Ignore individual failures so requirement posting succeeds
      }
    })
  );

  return created;
}
