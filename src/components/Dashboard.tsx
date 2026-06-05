/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { 
  Users, 
  UserCheck, 
  UserMinus, 
  Wallet, 
  ArrowRight, 
  Calendar as CalendarIcon, 
  Clock, 
  TrendingUp,
  AlertCircle,
  Filter,
  ChevronDown,
  ChevronUp,
  X as CloseIcon
} from 'lucide-react';
import { Employee, AttendanceDb, OvertimeRecord, AdvanceRecord, RecentActivity, AttendanceRecord } from '../types';

interface DashboardProps {
  employees: Employee[];
  attendance: AttendanceDb;
  overtime: OvertimeRecord[];
  advances: AdvanceRecord[];
  activities: RecentActivity[];
  currencySymbol: string;
  onNavigate: (tab: string) => void;
}

export default function Dashboard({
  employees,
  attendance,
  overtime,
  advances,
  activities,
  currencySymbol,
  onNavigate,
}: DashboardProps) {
  const [showFilters, setShowFilters] = useState(false);
  const [filterEmployee, setFilterEmployee] = useState<string>('all');
  const [filterMonth, setFilterMonth] = useState<number>(new Date().getMonth());
  const [filterYear, setFilterYear] = useState<number>(new Date().getFullYear());
  const [filterStartDate, setFilterStartDate] = useState<string>('');
  const [filterEndDate, setFilterEndDate] = useState<string>('');

  const monthsList = [
    'January', 'February', 'March', 'April', 'May', 'June', 
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const yearsList = [2024, 2025, 2026];

  const filteredData = useMemo(() => {
    const records: (AttendanceRecord & { date: string, empId: string })[] = [];
    
    Object.keys(attendance).forEach(date => {
      const dayRecords = attendance[date];
      
      // Filter by Date Range if provided
      if (filterStartDate && date < filterStartDate) return;
      if (filterEndDate && date > filterEndDate) return;
      
      // Filter by Month/Year if no specific date range is set
      if (!filterStartDate && !filterEndDate) {
        const d = new Date(date);
        if (d.getMonth() !== filterMonth || d.getFullYear() !== filterYear) return;
      }

      Object.keys(dayRecords).forEach(empId => {
        if (filterEmployee !== 'all' && empId !== filterEmployee) return;
        records.push({ date, empId, ...dayRecords[empId] });
      });
    });

    return records;
  }, [attendance, filterEmployee, filterMonth, filterYear, filterStartDate, filterEndDate]);

  // Metrics
  const totalPresent = filteredData.filter(r => r.status === 'Present').length;
  const totalHalf = filteredData.filter(r => r.status === 'Half Day').length;
  const totalAbsent = filteredData.filter(r => r.status === 'Absent').length;
  const totalLeave = filteredData.filter(r => r.status === 'Leave').length;

  const calculatePayroll = () => {
    let total = 0;
    employees.forEach(emp => {
      if (filterEmployee !== 'all' && emp.id !== filterEmployee) return;

      const empRecords = filteredData.filter(r => r.empId === emp.id);
      const presentCount = empRecords.filter(r => r.status === 'Present').length;
      const halfCount = empRecords.filter(r => r.status === 'Half Day').length;
      
      const baseEarned = (presentCount * emp.dailyWage) + (halfCount * (emp.dailyWage / 2));

      // Overtime filter
      const empOvertime = overtime.filter(ot => {
        if (ot.employeeId !== emp.id) return false;
        if (filterStartDate || filterEndDate) {
          if (filterStartDate && ot.date < filterStartDate) return false;
          if (filterEndDate && ot.date > filterEndDate) return false;
          return true;
        }
        const d = new Date(ot.date);
        return d.getMonth() === filterMonth && d.getFullYear() === filterYear;
      }).reduce((sum, ot) => sum + (ot.hours * ot.ratePerHour), 0);

      // Advance filter
      const empAdvances = advances.filter(adv => {
        if (adv.employeeId !== emp.id) return false;
        if (filterStartDate || filterEndDate) {
          if (filterStartDate && adv.date < filterStartDate) return false;
          if (filterEndDate && adv.date > filterEndDate) return false;
          return true;
        }
        const d = new Date(adv.date);
        return d.getMonth() === filterMonth && d.getFullYear() === filterYear;
      }).reduce((sum, adv) => sum + adv.amount, 0);

      total += Math.max(0, baseEarned + empOvertime - empAdvances);
    });
    return total;
  };

  const totalPayroll = calculatePayroll();

  const formatActivityTime = (isoString: string) => {
    const date = new Date(isoString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    if (diffMs < 60000) return 'Just now';
    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const getActivityIcon = (type: RecentActivity['type']) => {
    switch (type) {
      case 'employee_add': return <Users className="w-4 h-4 text-blue-500" />;
      case 'attendance_mark': return <UserCheck className="w-4 h-4 text-emerald-500" />;
      case 'overtime_add': return <Clock className="w-4 h-4 text-indigo-500" />;
      case 'advance_add': return <Wallet className="w-4 h-4 text-amber-500" />;
      case 'employee_delete': return <UserMinus className="w-4 h-4 text-rose-500" />;
      default: return <TrendingUp className="w-4 h-4 text-purple-500" />;
    }
  };

  const clearFilters = () => {
    setFilterEmployee('all');
    setFilterMonth(new Date().getMonth());
    setFilterYear(new Date().getFullYear());
    setFilterStartDate('');
    setFilterEndDate('');
  };

  const isFilterActive = filterEmployee !== 'all' || filterStartDate !== '' || filterEndDate !== '';

  return (
    <div className="space-y-6">
      {/* Header with Filter Toggle */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-xl font-black text-slate-900 tracking-tight">Supervisor Dashboard</h2>
          <p className="text-xs text-slate-500 font-bold uppercase tracking-widest mt-0.5">Cloud Intelligence Overview</p>
        </div>
        <button 
          onClick={() => setShowFilters(!showFilters)}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${showFilters ? 'bg-blue-600 text-white shadow-blue-200 shadow-lg' : 'bg-white border border-slate-200 text-slate-600 hover:border-slate-300'}`}
        >
          <Filter className="w-3.5 h-3.5" />
          {showFilters ? 'Hide Filters' : 'Advanced Filters'}
          {isFilterActive && !showFilters && <span className="w-2 h-2 bg-rose-500 rounded-full animate-pulse"></span>}
          {showFilters ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
      </div>

      {/* Filter Panel */}
      {showFilters && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm animate-in fade-in slide-in-from-top-2">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Employee</label>
              <select 
                value={filterEmployee}
                onChange={(e) => setFilterEmployee(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold p-2.5 focus:ring-2 focus:ring-blue-100 outline-hidden cursor-pointer"
              >
                <option value="all">All Workers</option>
                {employees.map(emp => <option key={emp.id} value={emp.id}>{emp.name}</option>)}
              </select>
            </div>
            {!filterStartDate && !filterEndDate && (
              <>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Month</label>
                  <select 
                    value={filterMonth}
                    onChange={(e) => setFilterMonth(parseInt(e.target.value))}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold p-2.5 focus:ring-2 focus:ring-blue-100 outline-hidden cursor-pointer"
                  >
                    {monthsList.map((m, i) => <option key={m} value={i}>{m}</option>)}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Year</label>
                  <select 
                    value={filterYear}
                    onChange={(e) => setFilterYear(parseInt(e.target.value))}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold p-2.5 focus:ring-2 focus:ring-blue-100 outline-hidden cursor-pointer"
                  >
                    {yearsList.map(y => <option key={y} value={y}>{y}</option>)}
                  </select>
                </div>
              </>
            )}
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Date Range</label>
              <div className="flex gap-2">
                <input 
                  type="date" 
                  value={filterStartDate}
                  onChange={(e) => setFilterStartDate(e.target.value)}
                  className="flex-1 bg-slate-50 border border-slate-200 rounded-xl text-[10px] font-bold p-2 focus:ring-2 focus:ring-blue-100 outline-hidden"
                />
                <input 
                  type="date" 
                  value={filterEndDate}
                  onChange={(e) => setFilterEndDate(e.target.value)}
                  className="flex-1 bg-slate-50 border border-slate-200 rounded-xl text-[10px] font-bold p-2 focus:ring-2 focus:ring-blue-100 outline-hidden"
                />
              </div>
            </div>
          </div>
          {isFilterActive && (
            <div className="mt-4 pt-4 border-t border-slate-100 flex justify-end">
              <button 
                onClick={clearFilters}
                className="flex items-center gap-1.5 text-rose-500 text-[10px] font-bold uppercase hover:bg-rose-50 px-2 py-1.5 rounded-lg transition-colors cursor-pointer"
              >
                <CloseIcon className="w-3 h-3" /> Reset All Filters
              </button>
            </div>
          )}
        </div>
      )}

      {/* Primary Metrics Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Present', value: totalPresent, sub: `+${totalHalf} Half Days`, icon: <UserCheck />, color: 'emerald', navigate: 'attendance' },
          { label: 'Total Absent', value: totalAbsent, sub: 'Marked Absent', icon: <UserMinus />, color: 'rose', navigate: 'attendance' },
          { label: 'Total Leave', value: totalLeave, sub: 'Authorized Leave', icon: <CalendarIcon />, color: 'blue', navigate: 'attendance' },
          { label: 'Calculated Payroll', value: `${currencySymbol}${totalPayroll.toLocaleString()}`, sub: 'Summary Total', icon: <Wallet />, color: 'indigo', navigate: 'salary' }
        ].map((met, i) => (
          <div 
            key={i}
            onClick={() => onNavigate(met.navigate)}
            className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-all cursor-pointer group"
          >
            <div className="flex justify-between items-start mb-4">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{met.label}</span>
              <div className={`p-2 bg-${met.color}-50 text-${met.color}-600 rounded-xl group-hover:scale-110 transition-transform`}>
                {React.cloneElement(met.icon as React.ReactElement, { className: 'w-5 h-5' })}
              </div>
            </div>
            <h3 className="text-2xl font-black text-slate-900 leading-tight">{met.value}</h3>
            <p className={`text-[10px] font-bold text-${met.color}-600 mt-1 uppercase tracking-wider`}>{met.sub}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Weekly Trend / Summary Chart Placeholder or Recent Activity */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex justify-between items-baseline mb-6">
            <h3 className="text-base font-black text-slate-900 tracking-tight">Recent Activity Audit</h3>
            <button onClick={() => onNavigate('reports')} className="text-[10px] font-bold text-blue-600 uppercase hover:underline">Full Reports</button>
          </div>
          
          {activities.length === 0 ? (
            <div className="py-20 text-center flex flex-col items-center gap-3">
              <AlertCircle className="w-10 h-10 text-slate-200" />
              <p className="text-xs text-slate-400 font-bold">No activity recorded yet</p>
            </div>
          ) : (
            <div className="space-y-4">
              {activities.slice(0, 6).map((act) => (
                <div key={act.id} className="flex gap-4 items-center group">
                  <div className="w-9 h-9 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center shrink-0 group-hover:bg-blue-50 transition-colors">
                    {getActivityIcon(act.type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-slate-800 truncate">{act.message}</p>
                    <time className="text-[10px] text-slate-400 font-mono mt-0.5">{formatActivityTime(act.timestamp)}</time>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Quick Actions & Stats Card */}
        <div className="space-y-6">
          <div className="bg-slate-900 text-white rounded-2xl p-6 shadow-xl relative overflow-hidden group">
            <div className="relative z-10">
              <h3 className="text-xs font-black uppercase tracking-widest text-slate-400 mb-1">Quick Action</h3>
              <p className="text-lg font-bold mb-6 leading-tight">Start marking today's attendance roster now.</p>
              <button 
                onClick={() => onNavigate('attendance')}
                className="w-full bg-blue-600 hover:bg-blue-500 text-white rounded-xl py-3 px-4 text-xs font-black transition-all flex items-center justify-between group-hover:shadow-lg group-hover:shadow-blue-500/30 cursor-pointer"
              >
                <span>Check-In Workers</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
            {/* Aesthetic Background Accents */}
            <div className="absolute -right-4 -bottom-4 w-32 h-32 bg-blue-600/20 rounded-full blur-3xl group-hover:scale-150 transition-transform duration-700"></div>
            <div className="absolute -left-4 top-1/2 w-16 h-16 bg-indigo-600/30 rounded-full blur-2xl group-hover:-translate-y-4 transition-transform duration-500"></div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
            <h3 className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-4">Workforce Stats</h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700">Active Workers</span>
                <span className="text-sm font-black text-slate-900">{employees.length}</span>
              </div>
              <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                <div className="bg-blue-600 h-full rounded-full transition-all duration-1000" style={{ width: employees.length > 0 ? '100%' : '0%' }}></div>
              </div>
              <p className="text-[10px] text-slate-500 font-medium">All registered workers are currently active in the system.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
