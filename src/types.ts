/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type UserRole = 'admin' | 'employee';

export interface UserProfile {
  uid: string;
  email: string;
  name: string;
  role: UserRole;
  createdAt: string;
}

export interface Employee {
  id: string; // Auto-generated e.g. EMP-101
  name: string;
  mobile: string;
  email?: string;
  userId?: string;
  role: 'employee';
  dailyWage: number;
  joiningDate: string; // YYYY-MM-DD
}

export type AttendanceType = 'Present' | 'Absent' | 'Leave' | 'Half Day';

export interface AttendanceRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  employeeEmail?: string;
  date: string; // YYYY-MM-DD
  status: AttendanceType;
  checkInTime: string; // HH:mm
  checkOutTime: string; // HH:mm
  userId: string;
  // Geofencing coordinates and metric distances for auditing
  latitude?: number;
  longitude?: number;
  distance?: number;
  inLatitude?: number;
  inLongitude?: number;
  inDistance?: number;
  outLatitude?: number;
  outLongitude?: number;
  outDistance?: number;
  inSelfieUrl?: string;
  outSelfieUrl?: string;
}

export interface AttendanceSettings {
  latitude: number;
  longitude: number;
  radius: number; // in meters
  updatedAt: string;
}

export type AttendanceDb = Record<string, Record<string, AttendanceRecord>>;

export interface OvertimeRecord {
  id: string;
  employeeId: string;
  employeeEmail?: string;
  date: string; // YYYY-MM-DD
  hours: number;
  ratePerHour: number;
  userId: string;
}

export interface AdvanceRecord {
  id: string;
  employeeId: string;
  employeeEmail?: string;
  date: string; // YYYY-MM-DD
  amount: number;
  notes: string;
  userId: string;
}

export interface RecentActivity {
  id: string;
  type: 'employee_add' | 'attendance_mark' | 'overtime_add' | 'advance_add' | 'payment_record' | 'employee_delete';
  message: string;
  timestamp: string; // ISO string
}

export interface SalaryCalculation {
  employeeId: string;
  employeeName: string;
  dailyWage: number;
  presentDays: number;
  halfDays: number;
  absentDays: number;
  leaveDays: number;
  basicSalary: number; // presentDays * dailyWage + halfDays * (dailyWage / 2)
  overtimeHours: number;
  overtimeAmount: number;
  advanceAmount: number;
  netSalary: number; // basicSalary + overtimeAmount - advanceAmount
}

export type LeaveStatus = 'pending' | 'approved' | 'rejected';

export interface LeaveRequest {
  id: string;
  employeeId: string;
  employeeName: string;
  employeeEmail: string;
  startDate: string;
  endDate: string;
  reason: string;
  status: LeaveStatus;
  createdAt: string;
  userId: string;
}

export interface Message {
  id: string;
  senderId: string;
  senderName: string;
  senderEmail: string;
  recipientId: string;
  recipientEmail: string;
  text: string;
  createdAt: string;
  userId: string;
}
