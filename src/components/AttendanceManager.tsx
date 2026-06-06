/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  Calendar, 
  ChevronLeft, 
  ChevronRight, 
  Zap, 
  HelpCircle,
  FileSpreadsheet,
  Clock as ClockIcon,
  X
} from 'lucide-react';
import { Employee, AttendanceDb, AttendanceType, AttendanceRecord } from '../types';

interface AttendanceManagerProps {
  employees: Employee[];
  attendance: AttendanceDb;
  onModifyAttendance: (date: string, employeeId: string, status: AttendanceType | null, checkIn?: string, checkOut?: string) => void;
  onBulkAttendance: (date: string, records: Record<string, Partial<AttendanceRecord>>) => void;
  showNotification: (msg: string, type: 'success' | 'error') => void;
}

export default function AttendanceManager({
  employees,
  attendance,
  onModifyAttendance,
  onBulkAttendance,
  showNotification,
}: AttendanceManagerProps) {
  const [activeSubTab, setActiveSubTab] = useState<'daily' | 'monthly'>('daily');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedFullsizeImage, setSelectedFullsizeImage] = useState<string | null>(null);
  
  // Monthly overview state
  const [targetMonth, setTargetMonth] = useState(new Date().getMonth()); // 0-11
  const [targetYear, setTargetYear] = useState(new Date().getFullYear());

  const monthsList = [
    'January', 'February', 'March', 'April', 'May', 'June', 
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const shiftDate = (days: number) => {
    const d = new Date(selectedDate);
    d.setDate(d.getDate() + days);
    setSelectedDate(d.toISOString().split('T')[0]);
  };

  const todayRecords = attendance[selectedDate] || {};
  const presentCount = Object.values(todayRecords).filter(v => v.status === 'Present').length;
  const halfCount = Object.values(todayRecords).filter(v => v.status === 'Half Day').length;
  const absentCount = Object.values(todayRecords).filter(v => v.status === 'Absent').length;
  const leaveCount = Object.values(todayRecords).filter(v => v.status === 'Leave').length;

  const handleMarkAllPresent = () => {
    if (employees.length === 0) return;
    const bulk: Record<string, Partial<AttendanceRecord>> = {};
    employees.forEach(emp => {
      bulk[emp.id] = { status: 'Present', checkInTime: '09:00', checkOutTime: '18:00' };
    });
    onBulkAttendance(selectedDate, bulk);
    showNotification(`Marked all employees present on ${selectedDate}`, 'success');
  };

  const handleClearDay = () => {
    if (employees.length === 0) return;
    if (confirm('Are you sure you want to completely clear the check-in register for this date?')) {
      onBulkAttendance(selectedDate, {});
      showNotification(`Cleared daily roster entries for ${selectedDate}`, 'success');
    }
  };

  const getEmployeeMonthlySummary = (empId: string) => {
    let p = 0, h = 0, a = 0, l = 0;
    Object.keys(attendance).forEach(dateKey => {
      const d = new Date(dateKey);
      if (d.getFullYear() === targetYear && d.getMonth() === targetMonth) {
        const record = attendance[dateKey][empId];
        if (record) {
          if (record.status === 'Present') p += 1;
          else if (record.status === 'Half Day') h += 1;
          else if (record.status === 'Absent') a += 1;
          else if (record.status === 'Leave') l += 1;
        }
      }
    });
    return { present: p, half: h, absent: a, leave: l, totalMarked: p + h + a + l };
  };

  const shiftMonth = (direction: 'prev' | 'next') => {
    if (direction === 'prev') {
      if (targetMonth === 0) { setTargetMonth(11); setTargetYear(targetYear - 1); }
      else setTargetMonth(targetMonth - 1);
    } else {
      if (targetMonth === 11) { setTargetMonth(0); setTargetYear(targetYear + 1); }
      else setTargetMonth(targetMonth + 1);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex bg-slate-100 p-1 rounded-xl">
        <button onClick={() => setActiveSubTab('daily')} className={`flex-1 py-2 text-center rounded-lg text-sm font-semibold transition cursor-pointer ${activeSubTab === 'daily' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>Daily Register</button>
        <button onClick={() => setActiveSubTab('monthly')} className={`flex-1 py-2 text-center rounded-lg text-sm font-semibold transition cursor-pointer ${activeSubTab === 'monthly' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>Monthly Summary Matrix</button>
      </div>

      {activeSubTab === 'daily' ? (
        <div className="space-y-5">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col sm:flex-row justify-between items-center gap-4">
            <div className="flex items-center gap-1">
              <button onClick={() => shiftDate(-1)} className="p-2 hover:bg-slate-100 text-slate-600 rounded-lg cursor-pointer transition active:scale-95"><ChevronLeft className="w-5 h-5" /></button>
              <div className="relative flex items-center gap-2 font-bold text-slate-800 text-sm md:text-base border border-slate-200 rounded-lg px-3 py-1.5 bg-slate-50">
                <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
                <input type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} className="bg-transparent focus:outline-hidden cursor-pointer" />
              </div>
              <button onClick={() => shiftDate(1)} className="p-2 hover:bg-slate-100 text-slate-600 rounded-lg cursor-pointer transition active:scale-95"><ChevronRight className="w-5 h-5" /></button>
            </div>
            {employees.length > 0 && (
              <div className="flex gap-2 w-full sm:w-auto">
                <button onClick={handleMarkAllPresent} className="flex-1 sm:flex-none py-1.5 px-3 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold rounded-lg flex items-center justify-center gap-1 transition-colors cursor-pointer"><Zap className="w-3.5 h-3.5" /> Mark All Present</button>
                <button onClick={handleClearDay} className="flex-1 sm:flex-none py-1.5 px-3 bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 text-xs font-bold rounded-lg flex items-center justify-center gap-1 transition-colors cursor-pointer">Clear Register</button>
              </div>
            )}
          </div>

          {employees.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center bg-slate-50 p-3 rounded-xl border border-slate-200">
              <div className="p-1"><span className="block text-[10px] font-bold text-emerald-600 uppercase tracking-wider">Present</span><span className="text-lg font-black text-slate-800">{presentCount}</span></div>
              <div className="p-1"><span className="block text-[10px] font-bold text-amber-600 uppercase tracking-wider">Half Day</span><span className="text-lg font-black text-slate-800">{halfCount}</span></div>
              <div className="p-1"><span className="block text-[10px] font-bold text-rose-600 uppercase tracking-wider">Absent</span><span className="text-lg font-black text-slate-800">{absentCount}</span></div>
              <div className="p-1"><span className="block text-[10px] font-bold text-blue-600 uppercase tracking-wider">Leave</span><span className="text-lg font-black text-slate-800">{leaveCount}</span></div>
            </div>
          )}

          {employees.length === 0 ? (
            <div className="text-center py-12 px-6 bg-white border border-slate-200 rounded-2xl flex flex-col items-center">
              <HelpCircle className="w-12 h-12 text-slate-300 mb-2" />
              <h3 className="font-bold text-slate-800">No Employees Found</h3>
              <p className="text-xs text-slate-500 mt-1 max-w-xs">You must register workers before marking attendance.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {employees.map((emp) => {
                const record = todayRecords[emp.id];
                const checkedStatus = record?.status;
                
                return (
                  <div key={emp.id} className={`bg-white rounded-2xl border p-4 shadow-sm transition-all duration-200 ${checkedStatus ? 'border-blue-200 ring-1 ring-blue-50 bg-blue-50/5' : 'border-slate-200 hover:border-slate-300'}`}>
                    <div className="flex justify-between items-start mb-4">
                      <div className="min-w-0">
                        <span className="text-[10px] font-mono font-black uppercase text-slate-400 block tracking-widest mb-0.5">{emp.id}</span>
                        <h4 className="text-sm font-black text-slate-900 leading-tight truncate">{emp.name}</h4>
                      </div>
                      <div className="flex gap-1">
                        {(['Present', 'Half Day', 'Absent', 'Leave'] as AttendanceType[]).map((status) => (
                          <button
                            key={status}
                            onClick={() => onModifyAttendance(selectedDate, emp.id, checkedStatus === status ? null : status, record?.checkInTime, record?.checkOutTime)}
                            className={`px-2 py-1.5 rounded-lg text-[10px] font-bold transition-all active:scale-95 cursor-pointer ${
                              checkedStatus === status
                                ? status === 'Present' ? 'bg-emerald-600 text-white shadow-sm' :
                                  status === 'Half Day' ? 'bg-amber-500 text-white shadow-sm' :
                                  status === 'Absent' ? 'bg-rose-600 text-white shadow-sm' : 'bg-blue-600 text-white shadow-sm'
                                : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                            }`}
                          >
                            {status[0]}
                          </button>
                        ))}
                      </div>
                    </div>

                    {(checkedStatus === 'Present' || checkedStatus === 'Half Day') && (
                      <div className="grid grid-cols-2 gap-3 mt-4 pt-4 border-t border-slate-100 animate-in fade-in slide-in-from-top-2">
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                            <ClockIcon className="w-3 h-3" /> Check In
                          </label>
                          <input 
                            type="time" 
                            value={record?.checkInTime || '09:00'}
                            onChange={(e) => onModifyAttendance(selectedDate, emp.id, checkedStatus, e.target.value, record?.checkOutTime)}
                            className="w-full bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold p-2 focus:ring-2 focus:ring-blue-100 outline-hidden"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                            <ClockIcon className="w-3 h-3" /> Check Out
                          </label>
                          <input 
                            type="time" 
                            value={record?.checkOutTime || '18:00'}
                            onChange={(e) => onModifyAttendance(selectedDate, emp.id, checkedStatus, record?.checkInTime, e.target.value)}
                            className="w-full bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold p-2 focus:ring-2 focus:ring-blue-100 outline-hidden"
                          />
                        </div>
                      </div>
                    )}

                    {record && (record.inSelfieUrl || record.outSelfieUrl) && (
                      <div className="flex gap-4 mt-3.5 pt-3.5 border-t border-slate-100 flex-wrap">
                        {record.inSelfieUrl && (
                          <div className="flex flex-col items-center">
                            <span className="text-[9px] font-bold text-slate-450 uppercase tracking-widest mb-1.5">In Selfie</span>
                            <img
                              src={record.inSelfieUrl}
                              alt={`${emp.name} check-in`}
                              onClick={() => setSelectedFullsizeImage(record.inSelfieUrl || null)}
                              className="w-12 h-12 object-cover rounded-xl border border-slate-200 cursor-pointer hover:opacity-90 active:scale-95 hover:border-blue-450 transition duration-150 shadow-xs"
                              referrerPolicy="no-referrer"
                            />
                          </div>
                        )}
                        {record.outSelfieUrl && (
                          <div className="flex flex-col items-center">
                            <span className="text-[9px] font-bold text-slate-450 uppercase tracking-widest mb-1.5">Out Selfie</span>
                            <img
                              src={record.outSelfieUrl}
                              alt={`${emp.name} check-out`}
                              onClick={() => setSelectedFullsizeImage(record.outSelfieUrl || null)}
                              className="w-12 h-12 object-cover rounded-xl border border-slate-200 cursor-pointer hover:opacity-90 active:scale-95 hover:border-blue-450 transition duration-150 shadow-xs"
                              referrerPolicy="no-referrer"
                            />
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex justify-between items-center">
            <button onClick={() => shiftMonth('prev')} className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500 cursor-pointer"><ChevronLeft className="w-5 h-5" /></button>
            <div className="text-center">
              <h3 className="font-bold text-slate-900 text-base flex items-center gap-2 justify-center"><FileSpreadsheet className="w-5 h-5 text-blue-600" /> {monthsList[targetMonth]} {targetYear}</h3>
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Monthly Roster Summary Matrix</span>
            </div>
            <button onClick={() => shiftMonth('next')} className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500 cursor-pointer"><ChevronRight className="w-5 h-5" /></button>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse min-w-[600px]">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-4 px-6">Worker</th>
                  <th className="py-4 px-2 text-center text-emerald-700">Present</th>
                  <th className="py-4 px-2 text-center text-amber-700">Half</th>
                  <th className="py-4 px-2 text-center text-rose-700">Absent</th>
                  <th className="py-4 px-2 text-center text-blue-700">Leave</th>
                  <th className="py-4 px-4 text-center">Unmarked</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {employees.map(emp => {
                  const summary = getEmployeeMonthlySummary(emp.id);
                  const daysInMonth = new Date(targetYear, targetMonth + 1, 0).getDate();
                  const unmarked = Math.max(0, daysInMonth - summary.totalMarked);
                  return (
                    <tr key={emp.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="py-4 px-6"><span className="text-[9px] font-mono px-1.5 py-0.5 bg-slate-100 text-slate-500 rounded font-bold">{emp.id}</span><span className="block font-bold text-slate-900 mt-1">{emp.name}</span></td>
                      <td className="py-4 px-2 text-center font-black text-emerald-600 text-base">{summary.present}</td>
                      <td className="py-4 px-2 text-center font-black text-amber-500 text-base">{summary.half}</td>
                      <td className="py-4 px-2 text-center font-black text-rose-500 text-base">{summary.absent}</td>
                      <td className="py-4 px-2 text-center font-black text-blue-600 text-base">{summary.leave}</td>
                      <td className="py-4 px-4 text-center font-mono text-xs text-slate-400">{unmarked}d</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {selectedFullsizeImage && (
        <div 
          className="fixed inset-0 z-55 bg-slate-900/80 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setSelectedFullsizeImage(null)}
        >
          <div className="relative max-w-lg w-full bg-white rounded-3xl p-3 shadow-2xl overflow-hidden border border-slate-100 flex flex-col items-center animate-in zoom-in-95 duration-200">
            <button 
              onClick={() => setSelectedFullsizeImage(null)}
              className="absolute top-4 right-4 bg-slate-900/60 hover:bg-slate-900/80 text-white rounded-full p-2 transition active:scale-95 cursor-pointer z-10"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
            <img 
              src={selectedFullsizeImage} 
              alt="Full-size selfie audit verification" 
              className="w-full h-auto max-h-[75vh] object-contain rounded-2xl"
              referrerPolicy="no-referrer"
            />
            <p className="text-xs text-slate-500 font-bold uppercase tracking-wider mt-3 select-none">
              Full Selfie Verification Image
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
