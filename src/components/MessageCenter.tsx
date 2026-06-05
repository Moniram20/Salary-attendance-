/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  MessageSquare, 
  Send, 
  User, 
  ShieldCheck,
  Search,
  Check
} from 'lucide-react';
import { Message, Employee } from '../types';

interface MessageCenterProps {
  currentUserEmail: string;
  isEmployee: boolean;
  messages: Message[];
  employees: Employee[];
  adminId: string;
  onSendMessage: (msgData: Omit<Message, 'id' | 'createdAt'>) => void;
}

export default function MessageCenter({ 
  currentUserEmail, 
  isEmployee, 
  messages, 
  employees, 
  adminId,
  onSendMessage 
}: MessageCenterProps) {
  const [inputText, setInputText] = useState('');
  const [selectedThread, setSelectedThread] = useState<string | null>(isEmployee ? 'admin' : null);
  const [searchQuery, setSearchQuery] = useState('');

  const currentEmployee = isEmployee ? employees[0] : null;

  const handleSend = () => {
    if (!inputText.trim() || !selectedThread) return;

    let recipientEmail: string;
    if (isEmployee) {
      recipientEmail = 'admin';
    } else {
      const emp = employees.find(e => e.id === selectedThread);
      recipientEmail = emp?.email || '';
    }

    onSendMessage({
      senderId: isEmployee ? currentEmployee?.id || '' : 'admin',
      senderName: isEmployee ? currentEmployee?.name || '' : 'Administrator',
      senderEmail: currentUserEmail,
      recipientId: selectedThread,
      recipientEmail: recipientEmail,
      text: inputText.trim(),
      userId: adminId
    });

    setInputText('');
  };

  // Group messages by conversation
  // For admin: thread ID is the employeeId
  // For employee: thread ID is 'admin'
  const filteredMessages = messages.filter(m => {
    if (isEmployee) {
      return (m.senderId === currentEmployee?.id && m.recipientId === 'admin') ||
             (m.senderId === 'admin' && m.recipientId === currentEmployee?.id);
    } else {
      if (!selectedThread) return false;
      return (m.senderId === selectedThread && m.recipientId === 'admin') ||
             (m.senderId === 'admin' && m.recipientId === selectedThread);
    }
  }).sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

  const threads = isEmployee ? [] : Array.from(new Set(messages.map(m => m.senderId === 'admin' ? m.recipientId : m.senderId)))
    .filter(id => id !== 'admin')
    .map(id => {
      const emp = employees.find(e => e.id === id);
      const lastMsg = [...messages].filter(m => m.senderId === id || m.recipientId === id).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];
      return { id, name: emp?.name || 'Unknown Worker', lastMsg, employee: emp };
    })
    .filter(t => t.name.toLowerCase().includes(searchQuery.toLowerCase()));

  return (
    <div className="h-[calc(100vh-140px)] flex flex-col md:flex-row gap-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
      
      {/* Sidebar - Threads (Admin Only) */}
      {!isEmployee && (
        <div className="w-full md:w-80 bg-white rounded-[32px] border border-slate-100 shadow-xl flex flex-col overflow-hidden shrink-0">
          <div className="p-6 border-b border-slate-50">
            <h2 className="text-xl font-black text-slate-900 tracking-tight mb-4 flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-blue-600" />
              Conversations
            </h2>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input 
                type="text"
                placeholder="Search workers..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-2 pl-10 pr-4 text-xs font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
          </div>
          
          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {threads.length === 0 ? (
              <div className="p-8 text-center">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest leading-relaxed">No conversations found</p>
              </div>
            ) : (
              threads.map((thread) => (
                <button
                  key={thread.id}
                  onClick={() => setSelectedThread(thread.id)}
                  className={`w-full flex items-start gap-3 p-4 rounded-2xl transition-all text-left group cursor-pointer ${
                    selectedThread === thread.id ? 'bg-blue-600 text-white shadow-lg shadow-blue-200' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${
                    selectedThread === thread.id ? 'bg-white/20 border-white/30 text-white' : 'bg-slate-50 border-slate-100 text-slate-400'
                  }`}>
                    <User className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className={`text-sm font-black truncate ${selectedThread === thread.id ? 'text-white' : 'text-slate-800'}`}>
                      {thread.name}
                    </p>
                    <p className={`text-[10px] truncate uppercase font-bold tracking-widest mt-0.5 ${selectedThread === thread.id ? 'text-blue-100' : 'text-slate-400'}`}>
                      {thread.lastMsg?.text || 'No messages'}
                    </p>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      )}

      {/* Main Chat Area */}
      <div className="flex-1 bg-white rounded-[32px] border border-slate-100 shadow-xl flex flex-col overflow-hidden relative">
        {!selectedThread && !isEmployee ? (
          <div className="flex-1 flex flex-col items-center justify-center p-12 text-center">
            <div className="p-6 bg-slate-50 rounded-full mb-4">
              <MessageSquare className="w-12 h-12 text-slate-200" />
            </div>
            <h3 className="text-xl font-black text-slate-400 tracking-tight uppercase">Select a thread to start messaging</h3>
          </div>
        ) : (
          <>
            {/* Chat Header */}
            <div className="p-6 border-b border-slate-50 bg-slate-50/30 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-white border border-slate-100 rounded-2xl flex items-center justify-center text-blue-600 shadow-sm">
                  {isEmployee ? <ShieldCheck className="w-6 h-6" /> : <User className="w-6 h-6" />}
                </div>
                <div>
                  <h3 className="font-black text-slate-900 leading-none">
                    {isEmployee ? 'Administrator Support' : threads.find(t => t.id === selectedThread)?.name || 'Worker'}
                  </h3>
                  <p className="text-[10px] text-emerald-500 font-bold uppercase tracking-[0.2em] mt-1 flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></span>
                    Active Now
                  </p>
                </div>
              </div>
            </div>

            {/* Message Bubble Feed */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-slate-50/10">
              {filteredMessages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-slate-300 gap-2">
                  <p className="text-[10px] font-black uppercase tracking-[0.3em]">No history yet</p>
                </div>
              ) : (
                filteredMessages.map((msg) => {
                  const isMe = isEmployee ? msg.senderId !== 'admin' : msg.senderId === 'admin';
                  return (
                    <div 
                      key={msg.id} 
                      className={`flex ${isMe ? 'justify-end' : 'justify-start'} animate-in fade-in slide-in-from-bottom-2 duration-300`}
                    >
                      <div className={`max-w-[80%] px-5 py-3 rounded-2xl text-sm font-medium shadow-sm ${
                        isMe ? 'bg-blue-600 text-white rounded-br-none' : 'bg-white text-slate-700 border border-slate-100 rounded-bl-none'
                      }`}>
                        <p>{msg.text}</p>
                        <div className={`text-[9px] mt-1 flex items-center justify-end gap-1 ${isMe ? 'text-blue-100' : 'text-slate-400'}`}>
                          <span>{new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                          {isMe && <Check className="w-3 h-3" />}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Input Bar */}
            <div className="p-6 bg-white border-t border-slate-50">
              <div className="flex gap-3">
                <input 
                  type="text"
                  placeholder="Type your message..."
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                  className="flex-1 bg-slate-50 border border-slate-100 rounded-2xl px-6 py-3 text-sm font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
                <button 
                  onClick={handleSend}
                  disabled={!inputText.trim()}
                  className="bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white p-3.5 rounded-2xl shadow-lg shadow-blue-200 transition-all active:scale-90 cursor-pointer"
                >
                  <Send className="w-5 h-5" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
