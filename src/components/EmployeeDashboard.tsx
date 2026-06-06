import React, { useState } from 'react';
import { 
  Calendar, 
  Clock, 
  Wallet, 
  CheckCircle,
  AlertCircle,
  UserCircle,
  LogOut,
  Loader
} from 'lucide-react';
import { Employee, OvertimeRecord, AdvanceRecord } from '../types';

interface EmployeeDashboardProps {
  employee: Employee | null;
  attendance: Record<string, { status: string; checkInTime: string; checkOutTime: string }>;
  overtime: OvertimeRecord[];
  advances: AdvanceRecord[];
  currencySymbol: string;
  onMarkAttendance: (status: 'Present' | 'Half Day', checkIn?: string, checkOut?: string) => Promise<void>;
}

export default function EmployeeDashboard({ 
  employee, 
  attendance, 
  overtime, 
  advances, 
  currencySymbol,
  onMarkAttendance
}: EmployeeDashboardProps) {
  
  const [marking, setMarking] = useState(false);

  if (!employee) {
    return (
      <div className="bg-amber-50 border border-amber-200 p-6 rounded-3xl flex items-center gap-4 text-amber-800">
        <AlertCircle className="w-8 h-8" />
        <div>
          <p className="font-bold">Profile Not Linked</p>
          <p className="text-sm opacity-80">Your user account is not yet linked to an employee record by an administrator.</p>
        </div>
      </div>
    );
  }

  const today = new Date().toISOString().split('T')[0];
  const todayRecord = attendance[today];

  const handleCheckIn = async () => {
    setMarking(true);
    try {
      const now = new Date();
      const time = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
      await onMarkAttendance('Present', time, '');
    } finally {
      setMarking(false);
    }
  };

  const handleCheckOut = async () => {
    if (!todayRecord) return;
    setMarking(true);
    try {
      const now = new Date();
      const time = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
      await onMarkAttendance('Present', todayRecord.checkInTime, time);
    } finally {
      setMarking(false);
    }
  };

  // Calculate local stats for visual feedback
  const totalAdvances = advances.reduce((sum, a) => sum + a.amount, 0);
  const totalOtHours = overtime.reduce((sum, o) => sum + o.hours, 0);
  
  const attendanceList = Object.values(attendance);
  const presentDays = attendanceList.filter(a => a.status === 'Present' || a.status === 'Half Day').length;
  const leaves = attendanceList.filter(a => a.status === 'Leave').length;

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="bg-blue-600 p-8 rounded-[40px] text-white shadow-2xl shadow-blue-200 relative overflow-hidden">
        <div className="relative z-10">
          <p className="text-blue-100 text-[10px] font-black uppercase tracking-[0.2em] mb-2 opacity-80">Workspace Portal</p>
          <h2 className="text-4xl font-black tracking-tight leading-none">{employee.name}</h2>
          <div className="flex items-center gap-3 mt-4 text-blue-100/80 text-xs font-bold bg-blue-700/40 w-fit px-4 py-2 rounded-2xl">
            <UserCircle className="w-4 h-4" />
            <span>ID: {employee.id}</span>
          </div>
        </div>
        <Wallet className="absolute -right-8 -bottom-8 w-48 h-48 text-white/10 -rotate-12" />
      </div>

      {/* Attendance Action Card */}
      <div className="bg-white p-8 rounded-[38px] border border-slate-100 shadow-xl relative overflow-hidden group">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div className="space-y-1">
            <h3 className="text-lg font-black text-slate-900 tracking-tight">Daily Check-In</h3>
            <p className="text-sm text-slate-500 font-medium">{new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</p>
          </div>

          <div className="flex gap-3">
            {!todayRecord?.checkInTime ? (
              <button 
                onClick={handleCheckIn}
                disabled={marking}
                className="bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white font-black px-8 py-4 rounded-3xl flex items-center gap-2 shadow-lg shadow-blue-200 transition-all active:scale-95 cursor-pointer"
              >
                {marking ? (
                  <Loader className="w-5 h-5 animate-spin" />
                ) : (
                  <Clock className="w-5 h-5" />
                )}
                {marking ? 'Locating GPS...' : 'Check In'}
              </button>
            ) : !todayRecord?.checkOutTime ? (
              <button 
                onClick={handleCheckOut}
                disabled={marking}
                className="bg-rose-600 hover:bg-rose-700 disabled:bg-slate-300 text-white font-black px-8 py-4 rounded-3xl flex items-center gap-2 shadow-lg shadow-rose-200 transition-all active:scale-95 cursor-pointer"
              >
                {marking ? (
                  <Loader className="w-5 h-5 animate-spin" />
                ) : (
                  <LogOut className="w-5 h-5" />
                )}
                {marking ? 'Locating GPS...' : 'Check Out'}
              </button>
            ) : (
              <div className="bg-emerald-50 border border-emerald-100 flex items-center gap-3 px-6 py-4 rounded-3xl text-emerald-700 font-black text-sm">
                <CheckCircle className="w-5 h-5" />
                Shift Completed
              </div>
            )}
          </div>
        </div>
        
        {todayRecord?.checkInTime && (
          <div className="mt-8 pt-8 border-t border-slate-50 grid grid-cols-2 gap-4">
            <div className="p-4 bg-slate-50 rounded-2xl">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 text-center">In Time</p>
              <p className="text-xl font-black text-slate-800 text-center">{todayRecord.checkInTime}</p>
            </div>
            <div className="p-4 bg-slate-50 rounded-2xl">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 text-center">Out Time</p>
              <p className="text-xl font-black text-slate-800 text-center">{todayRecord.checkOutTime || '--:--'}</p>
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Present Days', value: presentDays, icon: CheckCircle, color: 'text-emerald-600', bg: 'bg-emerald-50' },
          { label: 'Total OT Hours', value: totalOtHours, icon: Clock, color: 'text-blue-600', bg: 'bg-blue-50' },
          { label: 'Advance Taken', value: `${currencySymbol}${totalAdvances}`, icon: Wallet, color: 'text-amber-600', bg: 'bg-amber-50' },
          { label: 'Leave Balance', value: leaves, icon: Calendar, color: 'text-purple-600', bg: 'bg-purple-50' },
        ].map((stat, i) => (
          <div key={i} className={`${stat.bg} p-6 rounded-3xl border border-white shadow-sm`}>
            <stat.icon className={`${stat.color} w-6 h-6 mb-3`} />
            <p className="text-[10px] uppercase font-black text-slate-400 tracking-wider">{stat.label}</p>
            <p className="text-xl font-black text-slate-800 mt-1">{stat.value}</p>
          </div>
        ))}
      </div>

      <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-xl">
        <h3 className="text-lg font-black text-slate-900 mb-6 flex items-center gap-2">
          <Calendar className="w-5 h-5 text-blue-600" />
          My Recent Attendance
        </h3>
        <div className="space-y-3">
          {Object.entries(attendance).sort((a, b) => b[0].localeCompare(a[0])).slice(0, 7).map(([date, rec]) => (
            <div key={date} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
              <div>
                <p className="text-sm font-bold text-slate-800">{new Date(date).toLocaleDateString()}</p>
                <p className="text-[10px] font-medium text-slate-400">{rec.checkInTime || '--:--'} - {rec.checkOutTime || '--:--'}</p>
              </div>
              <span className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest ${
                rec.status === 'Present' ? 'bg-emerald-100 text-emerald-700' :
                rec.status === 'Absent' ? 'bg-rose-100 text-rose-700' :
                rec.status === 'Half Day' ? 'bg-amber-100 text-amber-700' :
                'bg-slate-200 text-slate-600'
              }`}>
                {rec.status}
              </span>
            </div>
          ))}
          {Object.keys(attendance).length === 0 && (
            <div className="text-center py-12 text-slate-400">
              <p className="text-sm italic font-medium">No attendance records found yet.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
