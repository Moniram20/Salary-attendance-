import { initializeApp } from 'firebase/app';
import { 
  getAuth, 
  GoogleAuthProvider, 
  signInWithPopup, 
  signOut,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  updateProfile,
  User
} from 'firebase/auth';
import { getFirestore, doc, getDoc, setDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import { UserProfile, UserRole } from '../types';
import firebaseConfigModule from '../../firebase-applet-config.json';

const firebaseConfig = firebaseConfigModule as {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  databaseURL?: string;
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const storage = getStorage(app);
export const auth = getAuth();
export const googleProvider = new GoogleAuthProvider();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  }
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  }
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export const signInWithGoogle = () => signInWithPopup(auth, googleProvider);
export const logout = () => signOut(auth);

export const signUpWithEmail = async (email: string, password: string, name: string, role: UserRole = 'admin') => {
  console.log(`[PROFILE] Signing up ${email} with role: ${role}`);
  
  // Step 1: Create the Auth User
  const userCredential = await createUserWithEmailAndPassword(auth, email, password);
  const user = userCredential.user;

  try {
    // Step 2: Set Display Name
    await updateProfile(user, { displayName: name });
    
    // Step 3: Authorization Check (if employee)
    if (role === 'employee') {
      const q = query(collection(db, 'employees'), where('email', '==', email));
      const snap = await getDocs(q);
      
      if (snap.empty) {
        // User is signed up in Auth, but not recognized in HR records
        throw new Error('Access Denied - Your email is not registered in the employee database. Please contact an admin.');
      }
    }

    // Step 4: Create User Profile in Firestore
    const profile: UserProfile = {
      uid: user.uid,
      email,
      name,
      role,
      createdAt: new Date().toISOString()
    };
    await setDoc(doc(db, 'users', profile.uid), profile);
    console.log(`[PROFILE] Profile created successfully for ${email}`);
    
    return { user, profile };
  } catch (err) {
    // If profile creation or authorization fails, we should ideally clean up
    // but at minimum we must throw to the UI
    console.error('[PROFILE] Signup supplement failed:', err);
    throw err;
  }
};

export const getUserProfile = async (uid: string): Promise<UserProfile | null> => {
  const docRef = doc(db, 'users', uid);
  const docSnap = await getDoc(docRef);
  if (docSnap.exists()) {
    return docSnap.data() as UserProfile;
  }
  return null;
};

export const initializeGoogleProfile = async (user: User): Promise<UserProfile | 'DENIED'> => {
  console.log(`[PROFILE] Initializing Google Profile for ${user.email}...`);
  const existing = await getUserProfile(user.uid);
  if (existing) {
    console.log(`[PROFILE] Existing profile found with role: ${existing.role}`);
    return existing;
  }

  // Check if they are a registered employee
  console.log(`[PROFILE] No existing profile. Checking if ${user.email} is a registered employee...`);
  const q = query(collection(db, 'employees'), where('email', '==', user.email));
  const snap = await getDocs(q);
  
  if (snap.empty) {
    console.warn(`[PROFILE] Access Denied: Email ${user.email} not found in employees list.`);
    return 'DENIED';
  }

  const profile: UserProfile = {
    uid: user.uid,
    email: user.email || '',
    name: user.displayName || 'Google User',
    role: 'employee',
    createdAt: new Date().toISOString()
  };
  console.log(`[PROFILE] Authorized employee found. Creating role: employee`);
  await setDoc(doc(db, 'users', user.uid), profile);
  return profile;
};

export const signInWithEmail = (email: string, password: string) => 
  signInWithEmailAndPassword(auth, email, password);

export const resetPassword = (email: string) => 
  sendPasswordResetEmail(auth, email);
