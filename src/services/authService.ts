import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import { auth, db } from './firebase';
import {
  isAdminAccount,
  isCompanyAccount,
} from '../constants/categories';
import { AppRole, UserProfile } from '../types/models';

export interface RegisterPayload {
  companyName: string;
  ownerName: string;
  email: string;
  phone: string;
  userType: 'customer' | 'manufacturer';
  password: string;
  specializations: string[];
}

export function resolveAppRole(profile: UserProfile | null, email?: string | null): AppRole | null {
  if (!profile && !email) return null;
  if (isAdminAccount(profile, email)) return 'admin';
  if (profile && isCompanyAccount(profile)) return 'company';
  if (profile) {
    const userType = String(profile.userType || '').trim().toLowerCase();
    const role = String(profile.role || '').trim().toLowerCase();
    if (userType === 'customer' || role === 'customer' || role === 'customer / business') {
      return 'customer';
    }
  }
  return 'customer';
}

export function getDisplayName(profile: UserProfile | null): string {
  if (!profile) return 'User';
  return (
    profile.ownerName ||
    profile.name ||
    profile.fullName ||
    profile.companyName ||
    profile.email ||
    'User'
  );
}

export async function fetchUserProfile(uid: string): Promise<UserProfile | null> {
  const snap = await getDoc(doc(db, 'users', uid));
  if (!snap.exists()) return null;
  return { uid, ...(snap.data() as Record<string, any>) };
}

export async function registerUser(payload: RegisterPayload): Promise<void> {
  const isCompany = payload.userType === 'manufacturer';
  if (isCompany && payload.specializations.length === 0) {
    throw new Error('Please select at least one manufacturing specialization.');
  }

  const cred = await createUserWithEmailAndPassword(auth, payload.email.trim(), payload.password);
  const uid = cred.user.uid;

  await setDoc(doc(db, 'users', uid), {
    companyName: payload.companyName.trim(),
    ownerName: payload.ownerName.trim(),
    email: payload.email.trim(),
    phone: payload.phone.trim(),
    userType: isCompany ? 'manufacturer' : 'customer',
    role: isCompany ? 'Manufacturer' : 'Customer',
    status: 'pending',
    verified: false,
    address: '',
    about: '',
    specializations: isCompany ? payload.specializations : [],
    specialization: isCompany ? payload.specializations.join(', ') : '',
    createdAt: new Date().toISOString(),
  });

  // Sign out so pending accounts wait for admin verification before entering the app
  await signOut(auth);
}

export async function loginAndValidateUser(
  email: string,
  password: string
): Promise<{ profile: UserProfile; role: AppRole }> {
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  const user = cred.user;

  const profile = await fetchUserProfile(user.uid);
  if (isAdminAccount(profile, user.email)) {
    const adminProfile: UserProfile = profile || {
      uid: user.uid,
      email: user.email || email.trim(),
      ownerName: 'Admin',
      role: 'Admin',
      status: 'active',
      verified: true,
    };
    return { profile: adminProfile, role: 'admin' };
  }

  if (!profile) {
    await signOut(auth);
    throw new Error('User profile not found. Please contact admin.');
  }

  const status = String(profile.status || 'pending').trim().toLowerCase();
  const verified = profile.verified === true;

  if (status === 'rejected') {
    await signOut(auth);
    throw new Error('Your account has been rejected by Admin. Please contact Admin for more information.');
  }
  if (status === 'suspended' || profile.suspended === true) {
    await signOut(auth);
    throw new Error('Your account has been suspended by Admin. Please contact Admin.');
  }
  if (status === 'pending') {
    await signOut(auth);
    throw new Error('Your account is waiting for Admin verification. You can log in after approval.');
  }
  if (status !== 'active' && status !== 'approved') {
    await signOut(auth);
    throw new Error('Your account is not approved yet. Please contact Admin.');
  }
  if (status === 'approved' && !verified) {
    await signOut(auth);
    throw new Error('Your account approval is incomplete. Please contact Admin.');
  }

  const role = resolveAppRole(profile, user.email);
  if (!role) {
    await signOut(auth);
    throw new Error('Account type not recognized. Please contact Admin.');
  }

  return { profile, role };
}

export async function updateOwnProfile(
  uid: string,
  updates: {
    ownerName: string;
    phone: string;
    address: string;
    about: string;
    specializations?: string[];
  },
  isCompany: boolean
): Promise<void> {
  // Explicitly NEVER include status, verified, role, or userType (enforced by firestore.rules)
  const payload: Record<string, any> = {
    ownerName: updates.ownerName.trim(),
    phone: updates.phone.trim(),
    address: updates.address.trim(),
    about: updates.about.trim(),
  };

  if (isCompany && updates.specializations) {
    payload.specializations = updates.specializations;
    payload.specialization = updates.specializations.join(', ');
  }

  await updateDoc(doc(db, 'users', uid), payload);
}

export async function logoutUser(): Promise<void> {
  await signOut(auth);
}
