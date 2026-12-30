import {
  addDoc,
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDocs,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from './firebase';
import { formatTimestampMs } from '../constants/tracking';
import { ProductItem, ServiceItem } from '../types/models';

// PRODUCTS
export async function fetchMyProducts(userId: string): Promise<ProductItem[]> {
  const snap = await getDocs(query(collection(db, 'products'), where('userId', '==', userId)));
  const list: ProductItem[] = [];
  snap.forEach((d) => list.push({ id: d.id, ...(d.data() as any) }));
  list.sort((a, b) => formatTimestampMs(b.createdAt) - formatTimestampMs(a.createdAt));
  return list;
}

export async function saveProduct(params: {
  id?: string;
  userId: string;
  ownerEmail: string;
  productName: string;
  category: string;
  description: string;
  price: number;
  quantity: number;
  productImage?: string;
  productImageName?: string;
  productImageType?: string;
  removeImage?: boolean;
}): Promise<void> {
  const baseData: Record<string, any> = {
    productName: params.productName.trim(),
    category: params.category.trim(),
    description: params.description.trim(),
    price: params.price,
    quantity: params.quantity,
  };

  if (params.productImage) {
    baseData.productImage = params.productImage;
    baseData.productImageName = params.productImageName || '';
    baseData.productImageType = params.productImageType || 'image/jpeg';
  }

  if (params.id) {
    const updateData: Record<string, any> = {
      ...baseData,
      updatedAt: serverTimestamp(),
    };
    if (params.removeImage && !params.productImage) {
      updateData.productImage = deleteField();
      updateData.productImageName = deleteField();
      updateData.productImageType = deleteField();
    }
    await updateDoc(doc(db, 'products', params.id), updateData);
  } else {
    await addDoc(collection(db, 'products'), {
      ...baseData,
      userId: params.userId,
      ownerEmail: params.ownerEmail,
      createdAt: serverTimestamp(),
    });
  }
}

export async function deleteProductById(id: string): Promise<void> {
  await deleteDoc(doc(db, 'products', id));
}

// SERVICES
export async function fetchAllServices(): Promise<ServiceItem[]> {
  const snap = await getDocs(collection(db, 'services'));
  const list: ServiceItem[] = [];
  snap.forEach((d) => list.push({ id: d.id, ...(d.data() as any) }));
  list.sort((a, b) => formatTimestampMs(b.createdAt) - formatTimestampMs(a.createdAt));
  return list;
}

export async function saveService(params: {
  id?: string;
  userId: string;
  ownerEmail: string;
  serviceName: string;
  category: string;
  price: number;
  description: string;
}): Promise<void> {
  if (params.id) {
    await updateDoc(doc(db, 'services', params.id), {
      serviceName: params.serviceName.trim(),
      category: params.category.trim(),
      price: params.price,
      description: params.description.trim(),
      updatedAt: serverTimestamp(),
    });
  } else {
    await addDoc(collection(db, 'services'), {
      serviceName: params.serviceName.trim(),
      category: params.category.trim(),
      price: params.price,
      description: params.description.trim(),
      userId: params.userId,
      ownerEmail: params.ownerEmail,
      createdAt: serverTimestamp(),
    });
  }
}

export async function deleteServiceById(id: string): Promise<void> {
  await deleteDoc(doc(db, 'services', id));
}
