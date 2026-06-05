/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  Search, 
  Edit2, 
  Trash2, 
  UserPlus, 
  Phone, 
  Wallet, 
  Calendar,
  X,
  AlertTriangle
} from 'lucide-react';
import { Employee } from '../types';

interface EmployeeManagerProps {
  employees: Employee[];
  currencySymbol: string;
  onAddEmployee: (employee: Omit<Employee, 'id'>) => void;
  onEditEmployee: (employee: Employee) => void;
  onDeleteEmployee: (id: string) => void;
  showNotification: (msg: string, type: 'success' | 'error') => void;
}

export default function EmployeeManager({
  employees,
  currencySymbol,
  onAddEmployee,
  onEditEmployee,
  onDeleteEmployee,
  showNotification,
}: EmployeeManagerProps) {
  const [search, setSearch] = useState('');
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [isAddingMode, setIsAddingMode] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Form Fields
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [dailyWage, setDailyWage] = useState('');
  const [joiningDate, setJoiningDate] = useState(new Date().toISOString().split('T')[0]);

  // Clean form values
  const resetForm = () => {
    setName('');
    setMobile('');
    setEmail('');
    setDailyWage('');
    setJoiningDate(new Date().toISOString().split('T')[0]);
  };

  // Submit adding employee
  const handleSubmitAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return showNotification('Name is required', 'error');
    if (!mobile.trim() || mobile.length < 8) return showNotification('Valid mobile number is required', 'error');
    if (!dailyWage || Number(dailyWage) <= 0) return showNotification('Daily wage must be greater than 0', 'error');

    onAddEmployee({
      name: name.trim(),
      mobile: mobile.trim(),
      email: email.trim(),
      role: 'employee',
      dailyWage: Number(dailyWage),
      joiningDate
    });

    resetForm();
    setIsAddingMode(false);
  };

  // Open Edit Employee
  const openEdit = (emp: Employee) => {
    setEditingEmployee(emp);
    setName(emp.name);
    setMobile(emp.mobile);
    setEmail(emp.email || '');
    setDailyWage(emp.dailyWage.toString());
    setJoiningDate(emp.joiningDate);
  };

  // Submit editing employee
  const handleSubmitEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEmployee) return;

    if (!name.trim()) return showNotification('Name is required', 'error');
    if (!mobile.trim() || mobile.length < 8) return showNotification('Valid mobile number is required', 'error');
    if (!dailyWage || Number(dailyWage) <= 0) return showNotification('Daily wage must be greater than 0', 'error');

    onEditEmployee({
      ...editingEmployee,
      name: name.trim(),
      mobile: mobile.trim(),
      email: email.trim(),
      role: 'employee',
      dailyWage: Number(dailyWage),
      joiningDate,
      userId: editingEmployee.userId
    });

    setEditingEmployee(null);
    resetForm();
  };

  // Confirm and Execute Delete
  const handleDelete = (id: string) => {
    onDeleteEmployee(id);
    setConfirmDeleteId(null);
  };

  // Filter Employees
  const filteredEmployees = employees.filter(emp => 
    emp.name.toLowerCase().includes(search.toLowerCase()) ||
    emp.id.toLowerCase().includes(search.toLowerCase()) ||
    emp.mobile.includes(search)
  );

  return (
    <div className="space-y-6">
      {/* Upper Action Bar */}
      <div className="flex flex-col sm:flex-row gap-3 justify-between items-stretch sm:items-center">
        <h2 className="text-xl font-bold text-gray-900">Workforce Details</h2>
        <button
          onClick={() => {
            resetForm();
            setEditingEmployee(null);
            setIsAddingMode(true);
          }}
          className="bg-blue-600 hover:bg-blue-700 text-white rounded-xl py-2.5 px-4 font-semibold text-sm flex items-center justify-center gap-2 shadow-md cursor-pointer transition md:w-auto"
        >
          <UserPlus className="w-4 h-4" /> Register Employee
        </button>
      </div>

      {/* Adding / Editing Modal Panel */}
      {(isAddingMode || editingEmployee) && (
        <div className="bg-white rounded-xl border border-blue-100 shadow-md p-5 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-1.5 h-full bg-blue-600"></div>
          
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-bold text-gray-900 text-lg flex items-center gap-2">
              {editingEmployee ? `Edit Employee (${editingEmployee.id})` : 'Register New Employee'}
            </h3>
            <button 
              onClick={() => {
                setIsAddingMode(false);
                setEditingEmployee(null);
                resetForm();
              }}
              className="text-gray-400 hover:text-gray-600 cursor-pointer p-1 rounded-lg hover:bg-gray-50"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={editingEmployee ? handleSubmitEdit : handleSubmitAdd} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1">Employee Name</label>
              <input
                type="text"
                placeholder="e.g. Rajesh Kumar"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 focus:border-blue-500 focus:bg-white focus:outline-hidden py-2.5 px-3 rounded-lg text-sm font-medium"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1">Mobile Number</label>
              <input
                type="tel"
                placeholder="e.g. 9876543210"
                value={mobile}
                onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))}
                className="w-full bg-gray-50 border border-gray-200 focus:border-blue-500 focus:bg-white focus:outline-hidden py-2.5 px-3 rounded-lg text-sm font-medium"
                maxLength={15}
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1">Link User Email (Optional)</label>
              <input
                type="email"
                placeholder="e.g. rajesh@portal.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 focus:border-blue-500 focus:bg-white focus:outline-hidden py-2.5 px-3 rounded-lg text-sm font-medium"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1">Daily Wage ({currencySymbol})</label>
              <input
                type="number"
                placeholder="e.g. 800"
                value={dailyWage}
                onChange={(e) => setDailyWage(e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 focus:border-blue-500 focus:bg-white focus:outline-hidden py-2.5 px-3 rounded-lg text-sm font-medium"
                min="1"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1">Date of Joining</label>
              <input
                type="date"
                value={joiningDate}
                onChange={(e) => setJoiningDate(e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 focus:border-blue-500 focus:bg-white focus:outline-hidden py-2.5 px-3 rounded-lg text-sm font-medium"
                required
              />
            </div>

            <div className="sm:col-span-2 flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  setIsAddingMode(false);
                  setEditingEmployee(null);
                  resetForm();
                }}
                className="px-4 py-2 text-sm font-semibold text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm cursor-pointer"
              >
                {editingEmployee ? 'Update Roster' : 'Register Employee'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Search Input Filter */}
      <div className="relative">
        <Search className="absolute left-3 top-3.5 w-4 h-4 text-gray-400" />
        <input
          type="text"
          placeholder="Search by worker name, ID register, or mobile..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full bg-white border border-gray-200 rounded-xl pl-9 pr-4 py-3 placeholder:text-gray-400 focus:outline-hidden focus:border-blue-500 text-sm font-medium shadow-2xs"
        />
        {search && (
          <button 
            onClick={() => setSearch('')}
            className="absolute right-3 top-3 p-1 rounded hover:bg-gray-100 text-gray-400 hover:text-gray-600 text-xs cursor-pointer font-bold"
          >
            Clear
          </button>
        )}
      </div>

      {/* Empty State Screen */}
      {filteredEmployees.length === 0 ? (
        <div className="text-center py-12 px-6 bg-white border rounded-2xl border-gray-100 shadow-2xs flex flex-col items-center">
          <UserPlus className="w-12 h-12 text-gray-300 mb-3" />
          <h3 className="font-bold text-gray-800 text-lg">No Employees Registered</h3>
          <p className="text-sm text-gray-500 mt-1 max-w-sm">
            {search 
              ? 'No registered workers match your search query. Try typing another detail.' 
              : 'Add your first worksite contractor or employee to start tracking attendance, calculating advance wages and monthly schedules.'}
          </p>
          {!search && (
            <button
              onClick={() => setIsAddingMode(true)}
              className="mt-4 bg-blue-100 hover:bg-blue-200 text-blue-700 rounded-lg text-sm font-bold px-4 py-2 cursor-pointer transition"
            >
              Add First Employee
            </button>
          )}
        </div>
      ) : (
        /* Grid of employee cards (responsive, mobile friendly) */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredEmployees.map((emp) => (
            <div 
              key={emp.id} 
              className="bg-white rounded-xl border border-gray-100 shadow-2xs p-5 relative overflow-hidden hover:shadow-md transition flex flex-col justify-between"
              id={`employee-card-${emp.id}`}
            >
              <div>
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-[10px] font-mono bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full font-bold uppercase">{emp.id}</span>
                    <h4 className="text-base font-bold text-gray-900 mt-1 block break-words">{emp.name}</h4>
                  </div>
                  <div className="flex gap-1.5 shrink-0">
                    <button
                      onClick={() => openEdit(emp)}
                      className="p-1.5 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg cursor-pointer transition"
                      title="Edit Account"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setConfirmDeleteId(emp.id)}
                      className="p-1.5 text-gray-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer transition"
                      title="Delete Employee"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="border-t border-gray-50 mt-4 pt-3 space-y-2">
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Phone className="w-4 h-4 text-gray-400 shrink-0" />
                    <span className="font-medium">{emp.mobile}</span>
                  </div>
                  {emp.email && (
                    <div className="flex items-center gap-2 text-[10px] text-blue-600 font-bold bg-blue-50 p-2 rounded-lg break-all">
                      <span className="opacity-60">Linked:</span> {emp.email}
                    </div>
                  )}
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Wallet className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span className="font-semibold text-gray-800">
                      Wage: {currencySymbol}{emp.dailyWage.toLocaleString()}<span className="text-xs text-gray-400 font-normal"> / Day</span>
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Calendar className="w-4 h-4 text-gray-400 shrink-0" />
                    <span className="text-xs">Joined: {new Date(emp.joiningDate).toLocaleDateString()}</span>
                  </div>
                </div>
              </div>

              {/* Confirmation warning inside card if deleting */}
              {confirmDeleteId === emp.id && (
                <div className="absolute inset-0 bg-white/95 backdrop-blur-xs flex flex-col justify-center items-center p-4 text-center z-10 animate-fade-in">
                  <AlertTriangle className="w-10 h-10 text-rose-500 mb-1" />
                  <p className="font-bold text-gray-900 text-sm">Delete {emp.name}?</p>
                  <p className="text-xs text-gray-500 max-w-xs mt-0.5 leading-snug">
                    This completely wipes their attendance, overtime logs, and historical accounts from local databases.
                  </p>
                  <div className="flex gap-2 mt-3">
                    <button
                      onClick={() => setConfirmDeleteId(null)}
                      className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-xs font-semibold text-gray-600 rounded-lg cursor-pointer"
                    >
                      Dismiss
                    </button>
                    <button
                      onClick={() => handleDelete(emp.id)}
                      className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-xs font-bold text-white rounded-lg cursor-pointer"
                    >
                      Delete Forever
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
