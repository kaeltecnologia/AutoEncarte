import React, { useEffect, useState } from 'react';
import { adminService } from '../services/adminService';
import { Aviso } from '../types';
import { supabase } from '../lib/supabase';

const NoticeBanner: React.FC = () => {
  const [notices, setNotices] = useState<Aviso[]>([]);
  const [currentNotice, setCurrentNotice] = useState<Aviso | null>(null);
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) {
        setUserId(user.id);
        loadNotices(user.id);
      }
    });
  }, []);

  const loadNotices = async (uid: string) => {
    try {
      const active = await adminService.getActiveNotices(uid);
      setNotices(active);
      if (active.length > 0) {
        setCurrentNotice(active[0]);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleClose = async () => {
    if (!currentNotice || !userId) return;
    
    try {
      await adminService.markNoticeAsViewed(currentNotice.id, userId);
      const remaining = notices.filter(n => n.id !== currentNotice.id);
      setNotices(remaining);
      setCurrentNotice(remaining.length > 0 ? remaining[0] : null);
    } catch (err) {
      console.error(err);
    }
  };

  if (!currentNotice) return null;

  return (
    <div className="fixed bottom-6 left-6 right-6 md:left-auto md:right-6 md:w-96 z-[200] animate-bounce-in">
      <div className="bg-indigo-900 text-white p-6 rounded-3xl shadow-2xl border border-indigo-800 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-800 rounded-full -mr-16 -mt-16 opacity-50 blur-2xl"></div>
        
        <div className="relative z-10">
          <div className="flex justify-between items-start mb-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-yellow-400 text-indigo-900 rounded-xl flex items-center justify-center">
                <i className="fa-solid fa-bullhorn text-sm"></i>
              </div>
              <h4 className="font-black uppercase tracking-tight text-sm">Aviso Importante</h4>
            </div>
            <button onClick={handleClose} className="text-indigo-300 hover:text-white transition-all">
              <i className="fa-solid fa-times"></i>
            </button>
          </div>
          
          <h3 className="text-lg font-black mb-2 leading-tight">{currentNotice.titulo}</h3>
          <p className="text-sm text-indigo-100 leading-relaxed mb-6">{currentNotice.mensagem}</p>
          
          <button 
            onClick={handleClose}
            className="w-full py-3 bg-white text-indigo-900 rounded-xl font-bold text-sm shadow-lg hover:bg-indigo-50 transition-all"
          >
            Entendido
          </button>
        </div>
      </div>
    </div>
  );
};

export default NoticeBanner;
