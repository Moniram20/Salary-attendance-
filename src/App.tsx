/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  onAuthStateChanged,
  User
} from 'firebase/auth';
import { 
  collection, 
  query, 
  getDocs,
  getDoc,
  where, 
  doc, 
  writeBatch,
  setDoc,
  onSnapshot,
  or
} from 'firebase/firestore';
import { auth, db, logout, getUserProfile, handleFirestoreError, OperationType } from './lib/firebase';
import { Employee, AttendanceDb, OvertimeRecord, AdvanceRecord, RecentActivity, AttendanceType, AttendanceRecord, UserProfile, UserRole, LeaveRequest, Message, AttendanceSettings } from './types';

// Icons & Subcomponents
import { 
  LayoutDashboard, 
  Users, 
  UserCheck, 
  Clock, 
  Wallet, 
  Calculator, 
  FileText,
  CheckCircle,
  LogOut,
  UserCircle,
  Save,
  AlertTriangle,
  ShieldCheck,
  CalendarDays,
  MessageSquare,
  Settings
} from 'lucide-react';

import Dashboard from './components/Dashboard';
import EmployeeDashboard from './components/EmployeeDashboard';
import EmployeeManager from './components/EmployeeManager';
import AttendanceManager from './components/AttendanceManager';
import OvertimeManager from './components/OvertimeManager';
import AdvanceManager from './components/AdvanceManager';
import SalaryCalculator from './components/SalaryCalculator';
import LeaveManager from './components/LeaveManager';
import MessageCenter from './components/MessageCenter';
import Reports from './components/Reports';
import AuthPage from './components/AuthPage';
import SettingsPanel from './components/SettingsPanel';
import SelfieModal from './components/SelfieModal';

type PendingAction = 
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  | { type: 'upsert', collection: string, id: string, data: any }
  | { type: 'delete', collection: string, id: string };

function calculateDistanceInMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371e3; // Earth's radius in meters
  const phi1 = (lat1 * Math.PI) / 180;
  const phi2 = (lat2 * Math.PI) / 180;
  const deltaPhi = ((lat2 - lat1) * Math.PI) / 180;
  const deltaLambda = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
    Math.cos(phi1) * Math.cos(phi2) *
    Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c; // Distance in meters
}

