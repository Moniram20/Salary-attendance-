/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  Wallet, 
  Trash2, 
  Edit2, 
  Search, 
  Calendar, 
  X,
  FileText,
  AlertTriangle
} from 'lucide-react';
import { Employee, AdvanceRecord } from '../types';

interface AdvanceManagerProps {
  employees: Employee[];
  advances: AdvanceRecord[];
  currencySymbol: string;
  onAddAdvance: (record: Omit<AdvanceRecord, 'id' | 'userId' | 'employeeEmail'>) => void;
  onEditAdvance: (record: Omit<AdvanceRecord, 'userId' | 'employeeEmail'>) => void;
  onDeleteAdvance: (id: string) => void;
  showNotification: (msg: string, type: 'success' | 'error') => void;
}

export default function AdvanceManager({
  employees,
  advances,
  currencySymbol,
  onAddAdvance,
  onEditAdvance,
  onDeleteAdvance,
  showNotification,
}: AdvanceManagerProps) {
  const [isAddingMode, setIsAddingMode] = useState(false);
  const [editingRecord, setEditingRecord] = useState<AdvanceRecord | null>(null);
  const [searchFilter, setSearchFilter] = useState('');

  // Form Fields
  const [employeeId, setEmployeeId] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [amount, setAmount] = useState('');
  const [notes, setNotes] = useState('');

  const resetForm = () => {
    setEmployeeId('');
    setDate(new Date().toISOString().split('T')[0]);
    setAmount('');
    setNotes('');
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!employeeId) return showNotification('Please select an employee', 'error');
    if (!amount || Number(amount) <= 0) return showNotification('Advance amount must be greater than 0', 'error');

    onAddAdvance({
      employeeId,
      date,
      amount: Number(amount),
      notes: notes.trim()
    });

    setIsAddingMode(false);
    resetForm();
  };

  const openEdit = (record: AdvanceRecord) => {
    setEditingRecord(record);
    setEmployeeId(record.employeeId);
    setDate(record.date);
    setAmount(record.amount.toString());
    setNotes(record.notes);
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRecord) return;
    if (!employeeId) return showNotification('Please select an employee', 'error');
    if (!amount || Number(amount) <= 0) return showNotification('Advance amount must be greater than 0', 'error');

    onEditAdvance({
      id: editingRecord.id,
      employeeId,
      date,
      amount: Number(amount),
      notes: notes.trim()
    });

    setEditingRecord(null);
    resetForm();
  };

  const getEmployeeName = (id: string) => {
    const emp = employees.find(e => e.id === id);
    return emp ? emp.name : 'Unknown Worker';
  };

  const filteredAdvances = advances.filter(item => {
    const workerName = getEmployeeName(item.employeeId).toLowerCase();
    const matchesSearch = workerName.includes(searchFilter.toLowerCase()) || 
      item.employeeId.toLowerCase().includes(searchFilter.toLowerCase()) ||
      item.notes.toLowerCase().includes(searchFilter.toLowerCase());
    return matchesSearch;
  });

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row gap-3 justify-between items-start sm:items-center">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Advances Ledger</h2>
          <p className="text-xs text-slate-500 font-medium">Manage pre-payout allocations and deposit ledger adjustments</p>
        </div>
        <button
          onClick={() => {
            resetForm();
            setEditingRecord(null);
            setIsAddingMode(true);
            if (employees.length > 0) {
              setEmployeeId(employees[0].id);
            }
          }}
          disabled={employees.length === 0}
          className="bg-blue-600 disabled:bg-slate-100 disabled:text-slate-400 hover:bg-blue-700 text-white rounded-xl py-2.5 px-4 font-bold text-xs flex items-center justify-center gap-2 shadow-sm cursor-pointer transition-all active:scale-95 shrink-0"
        >
          <Wallet className="w-4 h-4" /> Issue Advance Fund
        </button>
      </div>

      {/* Issuing / Modifying Form Panel */}
      {(isAddingMode || editingRecord) && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-1.5 h-full bg-blue-600"></div>

          <div className="flex justify-between items-center mb-4">
            <h3 className="font-bold text-slate-800 text-sm uppercase tracking-wide">
              {editingRecord ? 'Edit Issued Advance Log' : 'Issue Advance Fund Record'}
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
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Select Employee</label>
              <select
                value={employeeId}
                onChange={(e) => setEmployeeId(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 focus:border-blue-500 focus:bg-white focus:outline-hidden py-2.5 px-3 rounded-lg text-sm font-semibold text-slate-800"
                required
                disabled={!!editingRecord}
              >
                <option value="">-- Select Employee --</option>
                {employees.map(e => (
                  <option key={e.id} value={e.id}>
                    {e.name} ({e.id})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Payment Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 focus:border-blue-500 focus:bg-white focus:outline-hidden py-2.5 px-3 rounded-lg text-sm font-semibold text-slate-800"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Advance Amount ({currencySymbol})</label>
              <input
                type="number"
                placeholder="e.g. 1000"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 focus:border-blue-500 focus:bg-white focus:outline-hidden py-2.5 px-3 rounded-lg text-sm font-semibold text-slate-800"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Explanatory Notes / Remarks</label>
              <input
                type="text"
                placeholder="e.g. Emergency assistance, festival advance"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 focus:border-blue-500 focus:bg-white focus:outline-hidden py-2.5 px-3 rounded-lg text-sm font-semibold text-slate-800"
              />
            </div>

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
                {editingRecord ? 'Save Changes' : 'Record Placement'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Advance Search Filters */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-3.5 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search advances by worker, key ID, reason note..."
            value={searchFilter}
            onChange={(e) => setSearchFilter(e.target.value)}
            className="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-4 py-2.5 focus:outline-hidden focus:border-blue-500 text-sm font-semibold text-slate-800 shadow-sm transition-all"
          />
        </div>
      </div>

      {employees.length === 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex gap-3 text-sm text-amber-800">
          <AlertTriangle className="w-5 h-5 shrink-0" />
          <span>You must create at least one employee in the Employee tab before issuing advance payments.</span>
        </div>
      )}

      {/* Table/Card details of advances */}
      {filteredAdvances.length === 0 ? (
        <div className="text-center py-12 px-6 bg-white border rounded-2xl border-slate-200 text-slate-400 text-sm flex flex-col items-center justify-center">
          <Wallet className="w-12 h-12 text-slate-300 mb-2" />
          <h4 className="font-bold text-slate-800 text-sm">No Advances Issued</h4>
          <p className="text-xs text-slate-500 mt-1 max-w-sm leading-relaxed text-center">
            Keep track of short term loans and daily wage borrowings here. They will be subtracted automatically during salary payouts.
          </p>
        </div>
      ) : (
        /* Mobile- first advance items */
        <div className="space-y-3">
          {filteredAdvances.map((adv) => {
            const empName = getEmployeeName(adv.employeeId);

            return (
              <div 
                key={adv.id}
                className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm hover:border-slate-300 transition-colors flex flex-col justify-between"
                id={`advance-ledger-item-${adv.id}`}
              >
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <span className="text-[9px] font-mono font-bold uppercase text-amber-700 bg-amber-50 px-2 py-0.5 rounded">
                      {adv.employeeId}
                    </span>
                    <h4 className="text-sm font-bold text-slate-900 mt-1 block break-words">{empName}</h4>
                    
                    <div className="flex flex-col gap-1 mt-1.5">
                      <span className="flex items-center gap-1 font-medium text-[10px] text-slate-500 font-mono">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" /> {new Date(adv.date).toLocaleDateString()}
                      </span>
                      {adv.notes && (
                        <p className="text-xs text-slate-500 font-semibold italic flex items-center gap-1 mt-0.5 break-words">
                          <FileText className="w-3 h-3 text-slate-400 shrink-0" /> "{adv.notes}"
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="text-[10px] text-slate-400 block font-bold uppercase tracking-wider leading-none">Deducted Adv</span>
                    <span className="text-lg font-extrabold text-rose-500 block mt-1">
                      {currencySymbol}{adv.amount.toLocaleString()}
                    </span>
                  </div>
                </div>

                <div className="flex gap-2 justify-end mt-4 pt-3.5 border-t border-slate-100">
                  <button
                    onClick={() => openEdit(adv)}
                    className="p-1 px-2.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 hover:border-slate-300 rounded-lg text-[10px] font-bold text-slate-600 hover:text-slate-800 flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <Edit2 className="w-3 h-3 text-slate-400" /> Edit Record
                  </button>
                  <button
                    onClick={() => {
                      if (confirm(`Remove cash advance of ${currencySymbol}${adv.amount} logged for ${empName}?`)) {
                        onDeleteAdvance(adv.id);
                        showNotification('Advance payout log deleted from database.', 'success');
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
