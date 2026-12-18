import React, { useState } from 'react';
import { Lock, ShieldCheck, ArrowRight, AlertCircle } from 'lucide-react';

interface PinGateProps {
  expectedPin: string;
  onUnlock: (remember: boolean, staffName: string) => void;
}

export const PinGate: React.FC<PinGateProps> = ({ expectedPin, onUnlock }) => {
  const [pin, setPin] = useState('');
  const [staffName, setStaffName] = useState(
    () => localStorage.getItem('asset_staff_name') || ''
  );
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pin.trim() === expectedPin.trim()) {
      setError('');
      const cleanName = staffName.trim();
      if (cleanName) localStorage.setItem('asset_staff_name', cleanName);
      onUnlock(remember, cleanName);
    } else {
      setError('รหัส PIN ไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง');
      setPin('');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden">
        <div className="bg-indigo-600 px-6 py-8 text-center text-white">
          <div className="w-14 h-14 bg-white/15 backdrop-blur rounded-2xl flex items-center justify-center mx-auto mb-3 border border-white/25">
            <ShieldCheck className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-xl font-bold tracking-tight">ระบบผู้ดูแลสินทรัพย์</h1>
          <p className="text-indigo-100 text-sm mt-1">
            CP Axtra สาขา 010 : Udon Thani
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              รหัสผ่านกลางทีม (Team PIN)
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                inputMode="numeric"
                autoFocus
                value={pin}
                onChange={(e) => {
                  setPin(e.target.value);
                  if (error) setError('');
                }}
                placeholder="กรอกรหัส PIN"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-center text-lg tracking-[0.25em] font-semibold"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              ชื่อผู้ตรวจ / ผู้แก้ไข <span className="text-slate-400 font-normal">(ไม่บังคับ)</span>
            </label>
            <input
              type="text"
              value={staffName}
              onChange={(e) => setStaffName(e.target.value)}
              placeholder="เช่น สมชาย, พี่นก (ใช้บันทึกเวลาอัปเดต)"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm"
            />
          </div>

          <label className="flex items-center gap-2 text-sm text-slate-600 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
              className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <span>จำการเข้าสู่ระบบบนอุปกรณ์นี้</span>
          </label>

          {error && (
            <div className="flex items-center gap-2 text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5 text-sm">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={!pin.trim()}
            className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white font-medium py-2.5 rounded-xl transition shadow-sm"
          >
            <span>เข้าสู่ระบบ</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <p className="text-xs text-slate-400 text-center pt-1">
            รหัสเริ่มต้นคือ <span className="font-mono font-semibold text-slate-500">1234</span> (เปลี่ยนได้ในตัวแปร <code className="font-mono">VITE_TEAM_PIN</code>)
          </p>
        </form>
      </div>
    </div>
  );
};
