/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  Clock, 
  Trash2, 
  Edit2, 
  Search, 
  Calendar, 
  X,
  AlertTriangle
} from 'lucide-react';
import { Employee, OvertimeRecord } from '../types';

interface OvertimeManagerProps {
  employees: Employee[];
  overtime: OvertimeRecord[];
  currencySymbol: string;
  onAddOvertime: (record: Omit<OvertimeRecord, 'id' | 'userId' | 'employeeEmail'>) => void;
  onEditOvertime: (record: Omit<OvertimeRecord, 'userId' | 'employeeEmail'>) => void;
  onDeleteOvertime: (id: string) => void;
  showNotification: (msg: string, type: 'success' | 'error') => void;
}

export default function OvertimeManager({
  employees,
  overtime,
  currencySymbol,
  onAddOvertime,
  onEditOvertime,
  onDeleteOvertime,
  showNotification,
}: OvertimeManagerProps) {
  const [isAddingMode, setIsAddingMode] = useState(false);
  const [editingRecord, setEditingRecord] = useState<OvertimeRecord | null>(null);
  const [employeeSearchFilter, setEmployeeSearchFilter] = useState('');
  
  // Form Fields
  const [employeeId, setEmployeeId] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [hours, setHours] = useState('');
  const [ratePerHour, setRatePerHour] = useState('');

  // Handle Employee selection to auto-propose rate per hour (Daily wage / 8 hours)
  const handleEmployeeChange = (id: string) => {
    setEmployeeId(id);
    const selectedEmp = employees.find(e => e.id === id);
    if (selectedEmp) {
      // Suggest recommended hourly rate based on wage/8
      const recommendedRate = Math.round(selectedEmp.dailyWage / 8);
      setRatePerHour(recommendedRate.toString());
    }
  };

  const resetForm = () => {
    setEmployeeId('');
    setDate(new Date().toISOString().split('T')[0]);
    setHours('');
    setRatePerHour('');
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!employeeId) return showNotification('Please select an employee', 'error');
    if (!hours || Number(hours) <= 0) return showNotification('Hours must be greater than 0', 'error');
    if (!ratePerHour || Number(ratePerHour) <= 0) return showNotification('Rate per hour must be greater than 0', 'error');

    onAddOvertime({
      employeeId,
      date,
      hours: Number(hours),
      ratePerHour: Number(ratePerHour),
    });

    setIsAddingMode(false);
    resetForm();
  };

  const openEdit = (record: OvertimeRecord) => {
    setEditingRecord(record);
    setEmployeeId(record.employeeId);
    setDate(record.date);
    setHours(record.hours.toString());
    setRatePerHour(record.ratePerHour.toString());
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRecord) return;
    if (!employeeId) return showNotification('Please select an employee', 'error');
    if (!hours || Number(hours) <= 0) return showNotification('Hours must be greater than 0', 'error');
    if (!ratePerHour || Number(ratePerHour) <= 0) return showNotification('Rate per hour must be greater than 0', 'error');

    onEditOvertime({
      id: editingRecord.id,
      employeeId,
      date,
      hours: Number(hours),
      ratePerHour: Number(ratePerHour),
    });

    setEditingRecord(null);
    resetForm();
  };

  const getEmployeeName = (id: string) => {
    const emp = employees.find(e => e.id === id);
    return emp ? emp.name : 'Unknown Worker';
  };

  // Filter Overtime Logs
  const filteredOvertime = overtime.filter(item => {
    const workerName = getEmployeeName(item.employeeId).toLowerCase();
    const searchMatch = workerName.includes(employeeSearchFilter.toLowerCase()) || item.employeeId.toLowerCase().includes(employeeSearchFilter.toLowerCase());
    return searchMatch;
  });

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header Panel */}
      <div className="flex flex-col sm:flex-row gap-3 justify-between items-start sm:items-center">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Overtime Logbook</h2>
          <p className="text-xs text-slate-500 font-medium">Record extra hours with proportional wage metrics</p>
        </div>
        <button
          onClick={() => {
            resetForm();
            setEditingRecord(null);
            setIsAddingMode(true);
            // Pre-select first employee if exists
            if (employees.length > 0) {
              handleEmployeeChange(employees[0].id);
            }
          }}
          disabled={employees.length === 0}
          className="bg-blue-600 disabled:bg-slate-100 disabled:text-slate-400 hover:bg-blue-700 text-white rounded-xl py-2.5 px-4 font-bold text-xs flex items-center justify-center gap-2 shadow-sm cursor-pointer transition-all active:scale-95 shrink-0"
        >
          <Clock className="w-4 h-4" /> Log Overtime
        </button>
      </div>

      {/* Editing / Log Overtime Panel Form */}
      {(isAddingMode || editingRecord) && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-1.5 h-full bg-blue-600"></div>

          <div className="flex justify-between items-center mb-4">
            <h3 className="font-bold text-slate-800 text-sm uppercase tracking-wide">
              {editingRecord ? 'Edit Overtime Entry' : 'Log Extra Overtime Hours'}
            </h3>
            <button 
              onClick={() => {
                setIsAddingMode(false);
                setEditingRecord(null);
                resetForm();
              }}
              className="text-slate-400 hover:text-slate-600 cursor-pointer p-1 rounded-lg transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={editingRecord ? handleEditSubmit : handleAddSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Contractor / Laborer</label>
              <select
                value={employeeId}
                onChange={(e) => handleEmployeeChange(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 focus:border-blue-500 focus:bg-white focus:outline-hidden py-2.5 px-3 rounded-lg text-sm font-semibold text-slate-800"
                required
                disabled={!!editingRecord} // Don't change worker on edit for calculations
              >
                <option value="">-- Select Employee --</option>
                {employees.map(e => (
                  <option key={e.id} value={e.id}>
                    {e.name} ({e.id} • Wage: {currencySymbol}{e.dailyWage})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Work Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 focus:border-blue-500 focus:bg-white focus:outline-hidden py-2.5 px-3 rounded-lg text-sm font-semibold text-slate-800"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Worked Hours</label>
              <input
                type="number"
                placeholder="e.g. 3.5"
                step="0.5"
                min="0.5"
                value={hours}
                onChange={(e) => setHours(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 focus:border-blue-500 focus:bg-white focus:outline-hidden py-2.5 px-3 rounded-lg text-sm font-semibold text-slate-800"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Compensation Rate ({currencySymbol} / Hr)</label>
              <div className="relative">
                <input
                  type="number"
                  placeholder="e.g. 100"
                  value={ratePerHour}
                  onChange={(e) => setRatePerHour(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 focus:border-blue-500 focus:bg-white focus:outline-hidden py-2.5 px-3 rounded-lg text-sm font-semibold text-slate-800 pr-12"
                  required
                />
                <span className="absolute right-3 top-3 text-[9px] text-slate-400 font-bold uppercase tracking-wider pointer-events-none bg-slate-100 px-1.5 py-0.5 rounded border border-slate-250">Hourly</span>
              </div>
            </div>

            {/* Simulated Live Calculations */}
            {hours && ratePerHour && (
              <div className="sm:col-span-2 bg-blue-50 p-3 rounded-xl border border-blue-100 flex justify-between items-center text-xs font-semibold text-blue-900 shadow-3xs">
                <span>Calculated Amount:</span>
                <span className="text-sm font-black text-blue-800">
                  {hours} hrs × {currencySymbol}{ratePerHour} = {currencySymbol}{(Number(hours) * Number(ratePerHour)).toLocaleString()}
                </span>
              </div>
            )}

            <div className="sm:col-span-2 flex justify-end gap-2 pt-2 border-t border-slate-100 mt-2">
              <button
                type="button"
                onClick={() => {
                  setIsAddingMode(false);
                  setEditingRecord(null);
                  resetForm();
                }}
                className="px-4 py-2 text-xs font-bold text-slate-500 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs cursor-pointer transition-colors"
              >
                {editingRecord ? 'Save Changes' : 'Record Overtime'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Overtime Filters */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-3.5 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search overtime logs by worker Name or ID..."
            value={employeeSearchFilter}
            onChange={(e) => setEmployeeSearchFilter(e.target.value)}
            className="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-4 py-2.5 focus:outline-hidden focus:border-blue-500 text-sm font-semibold text-slate-800 shadow-sm transition-all"
          />
        </div>
      </div>

      {employees.length === 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex gap-3 text-sm text-amber-800">
          <AlertTriangle className="w-5 h-5 shrink-0" />
          <span>You must create at least one employee in the Employee tab before tracking overtime logs.</span>
        </div>
      )}

      {/* Overtime Record Logs Table / Cards */}
      {filteredOvertime.length === 0 ? (
        <div className="text-center py-12 px-6 bg-white border rounded-2xl border-slate-200 text-slate-400 text-sm flex flex-col items-center justify-center">
          <Clock className="w-12 h-12 text-slate-300 mb-2" />
          <h4 className="font-bold text-slate-800 text-sm">No Overtime Logs Found</h4>
          <p className="text-xs text-slate-500 mt-1 max-w-sm leading-relaxed text-center">
            Record extra worked hours for on-site staff. These sums will be calculated automatically onto their final pay slips.
          </p>
        </div>
      ) : (
        /* Mobile- first Logs list */
        <div className="space-y-3">
          {filteredOvertime.map((ot) => {
            const calculatedSum = ot.hours * ot.ratePerHour;
            const empName = getEmployeeName(ot.employeeId);

            return (
              <div 
                key={ot.id}
                className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm hover:border-slate-300 transition-colors flex flex-col justify-between"
                id={`overtime-log-${ot.id}`}
              >
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <span className="text-[9px] font-mono font-bold uppercase text-blue-600 bg-blue-50 px-2 py-0.5 rounded">
                      {ot.employeeId}
                    </span>
                    <h4 className="text-sm font-bold text-slate-900 mt-1 block break-words">{empName}</h4>
                    
                    <div className="flex gap-2 text-xs text-slate-500 mt-1">
                      <span className="flex items-center gap-1 font-medium bg-slate-50 px-1.5 py-0.5 rounded border border-slate-100 font-mono text-[10px]">
                        <Calendar className="w-3 h-3 text-slate-400" /> {new Date(ot.date).toLocaleDateString()}
                      </span>
                      <span className="flex items-center gap-1 font-extrabold text-slate-700 bg-slate-50 px-1.5 py-0.5 rounded border border-slate-100">
                        Hours: <span className="text-blue-600">{ot.hours} hrs</span>
                      </span>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="text-[10px] text-slate-400 block font-bold uppercase tracking-wider">Earned OT</span>
                    <span className="text-base font-extrabold text-blue-600 block mt-0.5">
                      {currencySymbol}{calculatedSum.toLocaleString()}
                    </span>
                    <span className="text-[10px] text-slate-400 font-medium">({currencySymbol}{ot.ratePerHour}/hr)</span>
                  </div>
                </div>

                {/* Edit and delete control bar */}
                <div className="flex gap-2 justify-end mt-4 pt-3.5 border-t border-slate-100">
                  <button
                    onClick={() => openEdit(ot)}
                    className="p-1 px-2.5 bg-slate-50 hover:bg-blue-50 border border-slate-200 hover:border-blue-200 rounded-lg text-[10px] font-bold text-slate-600 hover:text-blue-750 flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <Edit2 className="w-3 h-3 text-slate-400" /> Edit Log
                  </button>
                  <button
                    onClick={() => {
                      if (confirm(`Remove overtime logged output for ${empName}?`)) {
                        onDeleteOvertime(ot.id);
                        showNotification('Overtime log has been completed wiped.', 'success');
                      }
                    }}
                    className="p-1 px-2.5 bg-slate-50 hover:bg-rose-50 border border-slate-200 hover:border-rose-200 rounded-lg text-[10px] font-bold text-slate-600 hover:text-rose-700 flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <Trash2 className="w-3 h-3 text-slate-400" /> Remove
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
