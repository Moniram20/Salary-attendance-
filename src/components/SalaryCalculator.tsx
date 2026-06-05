/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  Calculator, 
  ChevronLeft, 
  ChevronRight, 
  Coins, 
  Calendar,
  X,
  HelpCircle
} from 'lucide-react';
import { Employee, AttendanceDb, OvertimeRecord, AdvanceRecord, SalaryCalculation, AttendanceRecord } from '../types';

interface SalaryCalculatorProps {
  employees: Employee[];
  attendance: AttendanceDb;
  overtime: OvertimeRecord[];
  advances: AdvanceRecord[];
  currencySymbol: string;
}

export default function SalaryCalculator({
  employees,
  attendance,
  overtime,
  advances,
  currencySymbol,
}: SalaryCalculatorProps) {
  const [targetMonth, setTargetMonth] = useState(new Date().getMonth()); // 0-11
  const [targetYear, setTargetYear] = useState(new Date().getFullYear());
  const [selectedDetailEmployee, setSelectedDetailEmployee] = useState<Employee | null>(null);

  const monthsList = [
    'January', 'February', 'March', 'April', 'May', 'June', 
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const shiftMonth = (direction: 'prev' | 'next') => {
    if (direction === 'prev') {
      if (targetMonth === 0) {
        setTargetMonth(11);
        setTargetYear(targetYear - 1);
      } else {
        setTargetMonth(targetMonth - 1);
      }
    } else {
      if (targetMonth === 11) {
        setTargetMonth(0);
        setTargetYear(targetYear + 1);
      } else {
        setTargetMonth(targetMonth + 1);
      }
    }
  };

  // Run Calculations
  const calculateSalaryForEmployee = (emp: Employee): SalaryCalculation => {
    let presentDays = 0;
    let halfDays = 0;
    let absentDays = 0;
    let leaveDays = 0;

    // Scan all attendance database
    Object.keys(attendance).forEach(dateKey => {
      const d = new Date(dateKey);
      if (d.getFullYear() === targetYear && d.getMonth() === targetMonth) {
        const record = attendance[dateKey][emp.id];
        if (record) {
          if (record.status === 'Present') presentDays += 1;
          else if (record.status === 'Half Day') halfDays += 1;
          else if (record.status === 'Absent') absentDays += 1;
          else if (record.status === 'Leave') leaveDays += 1;
        }
      }
    });

    // Wage Multipliers
    const basicSalary = (presentDays * emp.dailyWage) + (halfDays * (emp.dailyWage / 2));

    // Overtime calculation
    const monthlyOT = overtime.filter(ot => {
      const d = new Date(ot.date);
      return ot.employeeId === emp.id && d.getFullYear() === targetYear && d.getMonth() === targetMonth;
    });
    
    const overtimeHours = monthlyOT.reduce((sum, ot) => sum + ot.hours, 0);
    const overtimeAmount = monthlyOT.reduce((sum, ot) => sum + (ot.hours * ot.ratePerHour), 0);

    // Advances calculation
    const monthlyAdvances = advances.filter(adv => {
      const d = new Date(adv.date);
      return adv.employeeId === emp.id && d.getFullYear() === targetYear && d.getMonth() === targetMonth;
    });

    const advanceAmount = monthlyAdvances.reduce((sum, adv) => sum + adv.amount, 0);

    // Net pay formula: Base (P*Wage + H*Wage/2) + Overtime - Advances
    const netSalary = Math.max(0, basicSalary + overtimeAmount - advanceAmount);

    return {
      employeeId: emp.id,
      employeeName: emp.name,
      dailyWage: emp.dailyWage,
      presentDays,
      halfDays,
      absentDays,
      leaveDays,
      basicSalary,
      overtimeHours,
      overtimeAmount,
      advanceAmount,
      netSalary
    };
  };

  // Detailed ledger events for popup
  const getEmployeeLogsForMonth = (empId: string) => {
    const attendanceLogs: { date: string; record: AttendanceRecord }[] = [];
    const otLogs: OvertimeRecord[] = [];
    const advLogs: AdvanceRecord[] = [];

    // Scan attendance keys
    Object.keys(attendance).forEach(dateKey => {
      const d = new Date(dateKey);
      if (d.getFullYear() === targetYear && d.getMonth() === targetMonth) {
        const record = attendance[dateKey][empId];
        if (record) {
          attendanceLogs.push({ date: dateKey, record });
        }
      }
    });
    attendanceLogs.sort((a, b) => b.date.localeCompare(a.date));

    // Filter overtime
    overtime.forEach(ot => {
      const d = new Date(ot.date);
      if (ot.employeeId === empId && d.getFullYear() === targetYear && d.getMonth() === targetMonth) {
        otLogs.push(ot);
      }
    });
    otLogs.sort((a, b) => b.date.localeCompare(a.date));

    // Filter advances
    advances.forEach(adv => {
      const d = new Date(adv.date);
      if (adv.employeeId === empId && d.getFullYear() === targetYear && d.getMonth() === targetMonth) {
        advLogs.push(adv);
      }
    });
    advLogs.sort((a, b) => b.date.localeCompare(a.date));

    return { attendanceLogs, otLogs, advLogs };
  };

  const calculatedSalaries = employees.map(emp => calculateSalaryForEmployee(emp));
  const totalPayoutEst = calculatedSalaries.reduce((sum, s) => sum + s.netSalary, 0);

  return (
    <div className="space-y-6">
      {/* Month Selector Panel */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex justify-between items-center">
        <button 
          onClick={() => shiftMonth('prev')}
          className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500 cursor-pointer transition-colors"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <div className="text-center">
          <h3 className="font-bold text-slate-900 text-sm md:text-base flex items-center gap-2 justify-center">
            <Calculator className="w-5 h-5 text-indigo-600 animate-bounce-subtle" />
            Payroll Calendar: <span className="text-blue-600">{monthsList[targetMonth]} {targetYear}</span>
          </h3>
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Running Est Payments: {currencySymbol}{totalPayoutEst.toLocaleString()}</span>
        </div>
        <button 
          onClick={() => shiftMonth('next')}
          className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500 cursor-pointer transition-colors"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      {employees.length === 0 ? (
        <div className="text-center py-12 px-6 bg-white border border-slate-200 rounded-2xl flex flex-col items-center">
          <HelpCircle className="w-12 h-12 text-slate-300 mb-2" />
          <h3 className="font-bold text-slate-800">Assign Workers to Start</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm leading-relaxed">
            Once you add active laborers in the Workforce roster, they will appear on this automatic payroll sheet.
          </p>
        </div>
      ) : (
        /* Dynamic listing of staff salary slips */
        <div className="space-y-3">
          {employees.map(emp => {
            const slip = calculateSalaryForEmployee(emp);

            return (
              <div 
                key={emp.id}
                className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 flex flex-col gap-3 relative overflow-hidden hovering-accent"
                id={`payroll-slip-card-${emp.id}`}
              >
                {/* Employee Header details */}
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <span className="text-[9px] font-mono bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full font-bold uppercase">{emp.id}</span>
                    <h4 className="text-sm font-bold text-slate-900 mt-1">{emp.name}</h4>
                    <span className="text-[10px] text-slate-400 font-medium">Daily wage standard: {currencySymbol}{emp.dailyWage.toLocaleString()}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-slate-400 font-bold block uppercase tracking-wide">Net Salary Payable</span>
                    <span className="text-lg font-black text-emerald-600 block mt-0.5">
                      {currencySymbol}{slip.netSalary.toLocaleString()}
                    </span>
                  </div>
                </div>

                {/* Sub Calculation grid split indicators */}
                <div className="grid grid-cols-3 gap-2 py-2 border-y border-slate-100 text-[11px] font-medium text-slate-600">
                  <div className="bg-slate-50 p-2 rounded-lg text-center">
                    <span className="block text-[9px] text-slate-400 font-bold mb-0.5">Days Worked</span>
                    <span className="font-bold text-slate-800">
                      P: {slip.presentDays} • H: {slip.halfDays}
                    </span>
                  </div>
                  <div className="bg-indigo-50/20 p-2 rounded-lg text-center border border-indigo-100/10">
                    <span className="block text-[9px] text-indigo-500 font-bold mb-0.5">+ Overtime</span>
                    <span className="font-bold text-indigo-800">
                      {currencySymbol}{slip.overtimeAmount.toLocaleString()} <span className="text-[9px] font-normal font-mono">({slip.overtimeHours} hrs)</span>
                    </span>
                  </div>
                  <div className="bg-rose-50/20 p-2 rounded-lg text-center border border-rose-100/10">
                    <span className="block text-[9px] text-rose-500 font-bold mb-0.5">- Advances</span>
                    <span className="font-bold text-rose-700">
                      {currencySymbol}{slip.advanceAmount.toLocaleString()}
                    </span>
                  </div>
                </div>

                {/* Action buttons */}
                <div className="flex justify-between items-center mt-1">
                  <span className="text-[10px] font-mono text-slate-400 flex items-center gap-1">
                    Base Salary: {currencySymbol}{slip.basicSalary.toLocaleString()}
                  </span>
                  <button
                    onClick={() => setSelectedDetailEmployee(emp)}
                    className="p-1.5 px-3.5 bg-slate-100 hover:bg-blue-600 text-slate-700 hover:text-white rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    View Cash Breakdown
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Slide Out Ledger Detail View Overlay / Modal */}
      {selectedDetailEmployee && (
        <div className="fixed inset-0 bg-slate-900/40 z-50 flex items-center justify-center p-4 backdrop-blur-xs animate-fade-in text-slate-800">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden max-h-[85vh] flex flex-col justify-between border border-slate-200">
            {/* Header */}
            <div className="bg-slate-50 px-5 py-4 border-b border-slate-150 flex justify-between items-center">
              <div>
                <span className="text-[9px] font-mono font-bold uppercase bg-slate-200 text-slate-600 px-1.5 py-0.5 rounded">
                  {selectedDetailEmployee.id}
                </span>
                <h3 className="font-bold text-slate-900 text-base mt-1 block break-words">
                  Calculation Breakdown
                </h3>
                <p className="text-xs text-slate-500 font-bold">{selectedDetailEmployee.name}</p>
              </div>
              <button 
                onClick={() => setSelectedDetailEmployee(null)}
                className="text-slate-400 hover:text-slate-600 p-1.5 hover:bg-slate-200 rounded-lg cursor-pointer transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content (Scrollable ledger) */}
            <div className="p-5 overflow-y-auto space-y-5 flex-1 select-none">
              {/* Computed Summary Stats */}
              {(() => {
                const slip = calculateSalaryForEmployee(selectedDetailEmployee);
                return (
                  <div className="bg-linear-to-b from-indigo-50 to-white border border-indigo-100 rounded-xl p-4 space-y-2.5">
                    <span className="text-[10px] font-extrabold uppercase text-indigo-500 tracking-wider">Net Salary Formula</span>
                    <div className="grid grid-cols-2 gap-y-1.5 text-xs text-slate-600">
                      <div>Base Earned Wage:</div>
                      <div className="text-right font-semibold text-slate-800">
                        {currencySymbol}{slip.basicSalary.toLocaleString()}
                      </div>
                      
                      <div>OT Add On:</div>
                      <div className="text-right font-semibold text-indigo-600">
                        + {currencySymbol}{slip.overtimeAmount.toLocaleString()}
                      </div>
                      
                      <div>Advance Deductions:</div>
                      <div className="text-right font-semibold text-rose-500">
                        - {currencySymbol}{slip.advanceAmount.toLocaleString()}
                      </div>
                      
                      <div className="border-t border-indigo-150 pt-1.5 font-bold text-slate-900">Computed Net:</div>
                      <div className="border-t border-indigo-150 pt-1.5 text-right font-black text-emerald-600 text-sm">
                        {currencySymbol}{slip.netSalary.toLocaleString()}
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Specific event registries */}
              {(() => {
                const logs = getEmployeeLogsForMonth(selectedDetailEmployee.id);
                return (
                  <div className="space-y-4">
                    {/* Attendance registers logs */}
                    <div>
                      <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wide mb-2 flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" /> Attendance logs ({logs.attendanceLogs.length})
                      </h4>
                      {logs.attendanceLogs.length === 0 ? (
                        <p className="text-xs text-slate-400 italic">No attendance events recorded for this employee in index.</p>
                      ) : (
                        <div className="grid grid-cols-2 gap-1.5 max-h-[120px] overflow-y-auto border border-slate-200 p-2.5 bg-slate-50/50 rounded-lg">
                          {logs.attendanceLogs.map((log, i) => (
                            <div key={i} className="text-xs flex items-center justify-between border-b border-slate-50 pb-1 last:border-0">
                              <span className="font-medium text-slate-600 font-mono">{log.date}</span>
                              <span className={`font-black uppercase px-2 py-0.5 rounded text-[10px] ${
                                log.record.status === 'Present' ? 'bg-emerald-100 text-emerald-800' :
                                log.record.status === 'Half Day' ? 'bg-amber-100 text-amber-800' :
                                log.record.status === 'Absent' ? 'bg-rose-100 text-rose-800' :
                                'bg-blue-100 text-blue-800'
                              }`}>
                                {log.record.status}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Overtime registers logs */}
                    <div>
                      <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wide mb-2 flex items-center gap-1.5">
                        <Coins className="w-3.5 h-3.5 text-indigo-400" /> Overtime hours ({logs.otLogs.length})
                      </h4>
                      {logs.otLogs.length === 0 ? (
                        <p className="text-xs text-slate-400 italic">No overtime logs allocated in this month.</p>
                      ) : (
                        <div className="space-y-1.5 max-h-[120px] overflow-y-auto bg-slate-50/50 p-2 rounded-lg text-xs">
                          {logs.otLogs.map((ot) => (
                            <div key={ot.id} className="flex justify-between items-center text-slate-700">
                              <span className="font-mono text-slate-500">{ot.date} ({ot.hours} hrs @ {currencySymbol}{ot.ratePerHour}/hr)</span>
                              <span className="font-bold text-indigo-600">+{currencySymbol}{(ot.hours * ot.ratePerHour).toLocaleString()}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Advance cash registries logs */}
                    <div>
                      <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wide mb-2 flex items-center gap-1.5">
                        <Coins className="w-3.5 h-3.5 text-rose-400" /> Issued Advances ({logs.advLogs.length})
                      </h4>
                      {logs.advLogs.length === 0 ? (
                        <p className="text-xs text-slate-400 italic">No advances given in this month.</p>
                      ) : (
                        <div className="space-y-1.5 max-h-[120px] overflow-y-auto bg-slate-50/50 p-2 rounded-lg text-xs">
                          {logs.advLogs.map((adv) => (
                            <div key={adv.id} className="flex flex-col gap-0.5 border-b border-slate-100 pb-1.5 last:border-0 last:pb-0 text-slate-700">
                              <div className="flex justify-between items-center">
                                <span className="font-mono text-slate-500 font-semibold">{adv.date}</span>
                                <span className="font-bold text-rose-600">-{currencySymbol}{adv.amount.toLocaleString()}</span>
                              </div>
                              {adv.notes && (
                                <span className="text-[10px] text-slate-400 italic font-mono block">Remarks: "{adv.notes}"</span>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Footer buttons */}
            <div className="bg-slate-50 px-5 py-4 border-t border-slate-150 text-right">
              <button
                onClick={() => setSelectedDetailEmployee(null)}
                className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-lg cursor-pointer transition-colors shadow-xs"
              >
                Approve Breakdown View
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
