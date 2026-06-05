/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { 
  CalendarDays, 
  CheckCircle, 
  XCircle, 
  Clock, 
  User
} from 'lucide-react';
import { LeaveRequest, LeaveStatus, Employee } from '../types';

interface LeaveManagerProps {
  isEmployee: boolean;
  employee?: Employee | null;
  adminId: string;
  leaveRequests: LeaveRequest[];
  onAddRequest: (record: Omit<LeaveRequest, 'id' | 'status' | 'createdAt'>) => void;
  onUpdateStatus: (id: string, status: 'approved' | 'rejected') => void;
}

export default function LeaveManager({ 
  isEmployee, 
  employee, 
  adminId, 
  leaveRequests, 
  onAddRequest, 
  onUpdateStatus 
}: LeaveManagerProps) {
  const [showAddForm, setShowAddForm] = React.useState(false);
  const [formData, setFormData] = React.useState({ startDate: '', endDate: '', reason: '' });

  const sortedRequests = [...leaveRequests].sort((a, b) => 
    new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!employee) return;
    onAddRequest({
      employeeId: employee.id,
      employeeName: employee.name,
      employeeEmail: employee.email || '',
      startDate: formData.startDate,
      endDate: formData.endDate,
      reason: formData.reason,
      userId: adminId
    });
    setFormData({ startDate: '', endDate: '', reason: '' });
    setShowAddForm(false);
  };

  const getStatusColor = (status: LeaveStatus) => {
    switch (status) {
      case 'approved': return 'bg-emerald-50 text-emerald-700 border-emerald-100';
      case 'rejected': return 'bg-rose-50 text-rose-700 border-rose-100';
      default: return 'bg-amber-50 text-amber-700 border-amber-100';
    }
  };

  const getStatusIcon = (status: LeaveStatus) => {
    switch (status) {
      case 'approved': return <CheckCircle className="w-4 h-4" />;
      case 'rejected': return <XCircle className="w-4 h-4" />;
      default: return <Clock className="w-4 h-4" />;
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="bg-white p-8 rounded-[38px] border border-slate-100 shadow-xl relative overflow-hidden group">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div className="flex items-center gap-4">
            <div className="p-4 bg-blue-600 rounded-3xl text-white shadow-lg shadow-blue-200">
              <CalendarDays className="w-8 h-8" />
            </div>
            <div>
              <h2 className="text-3xl font-black text-slate-900 tracking-tight">{isEmployee ? 'My Leave Requests' : 'Leave Management'}</h2>
              <p className="text-slate-500 font-medium tracking-tight">{isEmployee ? 'Track and apply for leave permissions' : 'Review and process employee leave applications'}</p>
            </div>
          </div>
          
          {isEmployee && (
            <button 
              onClick={() => setShowAddForm(!showAddForm)}
              className="bg-blue-600 hover:bg-blue-700 text-white font-black px-6 py-4 rounded-3xl flex items-center gap-2 shadow-lg shadow-blue-200 transition active:scale-95 cursor-pointer"
            >
              <CalendarDays className="w-5 h-5" />
              {showAddForm ? 'Cancel Request' : 'Apply for Leave'}
            </button>
          )}
        </div>
        <CalendarDays className="absolute -right-8 -bottom-8 w-48 h-48 text-blue-500/5 -rotate-12" />
      </div>

      {showAddForm && (
        <form onSubmit={handleSubmit} className="bg-white p-8 rounded-[32px] border border-slate-100 shadow-xl animate-in zoom-in duration-300">
          <div className="grid md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Start Date</label>
              <input 
                type="date" 
                required
                value={formData.startDate}
                onChange={(e) => setFormData({...formData, startDate: e.target.value})}
                className="w-full bg-slate-50 border border-slate-100 rounded-2xl p-4 text-sm font-bold text-slate-700 focus:outline-none focus:ring-4 focus:ring-blue-500/10 transition"
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">End Date</label>
              <input 
                type="date" 
                required
                value={formData.endDate}
                onChange={(e) => setFormData({...formData, endDate: e.target.value})}
                className="w-full bg-slate-50 border border-slate-100 rounded-2xl p-4 text-sm font-bold text-slate-700 focus:outline-none focus:ring-4 focus:ring-blue-500/10 transition"
              />
            </div>
          </div>
          <div className="mt-6 space-y-2">
            <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Reason for Leave</label>
            <textarea 
              required
              placeholder="Please provide a brief reason..."
              value={formData.reason}
              onChange={(e) => setFormData({...formData, reason: e.target.value})}
              className="w-full bg-slate-50 border border-slate-100 rounded-2xl p-4 text-sm font-bold text-slate-700 focus:outline-none focus:ring-4 focus:ring-blue-500/10 transition h-32 resize-none"
            />
          </div>
          <div className="mt-8">
            <button 
              type="submit"
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-black py-4 rounded-3xl shadow-lg shadow-emerald-200 transition active:scale-[0.98] cursor-pointer"
            >
              Submit Application
            </button>
          </div>
        </form>
      )}

      <div className="grid gap-4">
        {sortedRequests.length === 0 ? (
          <div className="p-12 bg-white rounded-[32px] border border-dashed border-slate-200 flex flex-col items-center justify-center text-center">
            <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4">
              <CalendarDays className="w-8 h-8 text-slate-300" />
            </div>
            <p className="text-slate-500 font-black tracking-tight">No leave requests found</p>
          </div>
        ) : (
          sortedRequests.map((request) => (
            <div 
              key={request.id}
              className="bg-white p-6 rounded-[32px] border border-slate-100 shadow-lg hover:shadow-xl transition-all group border-l-4 border-l-blue-600"
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 bg-slate-50 rounded-2xl flex items-center justify-center text-slate-400 shrink-0">
                    <User className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-black text-slate-900 text-lg leading-none mb-1">{request.employeeName}</h3>
                    <p className="text-xs text-slate-400 font-bold uppercase tracking-widest">{request.employeeId}</p>
                    <div className="flex items-center gap-4 mt-3 text-slate-600">
                      <div className="flex items-center gap-1.5 text-sm font-bold">
                        <CalendarDays className="w-4 h-4 text-blue-500" />
                        <span>{request.startDate} to {request.endDate}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex-1 max-w-md">
                  <div className="p-4 bg-slate-50 rounded-2xl">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Reason for Leave</p>
                    <p className="text-sm text-slate-600 font-medium italic">"{request.reason}"</p>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <div className={`flex items-center gap-1.5 px-4 py-2 rounded-2xl text-[10px] font-black uppercase tracking-widest border ${getStatusColor(request.status)}`}>
                    {getStatusIcon(request.status)}
                    {request.status}
                  </div>

                  {request.status === 'pending' && (
                    <div className="flex gap-2 ml-4">
                      <button 
                        onClick={() => onUpdateStatus(request.id, 'approved')}
                        className="p-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl shadow-lg shadow-emerald-200 transition active:scale-90 cursor-pointer"
                        title="Approve"
                      >
                        <CheckCircle className="w-5 h-5" />
                      </button>
                      <button 
                        onClick={() => onUpdateStatus(request.id, 'rejected')}
                        className="p-3 bg-rose-600 hover:bg-rose-700 text-white rounded-2xl shadow-lg shadow-rose-200 transition active:scale-90 cursor-pointer"
                        title="Reject"
                      >
                        <XCircle className="w-5 h-5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