export default function App() {
  // Auth State
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  // Global States
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [attendance, setAttendance] = useState<AttendanceDb>({});
  const [overtime, setOvertime] = useState<OvertimeRecord[]>([]);
  const [advances, setAdvances] = useState<AdvanceRecord[]>([]);
  const [activities, setActivities] = useState<RecentActivity[]>([]);
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [currency, setCurrency] = useState('₹');

  // Manual Save State
  const [pendingActions, setPendingActions] = useState<PendingAction[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const isDirty = pendingActions.length > 0;

  // Active workspace tab state
  const [activeTab, setActiveTab] = useState('dashboard');
  
  // Custom toast notification state
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  
  // Currency selection overlay
  const [showCurrencyDropdown, setShowCurrencyDropdown] = useState(false);

  // Selfie capture states
  const [selfieActionType, setSelfieActionType] = useState<'check-in' | 'check-out' | null>(null);
  const [tempAttendanceData, setTempAttendanceData] = useState<{
    status: 'Present' | 'Half Day';
    checkIn: string;
    checkOut: string;
    empLat?: number;
    empLng?: number;
    distance?: number;
    empId: string;
    adminId: string;
  } | null>(null);

  // Warning for unsaved changes
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isDirty) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  const loadInitialData = async (uid: string, role: UserRole) => {
    try {
      if (role === 'admin') {
        const adminId = uid;
        // Employees
        const qEmployees = query(collection(db, 'employees'), where('userId', '==', adminId));
        const resEmployees = await getDocs(qEmployees);
        const employeesData = resEmployees.docs.map(doc => ({ ...doc.data() as Employee }));
        setEmployees(employeesData);

        // Attendance
        const qAttendance = query(collection(db, 'attendance'), where('userId', '==', adminId));
        const resAttendance = await getDocs(qAttendance);
        const attDb: AttendanceDb = {};
        resAttendance.docs.forEach(doc => {
          const att = doc.data() as AttendanceRecord;
          if (!attDb[att.date]) attDb[att.date] = {};
          attDb[att.date][att.employeeId] = att;
        });
        setAttendance(attDb);

        // Overtime
        const qOvertime = query(collection(db, 'overtime'), where('userId', '==', adminId));
        const resOvertime = await getDocs(qOvertime);
        setOvertime(resOvertime.docs.map(doc => ({ ...doc.data() as OvertimeRecord })));

        // Advances
        const qAdvances = query(collection(db, 'advances'), where('userId', '==', adminId));
        const resAdvances = await getDocs(qAdvances);
        setAdvances(resAdvances.docs.map(doc => ({ ...doc.data() as AdvanceRecord })));

        // Activities
        const qActivities = query(collection(db, 'activities'), where('userId', '==', adminId));
        const resActivities = await getDocs(qActivities);
        const activitiesData = resActivities.docs.map(doc => ({ ...doc.data() as RecentActivity }));
        activitiesData.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
        setActivities(activitiesData.slice(0, 50));

        // Leave Requests
        const qLeave = query(collection(db, 'leave_requests'), where('userId', '==', adminId));
        const resLeave = await getDocs(qLeave);
        setLeaveRequests(resLeave.docs.map(doc => doc.data() as LeaveRequest));

        // Messages
        const qMsg = query(collection(db, 'messages'), where('userId', '==', adminId));
        const resMsg = await getDocs(qMsg);
        setMessages(resMsg.docs.map(doc => doc.data() as Message));
      } else {
        const qEmployeesEmp = query(collection(db, 'employees'), where('email', '==', auth.currentUser?.email));
        const resEmployees = await getDocs(qEmployeesEmp);
        const empRec = resEmployees.docs[0]?.data() as Employee;
        
        if (empRec) {
          setEmployees([empRec]);
          const qAtt = query(collection(db, 'attendance'), where('employeeEmail', '==', auth.currentUser?.email));
          const resAtt = await getDocs(qAtt);
          const attDb: AttendanceDb = {};
          resAtt.docs.forEach(doc => {
            const att = doc.data() as AttendanceRecord;
            if (!attDb[att.date]) attDb[att.date] = {};
            attDb[att.date][att.employeeId] = att;
          });
          setAttendance(attDb);

          const qOt = query(collection(db, 'overtime'), where('employeeEmail', '==', auth.currentUser?.email));
          const resOt = await getDocs(qOt);
          setOvertime(resOt.docs.map(doc => doc.data() as OvertimeRecord));

          const qAdv = query(collection(db, 'advances'), where('employeeEmail', '==', auth.currentUser?.email));
          const resAdv = await getDocs(qAdv);
          setAdvances(resAdv.docs.map(doc => doc.data() as AdvanceRecord));

          // Personal Leave Requests
          const qLeave = query(collection(db, 'leave_requests'), where('employeeEmail', '==', auth.currentUser?.email));
          const resLeave = await getDocs(qLeave);
          setLeaveRequests(resLeave.docs.map(doc => doc.data() as LeaveRequest));

          // Messages
          const qMsg = query(collection(db, 'messages'), 
            where('userId', '==', empRec.userId),
            where('recipientId', 'in', [empRec.id, 'admin'])
          );
          const resMsg = await getDocs(qMsg);
          // Filter client side because Firestore 'in' with another filter is tricky without complex indexes
          const filteredMsgs = resMsg.docs
            .map(doc => doc.data() as Message)
            .filter(m => m.senderEmail === auth.currentUser?.email || m.recipientId === empRec.id);
          setMessages(filteredMsgs);
        }
      }
    } catch (err) {
      console.error("Initial data load failed", err);
    }
  };

  /**
   * SYSTEM FLOW DOCUMENTATION:
   * 
   * 1. Authentication: 
   *    Users log in via AuthPage.tsx using Email or Google.
   * 
   * 2. Role Decision:
   *    - The system looks up the user's UID in the 'users' collection in Firestore.
   *    - If role is 'admin', they get the full dashboard.
   *    - If role is 'employee', they get a limited portal.
   *    - Role mapping is created during Signup or the first Google login (if pre-authorized as employee).
   * 
   * 3. Navigation/Routing Logic:
   *    - Condition used: {userProfile?.role === 'admin' ? <Dashboard /> : <EmployeeDashboard />}
   *    - File controlling this: src/App.tsx (this file)
   */

  // Auth Listener & Initial Fetch
  useEffect(() => {
    let unsubscribeAttendance: (() => void) | null = null;
    let unsubscribeLeave: (() => void) | null = null;
    let unsubscribeMessages: (() => void) | null = null;
    
    const unsubscribeAuth = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (unsubscribeAttendance) unsubscribeAttendance();
      if (unsubscribeLeave) unsubscribeLeave();
      if (unsubscribeMessages) unsubscribeMessages();
      
      unsubscribeAttendance = null;
      unsubscribeLeave = null;
      unsubscribeMessages = null;

      if (currentUser) {
        // FLOW START: User authenticated successfully
        const profile = await getUserProfile(currentUser.uid);
        setUserProfile(profile);
        
        // SYSTEM DECISION: Redirect based on Firestore role
        if (profile?.role === 'admin') {
          console.log(`%c[AUTH] User logged in as Admin (${currentUser.email}) → redirecting to Admin Dashboard`, 'color: #2563eb; font-weight: bold');
        } else if (profile?.role === 'employee') {
          console.log(`%c[AUTH] User logged in as Employee (${currentUser.email}) → redirecting to Employee Dashboard`, 'color: #059669; font-weight: bold');
        } else {
          console.warn(`[AUTH] User profile not found for ${currentUser.email}. Check Firestore 'users' collection.`);
        }

        await loadInitialData(currentUser.uid, profile?.role || 'employee');

        // Real-time Attendance Listener
        const qAtt = profile?.role === 'admin' 
          ? query(collection(db, 'attendance'), where('userId', '==', currentUser.uid))
          : query(collection(db, 'attendance'), where('employeeEmail', '==', currentUser.email));

        unsubscribeAttendance = onSnapshot(qAtt, (snapshot) => {
          const attDb: AttendanceDb = {};
          snapshot.docs.forEach(doc => {
            const att = doc.data() as AttendanceRecord;
            if (!attDb[att.date]) attDb[att.date] = {};
            attDb[att.date][att.employeeId] = att;
          });
          setAttendance(attDb);
        }, (error) => handleFirestoreError(error, OperationType.LIST, 'attendance'));

        // Real-time Leave Listener
        const qLeave = profile?.role === 'admin'
          ? query(collection(db, 'leave_requests'), where('userId', '==', currentUser.uid))
          : query(collection(db, 'leave_requests'), where('employeeEmail', '==', currentUser.email));
        
        unsubscribeLeave = onSnapshot(qLeave, (snapshot) => {
          setLeaveRequests(snapshot.docs.map(doc => doc.data() as LeaveRequest));
        }, (error) => handleFirestoreError(error, OperationType.LIST, 'leave_requests'));

        // Real-time Messages Listener
        const qMsg = profile?.role === 'admin'
          ? query(collection(db, 'messages'), where('userId', '==', currentUser.uid))
          : query(collection(db, 'messages'), or(
              where('senderEmail', '==', currentUser.email),
              where('recipientEmail', '==', currentUser.email)
            ));
        
        unsubscribeMessages = onSnapshot(qMsg, (snapshot) => {
          const all = snapshot.docs.map(doc => doc.data() as Message);
          setMessages(all); // Sorting and further grouping is handled in MessageCenter
        }, (error) => handleFirestoreError(error, OperationType.LIST, 'messages'));
      } else {
        setUserProfile(null);
        setEmployees([]);
        setAttendance({});
        setOvertime([]);
        setAdvances([]);
        setActivities([]);
        setLeaveRequests([]);
        setMessages([]);
        setPendingActions([]);
      }
      setLoading(false);
    });
    return () => {
      unsubscribeAuth();
      if (unsubscribeAttendance) unsubscribeAttendance();
      if (unsubscribeLeave) unsubscribeLeave();
      if (unsubscribeMessages) unsubscribeMessages();
    };
  }, []);

  const handleSaveChanges = async () => {
    if (!user || pendingActions.length === 0) return;
    setIsSaving(true);
    try {
      const batchLimit = 450; // Safety threshold
      let batch = writeBatch(db);
      let count = 0;

      for (const action of pendingActions) {
        const docRef = doc(db, action.collection, action.id);
        if (action.type === 'upsert') {
          batch.set(docRef, action.data);
        } else {
          batch.delete(docRef);
        }
        count++;

        if (count >= batchLimit) {
          await batch.commit();
          batch = writeBatch(db);
          count = 0;
        }
      }

      if (count > 0) {
        await batch.commit();
      }

      setPendingActions([]);
      triggerNotification('All changes saved to cloud', 'success');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Save failed';
      triggerNotification(message, 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const trackAction = (action: PendingAction) => {
    setPendingActions(prev => {
      // Remove existing pending action for the same ID in the same collection
      const filtered = prev.filter(a => !(a.collection === action.collection && a.id === action.id));
      return [...filtered, action];
    });
  };

  // Display toast alerts
  const triggerNotification = (message: string, type: 'success' | 'error') => {
    setNotification({ message, type });
  };

  // Auto-expire notification logs after 3 seconds
  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => {
        setNotification(null);
      }, 3500);
      return () => clearTimeout(timer);
    }
  }, [notification]);

  // Activities Helper
  const logActivity = (type: RecentActivity['type'], message: string) => {
    if (!user) return;
    const id = `act-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
    const newAct: RecentActivity = {
      id,
      type,
      message,
      timestamp: new Date().toISOString(),
    };
    setActivities(prev => [newAct, ...prev].slice(0, 50));
    trackAction({ 
      type: 'upsert', 
      collection: 'activities', 
      id, 
      data: { ...newAct, userId: user.uid } 
    });
  };

  // Employee Operations
  const handleAddEmployee = (newEmpData: Omit<Employee, 'id'>) => {
    if (!user) return;
    const numericIds = employees
      .map(emp => parseInt(emp.id.replace('EMP-', ''), 10))
      .filter(id => !isNaN(id));
    const nextNum = numericIds.length > 0 ? Math.max(...numericIds) + 1 : 101;
    const newId = `EMP-${nextNum}`;

    const newEmp: Employee = {
      id: newId,
      ...newEmpData,
    };

    setEmployees(prev => [...prev, newEmp]);
    const msg = `Registered new worker: ${newEmp.name} (${newId})`;
    logActivity('employee_add', msg);
    triggerNotification(msg, 'success');
    trackAction({ 
      type: 'upsert', 
      collection: 'employees', 
      id: newId, 
      data: { ...newEmp, userId: user.uid } 
    });
  };

  const handleEditEmployee = (editedEmp: Employee) => {
    if (!user) return;
    setEmployees(prev => prev.map(e => e.id === editedEmp.id ? editedEmp : e));
    const msg = `Updated details for ${editedEmp.name} (${editedEmp.id})`;
    logActivity('employee_add', msg);
    triggerNotification(msg, 'success');
    trackAction({ 
      type: 'upsert', 
      collection: 'employees', 
      id: editedEmp.id, 
      data: { ...editedEmp, userId: user.uid } 
    });
  };

  const handleDeleteEmployee = (id: string) => {
    if (!user) return;
    const empToDelete = employees.find(e => e.id === id);
    if (!empToDelete) return;

    setEmployees(prev => prev.filter(e => e.id !== id));
    
    // Clean up related local states
    setOvertime(prev => prev.filter(ot => ot.employeeId !== id));
    setAdvances(prev => prev.filter(adv => adv.employeeId !== id));
    setAttendance(prev => {
      const next = { ...prev };
      Object.keys(next).forEach(date => {
        if (next[date][id]) {
          delete next[date][id];
        }
      });
      return next;
    });

    const msg = `Wiped worker ${empToDelete.name} and related records`;
    logActivity('employee_delete', msg);
    triggerNotification(msg, 'success');

    // Track deletions for batch
    trackAction({ type: 'delete', collection: 'employees', id });
    
    // Deleting related records in cloud is complex, but for this app 
    // we'll track those too as they are removed from state
    overtime.filter(ot => ot.employeeId === id).forEach(ot => {
      trackAction({ type: 'delete', collection: 'overtime', id: ot.id });
    });
    advances.filter(adv => adv.employeeId === id).forEach(adv => {
      trackAction({ type: 'delete', collection: 'advances', id: adv.id });
    });
    Object.keys(attendance).forEach(date => {
      if (attendance[date][id]) {
        trackAction({ type: 'delete', collection: 'attendance', id: attendance[date][id].id });
      }
    });
  };

  // Attendance Operations
  const handleModifyAttendance = (date: string, employeeId: string, status: AttendanceType | null, checkIn?: string, checkOut?: string) => {
    if (!user) return;
    const docId = `${date}_${employeeId}`;
    const emp = employees.find(e => e.id === employeeId);
    
    setAttendance(prev => {
      const next = { ...prev };
      if (!next[date]) next[date] = {};

      if (status === null) {
        delete next[date][employeeId];
        trackAction({ type: 'delete', collection: 'attendance', id: docId });
      } else {
        const attRec: AttendanceRecord = {
          id: docId,
          employeeId,
          employeeName: emp?.name || 'Worker',
          employeeEmail: emp?.email || '',
          date,
          status,
          checkInTime: checkIn || '',
          checkOutTime: checkOut || '',
          userId: user.uid
        };
        next[date][employeeId] = attRec;
        trackAction({ type: 'upsert', collection: 'attendance', id: docId, data: attRec });
      }
      return next;
    });
  };

  const handleBulkAttendance = (date: string, records: Record<string, Partial<AttendanceRecord>>) => {
    if (!user) return;
    setAttendance(prev => {
      const next = { ...prev };
      if (!next[date]) next[date] = {};

      Object.keys(records).forEach(empId => {
        const rec = records[empId];
        const docId = `${date}_${empId}`;
        const emp = employees.find(e => e.id === empId);

        if (!rec.status) {
          delete next[date][empId];
          trackAction({ type: 'delete', collection: 'attendance', id: docId });
        } else {
          const attRec: AttendanceRecord = {
            id: docId,
            employeeId: empId,
            employeeName: emp?.name || '',
            employeeEmail: emp?.email || '',
            date,
            status: rec.status as AttendanceType,
            checkInTime: rec.checkInTime || '',
            checkOutTime: rec.checkOutTime || '',
            userId: user.uid
          };
          next[date][empId] = attRec;
          trackAction({ type: 'upsert', collection: 'attendance', id: docId, data: attRec });
        }
      });
      return next;
    });
    logActivity('attendance_mark', `Attendance batch updated on ${date}`);
  };

  // Overtime Operations
  const handleAddOvertime = (newOtData: Omit<OvertimeRecord, 'id'>) => {
    if (!user) return;
    const newId = `OT-${Date.now()}`;
    const emp = employees.find(e => e.id === newOtData.employeeId);
    const newOt: OvertimeRecord = {
      id: newId,
      ...newOtData,
      employeeEmail: emp?.email || '',
      userId: user.uid
    };

    setOvertime(prev => [...prev, newOt]);
    const msg = `Logged ${newOtData.hours} OT hours for ${emp ? emp.name : 'Worker'}`;
    logActivity('overtime_add', msg);
    triggerNotification(msg, 'success');
    trackAction({ 
      type: 'upsert', 
      collection: 'overtime', 
      id: newId, 
      data: { ...newOt } 
    });
  };

  const handleEditOvertime = (editedOt: OvertimeRecord) => {
    if (!user) return;
    const emp = employees.find(e => e.id === editedOt.employeeId);
    setOvertime(prev => prev.map(ot => ot.id === editedOt.id ? { ...editedOt, employeeEmail: emp?.email || '', userId: user.uid } : ot));
    const msg = `Updated OT hours for ${emp ? emp.name : 'Worker'}`;
    logActivity('overtime_add', msg);
    triggerNotification(msg, 'success');
    trackAction({ 
      type: 'upsert', 
      collection: 'overtime', 
      id: editedOt.id, 
      data: { ...editedOt, employeeEmail: emp?.email || '', userId: user.uid } 
    });
  };

  const handleDeleteOvertime = (id: string) => {
    if (!user) return;
    setOvertime(prev => prev.filter(ot => ot.id !== id));
    trackAction({ type: 'delete', collection: 'overtime', id });
  };

  // Advance Operations
  const handleAddAdvance = (newAdvData: Omit<AdvanceRecord, 'id'>) => {
    if (!user) return;
    const newId = `ADV-${Date.now()}`;
    const emp = employees.find(e => e.id === newAdvData.employeeId);
    const newAdv: AdvanceRecord = {
      id: newId,
      ...newAdvData,
      employeeEmail: emp?.email || '',
      userId: user.uid
    };

    setAdvances(prev => [...prev, newAdv]);
    const msg = `Approved advance payout of ${currency}${newAdvData.amount} for ${emp ? emp.name : 'Worker'}`;
    logActivity('advance_add', msg);
    triggerNotification(msg, 'success');
    trackAction({ 
      type: 'upsert', 
      collection: 'advances', 
      id: newId, 
      data: { ...newAdv } 
    });
  };

  const handleEditAdvance = (editedAdv: AdvanceRecord) => {
    if (!user) return;
    const emp = employees.find(e => e.id === editedAdv.employeeId);
    setAdvances(prev => prev.map(adv => adv.id === editedAdv.id ? { ...editedAdv, employeeEmail: emp?.email || '', userId: user.uid } : adv));
    const msg = `Updated cash advance log of ${currency}${editedAdv.amount} for ${emp ? emp.name : 'Worker'}`;
    logActivity('advance_add', msg);
    triggerNotification(msg, 'success');
    trackAction({ 
      type: 'upsert', 
      collection: 'advances', 
      id: editedAdv.id, 
      data: { ...editedAdv, employeeEmail: emp?.email || '', userId: user.uid } 
    });
  };

  const handleDeleteAdvance = (id: string) => {
    if (!user) return;
    setAdvances(prev => prev.filter(adv => adv.id !== id));
    trackAction({ type: 'delete', collection: 'advances', id });
  };

  // Leave & Communication Operations
  const handleAddLeaveRequest = async (newLeave: Omit<LeaveRequest, 'id' | 'status' | 'createdAt'>) => {
    if (!user) return;
    const id = `LR-${Date.now()}`;
    const lr: LeaveRequest = {
      id,
      ...newLeave,
      status: 'pending',
      createdAt: new Date().toISOString()
    };
    
    try {
      await setDoc(doc(db, 'leave_requests', id), lr);
      triggerNotification('Leave request submitted', 'success');
    } catch {
      triggerNotification('Failed to submit request', 'error');
    }
  };

  const handleUpdateLeaveStatus = async (id: string, status: 'approved' | 'rejected') => {
    if (!user || userProfile?.role !== 'admin') return;
    const lr = leaveRequests.find(r => r.id === id);
    if (!lr) return;

    try {
      await setDoc(doc(db, 'leave_requests', id), { ...lr, status });
      triggerNotification(`Request ${status}`, 'success');
    } catch {
      triggerNotification('Failed to update status', 'error');
    }
  };

  const handleSendMessage = async (msgData: Omit<Message, 'id' | 'createdAt'>) => {
    if (!user) return;
    const id = `MSG-${Date.now()}`;
    const msg: Message = {
      id,
      ...msgData,
      createdAt: new Date().toISOString()
    };

    try {
      await setDoc(doc(db, 'messages', id), msg);
    } catch {
      triggerNotification('Failed to send message', 'error');
    }
  };

  const handleSelfieConfirmed = async (photoUrl: string) => {
    if (!tempAttendanceData || !user) return;
    
    const { status, checkIn, checkOut, empLat, empLng, distance, empId, adminId } = tempAttendanceData;
    const today = new Date().toISOString().split('T')[0];
    const docId = `${today}_${empId}`;
    const existingRecord = attendance[today]?.[empId];

    const record: AttendanceRecord = {
      id: docId,
      employeeId: empId,
      employeeName: employees.find(e => e.id === empId)?.name || '',
      employeeEmail: user.email || '',
      date: today,
      status,
      checkInTime: checkIn || existingRecord?.checkInTime || '',
      checkOutTime: checkOut || existingRecord?.checkOutTime || '',
      userId: adminId,
      // Store details in latest fields
      ...(empLat !== undefined && empLng !== undefined && distance !== undefined ? {
        latitude: empLat,
        longitude: empLng,
        distance: parseFloat(distance.toFixed(2)),
      } : {}),
      // Specific check-in values
      inLatitude: checkIn && empLat !== undefined ? empLat : existingRecord?.inLatitude,
      inLongitude: checkIn && empLng !== undefined ? empLng : existingRecord?.inLongitude,
      inDistance: checkIn && distance !== undefined ? parseFloat(distance.toFixed(2)) : existingRecord?.inDistance,
      // Specific check-out values
      outLatitude: checkOut && empLat !== undefined ? empLat : existingRecord?.outLatitude,
      outLongitude: checkOut && empLng !== undefined ? empLng : existingRecord?.outLongitude,
      outDistance: checkOut && distance !== undefined ? parseFloat(distance.toFixed(2)) : existingRecord?.outDistance,
      inSelfieUrl: checkIn ? photoUrl : existingRecord?.inSelfieUrl,
      outSelfieUrl: checkOut ? photoUrl : existingRecord?.outSelfieUrl,
    };

    setAttendance(prev => {
      const next = { ...prev };
      if (!next[today]) next[today] = {};
      next[today][empId] = record;
      return next;
    });

    try {
      await setDoc(doc(db, 'attendance', docId), record);
      const msg = `${checkOut ? 'Shift completed' : 'Checked-in'} successfully!`;
      triggerNotification(msg, 'success');
    } catch (err) {
      console.error("Self attendance save failed", err);
      triggerNotification("Failed to save attendance. Check connection.", "error");
    } finally {
      // Clear temp states
      setSelfieActionType(null);
      setTempAttendanceData(null);
    }
  };

  // Navigation panel targets
  const navigationTabs = userProfile?.role === 'admin' ? [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'employees', label: 'Employees', icon: Users },
    { id: 'attendance', label: 'Attendance', icon: UserCheck },
    { id: 'overtime', label: 'Overtime', icon: Clock },
    { id: 'advances', label: 'Advances', icon: Wallet },
    { id: 'leave', label: 'Leaves', icon: CalendarDays },
    { id: 'messages', label: 'Messages', icon: MessageSquare },
    { id: 'salary', label: 'Salary Calc', icon: Calculator },
    { id: 'reports', label: 'Reports', icon: FileText },
    { id: 'settings', label: 'Settings', icon: Settings },
  ] : [
    { id: 'dashboard', label: 'My Portal', icon: LayoutDashboard },
    { id: 'leave', label: 'My Leaves', icon: CalendarDays },
    { id: 'messages', label: 'Messages', icon: MessageSquare },
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!user) {
    return <AuthPage />;
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row text-slate-800 select-none antialiased">
      
      {/* 1. DESKTOP STEADY SIDEBAR */}
      <aside className="hidden md:flex flex-col w-64 bg-white text-slate-700 border-r border-slate-200 shrink-0 print:hidden select-none">
        
        {/* Brand App Branding */}
        <div className="h-16 flex items-center gap-3 px-6 border-b border-slate-200 bg-slate-50/25">
          <div className="p-1.5 bg-blue-600 rounded-lg text-white shadow-xs">
            <Calculator className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-bold text-sm text-slate-900 leading-tight uppercase tracking-wider">Salary & Attendance</h1>
            <span className="text-[10px] text-blue-600 font-bold uppercase tracking-wider">Cloud Ledger</span>
          </div>
        </div>

        {/* List of tabs */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navigationTabs.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
                  isActive 
                    ? 'bg-blue-600 text-white shadow-sm' 
                    : 'text-slate-600 hover:text-blue-600 hover:bg-slate-50'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* User Info & Logout */}
        <div className="p-4 border-t border-slate-200 bg-slate-50/50 space-y-3">
          <div className="flex items-center gap-3 px-2">
            {user.photoURL ? (
              <img src={user.photoURL} alt={user.displayName || ''} className="w-8 h-8 rounded-full border border-slate-200 shadow-sm" referrerPolicy="no-referrer" />
            ) : (
              <UserCircle className="w-8 h-8 text-slate-400" />
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-1">
                <p className="text-xs font-bold text-slate-900 truncate">{user.displayName || 'User'}</p>
                {userProfile?.role === 'admin' && <ShieldCheck className="w-3 h-3 text-blue-600" />}
              </div>
              <p className="text-[10px] text-slate-400 truncate uppercase font-bold tracking-widest">{userProfile?.role || 'Guest'}</p>
            </div>
          </div>
          
          <button 
            onClick={() => logout()}
            className="w-full flex items-center gap-2 px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-bold text-rose-600 hover:bg-rose-50 hover:border-rose-200 transition cursor-pointer shadow-3xs"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>
        </div>
      </aside>

      {/* 2. BODY CONTENT CANVAS */}
      <div className="flex-1 flex flex-col min-w-0">
        
        {/* Upper Screen Header Bar */}
        <header className="h-16 bg-white border-b border-slate-200/80 px-4 flex items-center justify-between gap-4 shrink-0 shadow-3xs print:hidden">
          
          {/* Mobile Display Branding */}
          <div className="flex items-center gap-2.5 md:hidden">
            <div className="p-2 bg-blue-600 rounded-lg text-white">
              <Calculator className="w-4 h-4" />
            </div>
            <h1 className="font-extrabold text-sm text-slate-900 tracking-tight leading-none uppercase">Salary Calc</h1>
          </div>

          <div className="hidden md:block select-none text-left">
            <p className="text-xs text-slate-400 font-bold uppercase tracking-wider">Active Workspace</p>
            <p className="text-sm font-black text-slate-800">
              {navigationTabs.find(tab => tab.id === activeTab)?.label} Panel
            </p>
          </div>

          {/* Quick Currency selector / Settings toggle */}
          <div className="flex items-center gap-3">
            {isDirty && (
              <button
                onClick={handleSaveChanges}
                disabled={isSaving}
                className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 text-white rounded-xl text-xs font-black shadow-lg shadow-emerald-200 transition-all active:scale-95 animate-in zoom-in cursor-pointer"
              >
                {isSaving ? (
                  <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                ) : (
                  <Save className="w-4 h-4" />
                )}
                <span>Save Changes ({pendingActions.length})</span>
              </button>
            )}

            <button
              onClick={() => setShowCurrencyDropdown(!showCurrencyDropdown)}
              className="py-1.5 px-3 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-700 flex items-center gap-2 cursor-pointer transition hover:bg-slate-100"
            >
              <span className="text-slate-400">Currency:</span>
              <span className="text-blue-600 font-mono">{currency}</span>
            </button>
            
            {showCurrencyDropdown && (
              <div className="absolute right-4 mt-28 w-24 bg-white border border-slate-200 rounded-lg p-1 shadow-xl z-20 flex flex-col gap-0.5 text-xs text-left">
                {['₹', '$', '€', '£', '₱', 'RM'].map((symbol) => (
                  <button
                    key={symbol}
                    onClick={() => { setCurrency(symbol); setShowCurrencyDropdown(false); }}
                    className="px-3 py-1.5 hover:bg-slate-50 rounded text-slate-700 font-bold hover:text-blue-600 cursor-pointer text-left"
                  >
                    {symbol}
                  </button>
                ))}
              </div>
            )}
          </div>
        </header>

        {/* Workspace views content display */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 max-w-7xl w-full mx-auto pb-24 md:pb-6 print:m-0 print:p-0 print:overflow-visible">
          {activeTab === 'dashboard' && (
            userProfile?.role === 'admin' ? (
              <Dashboard
                employees={employees}
                attendance={attendance}
                overtime={overtime}
                advances={advances}
                activities={activities}
                currencySymbol={currency}
                onNavigate={(tab) => setActiveTab(tab)}
              />
            ) : (
              <EmployeeDashboard 
                employee={employees[0] || null}
                attendance={Object.keys(attendance).reduce((acc, date) => {
                  const empId = employees[0]?.id;
                  if (empId && attendance[date][empId]) {
                    acc[date] = attendance[date][empId];
                  }
                  return acc;
                }, {} as Record<string, AttendanceRecord>)}
                overtime={overtime}
                advances={advances}
                currencySymbol={currency}
                onMarkAttendance={async (status, checkIn, checkOut) => {
                  const emp = employees.find(e => e.email === user?.email) || employees[0];
                  if (!emp || !user) return;

                  // 1. Fetch geo-settings for the workplace
                  let geoSettings: AttendanceSettings | null = null;
                  try {
                    const settingsRef = doc(db, 'settings', emp.userId || user.uid);
                    const settingsSnap = await getDoc(settingsRef);
                    if (settingsSnap.exists()) {
                      const data = settingsSnap.data() as AttendanceSettings;
                      // Only treat as configured if latitude & longitude are non-zero (or defined)
                      if (data.latitude !== 0 || data.longitude !== 0) {
                        geoSettings = data;
                      }
                    }
                  } catch (err) {
                    console.error("Error loading workspace geo settings:", err);
                  }

                  let empLat: number | undefined;
                  let empLng: number | undefined;
                  let distance: number | undefined;

                  // 2. If geoSettings are set, validate coordinates
                  if (geoSettings) {
                    if (!navigator.geolocation) {
                      triggerNotification("Geolocation is not supported by your browser. Please enable location permission.", "error");
                      return;
                    }

                    const getGPSPosition = (): Promise<GeolocationPosition> => {
                      return new Promise((resolve, reject) => {
                        navigator.geolocation.getCurrentPosition(resolve, reject, {
                          enableHighAccuracy: true,
                          timeout: 10000
                        });
                      });
                    };

                    let empPosition: GeolocationPosition;
                    try {
                      empPosition = await getGPSPosition();
                      empLat = empPosition.coords.latitude;
                      empLng = empPosition.coords.longitude;
                    } catch (err: unknown) {
                      console.error("GPS fetch error:", err);
                      let errMsg = "Please enable location permission to mark attendance.";
                      const gpsError = err as GeolocationPositionError;
                      if (gpsError && gpsError.code === gpsError.PERMISSION_DENIED) {
                        errMsg = "Please enable location permission. Attendance is blocked without GPS verification.";
                      } else if (gpsError && gpsError.code === gpsError.TIMEOUT) {
                        errMsg = "GPS request timed out. Please try again in an area with clear reception.";
                      }
                      triggerNotification(errMsg, "error");
                      return;
                    }

                    // Calculate straight-line distance
                    const dist = calculateDistanceInMeters(
                      empLat,
                      empLng,
                      geoSettings.latitude,
                      geoSettings.longitude
                    );
                    distance = dist;

                    const radius = geoSettings.radius || 100;
                    if (dist > radius) {
                      const msg = `You are outside the attendance zone (Distance: ${dist.toFixed(1)}m). Allowed radius is ${radius}m.`;
                      triggerNotification(msg, "error");
                      return;
                    }
                  }

                  // 3. Trigger Selfie Modal instead of immediate save
                  const actionType = checkOut ? 'check-out' : 'check-in';
                  setTempAttendanceData({
                    status,
                    checkIn: checkIn || '',
                    checkOut: checkOut || '',
                    empLat,
                    empLng,
                    distance,
                    empId: emp.id,
                    adminId: emp.userId || user.uid,
                  });
                  setSelfieActionType(actionType);
                }}
              />
            )
          )}

          {activeTab === 'employees' && userProfile?.role === 'admin' && (
            <EmployeeManager
              employees={employees}
              currencySymbol={currency}
              onAddEmployee={handleAddEmployee}
              onEditEmployee={handleEditEmployee}
              onDeleteEmployee={handleDeleteEmployee}
              showNotification={triggerNotification}
            />
          )}

          {activeTab === 'attendance' && (
            <AttendanceManager
              employees={employees}
              attendance={attendance}
              onModifyAttendance={handleModifyAttendance}
              onBulkAttendance={handleBulkAttendance}
              showNotification={triggerNotification}
            />
          )}

          {activeTab === 'overtime' && (
            <OvertimeManager
              employees={employees}
              overtime={overtime}
              currencySymbol={currency}
              onAddOvertime={handleAddOvertime}
              onEditOvertime={handleEditOvertime}
              onDeleteOvertime={handleDeleteOvertime}
              showNotification={triggerNotification}
            />
          )}

          {activeTab === 'advances' && (
            <AdvanceManager
              employees={employees}
              advances={advances}
              currencySymbol={currency}
              onAddAdvance={handleAddAdvance}
              onEditAdvance={handleEditAdvance}
              onDeleteAdvance={handleDeleteAdvance}
              showNotification={triggerNotification}
            />
          )}

          {activeTab === 'salary' && (
            <SalaryCalculator
              employees={employees}
              attendance={attendance}
              overtime={overtime}
              advances={advances}
              currencySymbol={currency}
            />
          )}

          {activeTab === 'leave' && (
            <LeaveManager 
              isEmployee={userProfile?.role === 'employee'}
              employee={userProfile?.role === 'employee' ? employees[0] : null}
              adminId={userProfile?.role === 'admin' ? user?.uid || '' : employees[0]?.userId || ''}
              leaveRequests={leaveRequests}
              onAddRequest={handleAddLeaveRequest}
              onUpdateStatus={handleUpdateLeaveStatus}
            />
          )}

          {activeTab === 'messages' && (
            <MessageCenter 
              currentUserEmail={user?.email || ''}
              isEmployee={userProfile?.role === 'employee'}
              messages={messages}
              employees={employees}
              adminId={userProfile?.role === 'admin' ? user?.uid || '' : employees[0]?.userId || ''}
              onSendMessage={handleSendMessage}
            />
          )}

          {activeTab === 'reports' && (
            <Reports
              employees={employees}
              attendance={attendance}
              overtime={overtime}
              advances={advances}
              currencySymbol={currency}
            />
          )}

          {activeTab === 'settings' && userProfile?.role === 'admin' && (
            <SettingsPanel
              adminId={user.uid}
              showNotification={triggerNotification}
            />
          )}
        </main>
      </div>

      {/* 3. MOBILE BOTTOM MENU */}
      <nav className="fixed bottom-0 left-0 right-0 h-16 bg-white border-t border-slate-200 flex justify-around items-center px-2 py-1 md:hidden print:hidden shadow-lg z-50">
        {navigationTabs.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center justify-center py-1.5 px-3.5 rounded-xl transition cursor-pointer select-none gap-0.5 ${
                isActive 
                  ? 'text-blue-600 bg-blue-50/50' 
                  : 'text-slate-400 hover:text-slate-600'
              }`}
            >
              <Icon className="w-5 h-5 shrink-0" />
              <span className="text-[9px] font-bold tracking-tight">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {selfieActionType && tempAttendanceData && (
        <SelfieModal
          employeeId={tempAttendanceData.empId}
          adminId={tempAttendanceData.adminId}
          actionType={selfieActionType}
          onConfirm={handleSelfieConfirmed}
          onCancel={() => {
            setSelfieActionType(null);
            setTempAttendanceData(null);
            triggerNotification("Attendance checking aborted - selfie is required.", "error");
          }}
          showNotification={triggerNotification}
        />
      )}

      {/* Floating Success Alert Toast alerts */}
      {notification && (
        <div 
          className={`fixed bottom-20 md:bottom-6 right-4 left-4 md:left-auto md:w-80 bg-white border rounded-xl p-3.5 shadow-2xl flex gap-3.5 items-start z-50 animate-fade-in ${notification.type === 'error' ? 'border-rose-500/30' : 'border-emerald-500/30'}`}
          role="alert"
        >
          <div className={`p-1 shrink-0 rounded-lg ${notification.type === 'error' ? 'text-rose-600 bg-rose-50' : 'text-emerald-600 bg-emerald-50'}`}>
            {notification.type === 'error' ? <AlertTriangle className="w-5 h-5" /> : <CheckCircle className="w-5 h-5" />}
          </div>
          <div className="flex-1 select-none text-left">
            <p className="text-xs font-bold text-slate-800 leading-snug">{notification.message}</p>
            <span className="text-[9px] font-mono text-slate-400 uppercase tracking-wider block mt-1">
              {notification.type === 'error' ? 'Operation Error' : 'System Sync'}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
