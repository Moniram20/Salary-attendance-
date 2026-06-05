/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  FileText, 
  Printer, 
  Download, 
  ChevronLeft, 
  ChevronRight, 
  TrendingUp, 
  Wallet, 
  Clock, 
  Users,
  AlertCircle
} from 'lucide-react';
import { Employee, AttendanceDb, OvertimeRecord, AdvanceRecord, SalaryCalculation } from '../types';

interface ReportsProps {
  employees: Employee[];
  attendance: AttendanceDb;
  overtime: OvertimeRecord[];
  advances: AdvanceRecord[];
  currencySymbol: string;
}

export default function Reports({
  employees,
  attendance,
  overtime,
  advances,
  currencySymbol,
}: ReportsProps) {
  const [targetMonth, setTargetMonth] = useState(new Date().getMonth()); // 0-11
  const [targetYear, setTargetYear] = useState(new Date().getFullYear());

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

  // Compile calculations for each worker
  const calculateSalaryForEmployee = (emp: Employee): SalaryCalculation => {
    let presentDays = 0;
    let halfDays = 0;
    let absentDays = 0;
    let leaveDays = 0;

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

    const basicSalary = (presentDays * emp.dailyWage) + (halfDays * (emp.dailyWage / 2));

    const monthlyOT = overtime.filter(ot => {
      const d = new Date(ot.date);
      return ot.employeeId === emp.id && d.getFullYear() === targetYear && d.getMonth() === targetMonth;
    });
    const overtimeHours = monthlyOT.reduce((sum, ot) => sum + ot.hours, 0);
    const overtimeAmount = monthlyOT.reduce((sum, ot) => sum + (ot.hours * ot.ratePerHour), 0);

    const monthlyAdvances = advances.filter(adv => {
      const d = new Date(adv.date);
      return adv.employeeId === emp.id && d.getFullYear() === targetYear && d.getMonth() === targetMonth;
    });
    const advanceAmount = monthlyAdvances.reduce((sum, adv) => sum + adv.amount, 0);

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

  const compiledSlips = employees.map(emp => calculateSalaryForEmployee(emp));

  // Compute Total Sums
  const totalEmployees = employees.length;
  const totalBaseSalary = compiledSlips.reduce((sum, s) => sum + s.basicSalary, 0);
  const totalOvertime = compiledSlips.reduce((sum, s) => sum + s.overtimeAmount, 0);
  const totalAdvances = compiledSlips.reduce((sum, s) => sum + s.advanceAmount, 0);
  const totalNetPayable = compiledSlips.reduce((sum, s) => sum + s.netSalary, 0);

  // Print summary document (styled specifically for A4 printers)
  const triggerPrint = () => {
    window.print();
  };

  // Export database roster in format CSV
  const triggerCsvDownload = () => {
    if (compiledSlips.length === 0) return;

    // Define CSV row items
    const csvHeaders = [
      'Employee ID',
      'Name',
      'Daily Wage rate',
      'Present Days count',
      'Half Days count',
      'Base Wage Earned',
      'Overtime Hours worked',
      'Overtime Pay',
      'Advance Loan deducts',
      'Net Salary Payable'
    ];

    const csvRows = compiledSlips.map(s => [
      s.employeeId,
      s.employeeName,
      s.dailyWage,
      s.presentDays,
      s.halfDays,
      s.basicSalary,
      s.overtimeHours,
      s.overtimeAmount,
      s.advanceAmount,
      s.netSalary
    ]);

    // Build overall content
    let csvContent = `SALARY AND ATTENDANCE MONTHLY REPORT\r\n`;
    csvContent += `Period: ${monthsList[targetMonth]} ${targetYear}\r\n`;
    csvContent += `Report Compiled on: ${new Date().toLocaleDateString()}\r\n`;
    csvContent += `Summary Metrics: Total Staff: ${totalEmployees}, Total Base: ${totalBaseSalary}, Total Overtime: ${totalOvertime}, Total Loans: ${totalAdvances}, Net Payroll: ${totalNetPayable}\r\n\r\n`;
    csvContent += csvHeaders.join(',') + '\r\n';
    
    csvRows.forEach(row => {
      // Escape names if they contain commas
      const escapedRow = row.map(val => {
        const textVal = String(val);
        return textVal.includes(',') ? `"${textVal}"` : textVal;
      });
      csvContent += escapedRow.join(',') + '\r\n';
    });

    // Create browser link to simulate file triggering
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `Salary_Report_${monthsList[targetMonth]}_${targetYear}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 print:m-0 print:p-0 animate-fade-in">
      {/* Month Selection Panel - Hidden in printers */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex justify-between items-center print:hidden">
        <button 
          onClick={() => shiftMonth('prev')}
          className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500 cursor-pointer transition-colors"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <div className="text-center">
          <h3 className="font-bold text-slate-900 text-sm uppercase tracking-wide flex items-center gap-2 justify-center">
            <FileText className="w-4 h-4 text-blue-600" />
            Report Ledger: {monthsList[targetMonth]} {targetYear}
          </h3>
          <span className="text-[10px] text-slate-400 font-medium">Select target period to preview and export monthly statements</span>
        </div>
        <button 
          onClick={() => shiftMonth('next')}
          className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500 cursor-pointer transition-colors"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      {employees.length === 0 ? (
        <div className="text-center py-12 text-slate-400 text-xs border border-dashed rounded-xl border-slate-200 print:hidden bg-slate-50">
          No records registered. Add employees to download structured payroll summary reports.
        </div>
      ) : (
        <div className="space-y-6">
          {/* Printable Sheet Wrapper */}
          <div className="space-y-6 print:bg-white print:text-black">
            
            {/* ONLY VISIBLE ON A4 PRINTS -> Header details */}
            <div className="hidden print:block border-b-2 border-slate-900 pb-3 mb-5 select-none text-left">
              <h1 className="text-2xl font-black uppercase text-slate-900">Workstation Payroll Ledger</h1>
              <p className="text-sm text-slate-500">Period: <span className="font-bold">{monthsList[targetMonth]} {targetYear}</span> • Issued: {new Date().toLocaleDateString()}</p>
            </div>

            {/* Aggregated Totals grid layout */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4" id="aggregates-report-box">
              <div className="bg-white border rounded-2xl border-slate-200 p-4 shadow-sm flex items-center gap-3">
                <div className="p-3 bg-blue-50 text-blue-600 rounded-lg shrink-0 print:bg-slate-100">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <span className="block text-[10px] text-slate-400 font-bold uppercase tracking-wider">Staff Headcount</span>
                  <span className="text-base font-extrabold text-slate-900">{totalEmployees} workers</span>
                </div>
              </div>

              <div className="bg-white border rounded-2xl border-slate-200 p-4 shadow-sm flex items-center gap-3">
                <div className="p-3 bg-blue-50/50 text-blue-600 rounded-lg shrink-0 print:bg-slate-100">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <span className="block text-[10px] text-slate-400 font-bold uppercase tracking-wider">Overtime Sum</span>
                  <span className="text-base font-extrabold text-blue-600">{currencySymbol}{totalOvertime.toLocaleString()}</span>
                </div>
              </div>

              <div className="bg-white border rounded-2xl border-slate-200 p-4 shadow-sm flex items-center gap-3">
                <div className="p-3 bg-rose-50 text-rose-500 rounded-lg shrink-0 print:bg-slate-100 font-semibold">
                  <Wallet className="w-5 h-5" />
                </div>
                <div>
                  <span className="block text-[10px] text-slate-400 font-bold uppercase tracking-wider">Advances Deducted</span>
                  <span className="text-base font-extrabold text-rose-600">{currencySymbol}{totalAdvances.toLocaleString()}</span>
                </div>
              </div>

              <div className="bg-slate-50 border rounded-2xl border-blue-200 p-4 shadow-sm flex items-center gap-3">
                <div className="p-3 bg-blue-600 text-white rounded-lg shrink-0 print:bg-slate-100">
                  <TrendingUp className="w-5 h-5" />
                </div>
                <div>
                  <span className="block text-[10px] text-blue-700 font-bold uppercase tracking-wider">Net Payable</span>
                  <span className="text-base font-extrabold text-blue-600">{currencySymbol}{totalNetPayable.toLocaleString()}</span>
                </div>
              </div>
            </div>

            {/* Table of full summaries */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden select-none">
              <div className="p-4 border-b border-slate-100 flex justify-between items-center print:hidden">
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Complete Payroll Ledger Matrix</h4>
                <div className="flex gap-2.5">
                  <button
                    onClick={triggerPrint}
                    className="p-1.5 px-3 bg-slate-50 border border-slate-200 hover:border-slate-300 rounded-lg text-[10px] font-bold text-slate-600 hover:text-slate-800 flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <Printer className="w-3.5 h-3.5" /> PDF / Print
                  </button>
                  <button
                    onClick={triggerCsvDownload}
                    className="p-1.5 px-3 bg-blue-600 border border-blue-600 hover:bg-blue-700 rounded-lg text-[10px] font-bold text-white flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" /> Export CSV
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-100 text-[9px] font-bold text-slate-500 uppercase tracking-widest">
                      <th className="py-3 px-4">Worker Details</th>
                      <th className="py-3 px-2 text-center">Days Worked</th>
                      <th className="py-3 px-2 text-right">Base Wages</th>
                      <th className="py-3 px-2 text-right text-blue-600">Overtime</th>
                      <th className="py-3 px-2 text-right text-rose-500">Advances</th>
                      <th className="py-3 px-4 text-right text-slate-900">Net Salary</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-semibold text-slate-700">
                    {compiledSlips.map(s => (
                      <tr key={s.employeeId} className="hover:bg-slate-50/50 print:hover:bg-white text-left">
                        <td className="py-3 px-4">
                          <span className="font-mono text-[9px] text-slate-400 font-bold">{s.employeeId}</span>
                          <span className="block font-bold text-slate-900 mt-0.5">{s.employeeName}</span>
                        </td>
                        <td className="py-3 px-2 text-center text-slate-500 font-semibold font-sans">
                          {s.presentDays}P{s.halfDays > 0 ? ` + ${s.halfDays}H` : ''}
                        </td>
                        <td className="py-3 px-2 text-right font-semibold">
                          {currencySymbol}{s.basicSalary.toLocaleString()}
                        </td>
                        <td className="py-3 px-2 text-right text-blue-600 font-semibold">
                          +{currencySymbol}{s.overtimeAmount.toLocaleString()}
                        </td>
                        <td className="py-3 px-2 text-right text-rose-500 font-bold">
                          -{currencySymbol}{s.advanceAmount.toLocaleString()}
                        </td>
                        <td className="py-3 px-4 text-right text-blue-600 font-extrabold text-sm">
                          {currencySymbol}{s.netSalary.toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            
            {/* PRINTER EXPLANATORY SIGNATURE FOOTER */}
            <div className="hidden print:flex justify-between items-center mt-12 pt-8 border-t border-dashed border-slate-400 select-none text-left">
              <div>
                <span className="block font-bold text-slate-800 text-xs">Prepared By:</span>
                <span className="block text-xs border-b border-black w-40 mt-6 md:w-52"></span>
                <span className="block text-[10px] text-slate-400 mt-1">Site Supervisor / Contractor Signature</span>
              </div>
              <div className="text-right">
                <span className="block font-bold text-slate-800 text-xs">Approved & Disbursed By:</span>
                <span className="block text-xs border-b border-black w-40 mt-6 md:w-52"></span>
                <span className="block text-[10px] text-slate-400 mt-1">Authorized Accountant Signature</span>
              </div>
            </div>

          </div>

          {/* Quick Notice Tip */}
          <div className="bg-amber-50 border border-amber-100 rounded-xl p-4 flex gap-3 text-xs text-amber-800 print:hidden">
            <AlertCircle className="w-5 h-5 shrink-0 text-amber-500" />
            <div className="space-y-0.5 text-left">
              <span className="font-semibold block">Print Guidelines</span>
              <p className="leading-relaxed">
                Clicking **PDF / Print** will launch your device's native browser print dialog. You can select **Save as PDF** or send to physical paper. All configuration sliders, buttons, and site selection elements are hidden on paper automatically!
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
