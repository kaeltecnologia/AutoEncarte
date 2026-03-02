import React, { useEffect, useRef, useState } from 'react';
import { RefreshCw, Send, MessageSquarePlus, Search, Wifi, WifiOff, Loader2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { whatsappService, WaInstance } from '../services/whatsappService';
import WaConnect from '../components/WaConnect';

// ─── Paleta ───────────────────────────────────────────────────────
const C = {
  bg: '#0D1117',
  sidebar: '#0A0B14',
  border: 'rgba(255,255,255,0.07)',
  text: '#E2E8F0',
  muted: '#64748B',
  accent: '#3B82F6',
  accentBg: 'rgba(59,130,246,0.12)',
  green: '#22C55E',
  red: '#EF4444',
  input: 'rgba(255,255,255,0.05)',
  msgMe: 'rgba(59,130,246,0.2)',
  msgOther: 'rgba(255,255,255,0.06)',
};

// ─── Helpers ──────────────────────────────────────────────────────
const extractText = (msg: any): string => {
  const m = msg?.message;
  if (!m) return '';
  return m.conversation || m.extendedTextMessage?.text || m.imageMessage?.caption || '[mídia]';
};

const formatTime = (ts: number) => {
  const d = new Date(ts * 1000);
  const now = new Date();
  const diffDays = Math.floor((now.getTime() - d.getTime()) / 86400000);
  if (diffDays === 0) return d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  if (diffDays === 1) return 'Ontem';
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
};

const phoneFromJid = (jid: string) => jid?.replace('@s.whatsapp.net', '').replace('@g.us', '') || '';

// ─── Página principal ──────────────────────────────────────────────
const Conversations: React.FC = () => {
  const [userId, setUserId] = useState<string | null>(null);
  const [apiConfig, setApiConfig] = useState<{ apiUrl: string; apiKey: string } | null>(null);
  const [instance, setInstance] = useState<WaInstance | null>(null);
  const [loadingApi, setLoadingApi] = useState(true);
  const [showConnect, setShowConnect] = useState(false);

  const [chats, setChats] = useState<any[]>([]);
  const [loadingChats, setLoadingChats] = useState(false);
  const [selectedChat, setSelectedChat] = useState<any | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const [newMsg, setNewMsg] = useState('');
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const [showNewChat, setShowNewChat] = useState(false);
  const [newChatPhone, setNewChatPhone] = useState('');
  const [newChatText, setNewChatText] = useState('');
  const [sendingNew, setSendingNew] = useState(false);

  useEffect(() => {
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) return;
      setUserId(user.id);

      const config = await whatsappService.getSystemConfig();
      if (!config) { setLoadingApi(false); return; }
      setApiConfig(config);

      const inst = await whatsappService.getOrCreateInstance(user.id, config.apiUrl, config.apiKey).catch(() => null);
      if (inst) {
        const state = await whatsappService.checkConnection(config.apiUrl, config.apiKey, inst.instance_name);
        const isOpen = state === 'open';
        if (isOpen !== inst.is_connected) {
          await whatsappService.updateInstance(user.id, { is_connected: isOpen }).catch(() => {});
          inst.is_connected = isOpen;
        }
        setInstance(inst);
        if (isOpen) {
          loadChats(config.apiUrl, config.apiKey, inst.instance_name);
        }
      }
      setLoadingApi(false);
    });
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleConnected = async () => {
    if (!userId || !apiConfig || !instance) return;
    await whatsappService.updateInstance(userId, { is_connected: true }).catch(() => {});
    const updated = { ...instance, is_connected: true };
    setInstance(updated);
    setShowConnect(false);
    loadChats(apiConfig.apiUrl, apiConfig.apiKey, instance.instance_name);
  };

  const loadChats = async (apiUrl: string, apiKey: string, instanceName: string) => {
    setLoadingChats(true);
    try {
      const data = await whatsappService.getChats(apiUrl, apiKey, instanceName);
      setChats(data.sort((a: any, b: any) => (b.lastMessage?.messageTimestamp || 0) - (a.lastMessage?.messageTimestamp || 0)));
    } catch (err: any) {
      console.error('Error loading chats:', err);
    } finally {
      setLoadingChats(false);
    }
  };

  const openChat = async (chat: any) => {
    if (!apiConfig || !instance) return;
    setSelectedChat(chat);
    setLoadingMessages(true);
    setMessages([]);
    try {
      const data = await whatsappService.getMessages(apiConfig.apiUrl, apiConfig.apiKey, instance.instance_name, chat.id);
      setMessages(data.reverse());
    } catch (err: any) {
      console.error('Error loading messages:', err);
    } finally {
      setLoadingMessages(false);
    }
  };

  const sendMessage = async () => {
    if (!newMsg.trim() || !selectedChat || sending || !apiConfig || !instance) return;
    const text = newMsg.trim();
    setNewMsg('');
    setSending(true);
    try {
      const phone = phoneFromJid(selectedChat.id);
      await whatsappService.sendText(apiConfig.apiUrl, apiConfig.apiKey, instance.instance_name, phone, text);
      setMessages(prev => [...prev, {
        key: { fromMe: true, id: Date.now().toString() },
        message: { conversation: text },
        messageTimestamp: Math.floor(Date.now() / 1000),
      }]);
    } catch (err: any) {
      alert(`Erro ao enviar: ${err.message}`);
      setNewMsg(text);
    } finally {
      setSending(false);
    }
  };

  const sendNewChat = async () => {
    if (!newChatPhone.trim() || !newChatText.trim() || !apiConfig || !instance) return;
    setSendingNew(true);
    try {
      const phone = newChatPhone.replace(/\D/g, '');
      await whatsappService.sendText(apiConfig.apiUrl, apiConfig.apiKey, instance.instance_name, phone, newChatText);
      setShowNewChat(false);
      setNewChatPhone('');
      setNewChatText('');
      loadChats(apiConfig.apiUrl, apiConfig.apiKey, instance.instance_name);
    } catch (err: any) {
      alert(`Erro: ${err.message}`);
    } finally {
      setSendingNew(false);
    }
  };

  const filteredChats = chats.filter(c =>
    (c.name || phoneFromJid(c.id)).toLowerCase().includes(searchQuery.toLowerCase())
  );

  const isReady = !loadingApi && apiConfig && instance?.is_connected;
  const connStatus = loadingApi ? 'loading' : !apiConfig ? 'no_config' : !instance?.is_connected ? 'disconnected' : 'open';

  return (
    <div className="flex h-[calc(100vh-100px)] rounded-2xl overflow-hidden" style={{ background: C.sidebar, border: `1px solid ${C.border}` }}>

      {/* Left: Chat List */}
      <div className="w-72 flex-shrink-0 flex flex-col" style={{ borderRight: `1px solid ${C.border}` }}>

        {/* Header */}
        <div className="px-4 py-4 flex items-center justify-between" style={{ borderBottom: `1px solid ${C.border}` }}>
          <div>
            <h1 className="text-sm font-black uppercase tracking-widest" style={{ color: C.text }}>Conversas</h1>
            <div className="flex items-center gap-1.5 mt-0.5">
              {connStatus === 'loading' && (
                <Loader2 size={10} className="animate-spin" style={{ color: C.muted }} />
              )}
              {connStatus === 'open' && (
                <span className="text-[9px] font-black uppercase" style={{ color: C.green }}>● ONLINE</span>
              )}
              {connStatus === 'disconnected' && (
                <button
                  onClick={() => setShowConnect(true)}
                  className="text-[9px] font-black uppercase"
                  style={{ color: C.accent }}
                >
                  Conectar WhatsApp
                </button>
              )}
              {connStatus === 'no_config' && (
                <span className="text-[9px] font-black uppercase" style={{ color: C.muted }}>API não configurada</span>
              )}
            </div>
          </div>
          <div className="flex gap-1">
            <button
              onClick={() => apiConfig && instance && loadChats(apiConfig.apiUrl, apiConfig.apiKey, instance.instance_name)}
              disabled={loadingChats || !isReady}
              className="p-1.5 rounded-lg transition-all disabled:opacity-40"
              style={{ color: C.muted }}
              title="Atualizar"
            >
              <RefreshCw size={14} className={loadingChats ? 'animate-spin' : ''} />
            </button>
          </div>
        </div>

        {/* Search */}
        <div className="px-3 py-2.5" style={{ borderBottom: `1px solid ${C.border}` }}>
          <div className="relative">
            <Search size={12} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: C.muted }} />
            <input
              type="text"
              placeholder="Buscar conversa..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-2 rounded-xl text-xs outline-none"
              style={{ background: C.input, color: C.text }}
            />
          </div>
        </div>

        {/* Nova Mensagem */}
        <div className="px-3 py-2" style={{ borderBottom: `1px solid ${C.border}` }}>
          <button
            onClick={() => setShowNewChat(true)}
            disabled={!isReady}
            className="w-full flex items-center justify-center gap-2 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest disabled:opacity-40"
            style={{ background: C.accentBg, color: C.accent, border: `1px solid rgba(59,130,246,0.2)` }}
          >
            <MessageSquarePlus size={13} /> Nova Mensagem
          </button>
        </div>

        {/* Chat List */}
        <div className="flex-1 overflow-y-auto">
          {connStatus === 'no_config' && (
            <div className="flex flex-col items-center justify-center h-full gap-3 px-4 text-center">
              <WifiOff size={28} style={{ color: C.muted, opacity: 0.4 }} />
              <p className="text-xs font-black uppercase tracking-widest" style={{ color: C.muted }}>API não configurada</p>
              <p className="text-[10px]" style={{ color: '#2D3A4E' }}>Aguarde a configuração do administrador</p>
            </div>
          )}
          {connStatus === 'disconnected' && (
            <div className="flex flex-col items-center justify-center h-full gap-3 px-4 text-center">
              <WifiOff size={28} style={{ color: C.muted, opacity: 0.4 }} />
              <p className="text-xs font-black uppercase tracking-widest" style={{ color: C.muted }}>WhatsApp desconectado</p>
              <button
                onClick={() => setShowConnect(true)}
                className="text-[10px] font-black uppercase px-4 py-2 rounded-xl"
                style={{ background: C.accentBg, color: C.accent, border: `1px solid rgba(59,130,246,0.2)` }}
              >
                Conectar agora
              </button>
            </div>
          )}
          {isReady && loadingChats && (
            <div className="flex items-center justify-center py-12 gap-2" style={{ color: C.muted }}>
              <Loader2 size={16} className="animate-spin" />
              <span className="text-[10px] font-black uppercase">Carregando...</span>
            </div>
          )}
          {isReady && !loadingChats && filteredChats.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full gap-2 px-4 text-center">
              <p className="text-xs font-black uppercase tracking-widest" style={{ color: C.muted }}>Nenhuma conversa</p>
              <p className="text-[10px]" style={{ color: '#2D3A4E' }}>Clique em Atualizar para carregar</p>
            </div>
          )}
          {filteredChats.map(chat => {
            const name = chat.name || chat.pushName || phoneFromJid(chat.id);
            const lastText = extractText(chat.lastMessage);
            const ts = chat.lastMessage?.messageTimestamp;
            const isSelected = selectedChat?.id === chat.id;
            return (
              <button
                key={chat.id}
                onClick={() => openChat(chat)}
                className="w-full flex items-center gap-3 px-4 py-3 text-left transition-all"
                style={{ background: isSelected ? C.accentBg : 'transparent', borderBottom: `1px solid ${C.border}` }}
              >
                <div
                  className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 text-sm font-black"
                  style={{ background: isSelected ? C.accent : C.input, color: isSelected ? '#fff' : C.muted }}
                >
                  {name[0]?.toUpperCase() || '?'}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-baseline">
                    <p className="text-xs font-black truncate" style={{ color: C.text }}>{name}</p>
                    {ts && <span className="text-[9px] ml-2 flex-shrink-0" style={{ color: C.muted }}>{formatTime(ts)}</span>}
                  </div>
                  <p className="text-[10px] truncate mt-0.5" style={{ color: C.muted }}>{lastText}</p>
                </div>
                {(chat.unreadCount > 0) && (
                  <div className="w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-black flex-shrink-0" style={{ background: C.accent, color: '#fff' }}>
                    {chat.unreadCount > 9 ? '9+' : chat.unreadCount}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Right: Chat View */}
      <div className="flex-1 flex flex-col" style={{ background: C.bg }}>
        {!selectedChat ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-4">
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center" style={{ background: C.input }}>
              <MessageSquarePlus size={28} style={{ color: C.muted, opacity: 0.4 }} />
            </div>
            <div className="text-center">
              <p className="text-xs font-black uppercase tracking-widest" style={{ color: C.muted }}>Selecione uma conversa</p>
              <p className="text-[10px] mt-1" style={{ color: '#2D3A4E' }}>ou clique em + Nova Mensagem</p>
            </div>
          </div>
        ) : (
          <>
            {/* Chat header */}
            <div className="px-5 py-3.5 flex items-center gap-3" style={{ borderBottom: `1px solid ${C.border}` }}>
              <div className="w-9 h-9 rounded-full flex items-center justify-center font-black text-sm" style={{ background: C.accent, color: '#fff' }}>
                {(selectedChat.name || phoneFromJid(selectedChat.id))[0]?.toUpperCase() || '?'}
              </div>
              <div>
                <p className="text-sm font-black" style={{ color: C.text }}>
                  {selectedChat.name || selectedChat.pushName || phoneFromJid(selectedChat.id)}
                </p>
                <p className="text-[9px] font-bold" style={{ color: C.muted }}>{phoneFromJid(selectedChat.id)}</p>
              </div>
              <div className="ml-auto">
                <button onClick={() => openChat(selectedChat)} className="p-1.5 rounded-lg" style={{ color: C.muted }} title="Atualizar mensagens">
                  <RefreshCw size={13} />
                </button>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-2">
              {loadingMessages ? (
                <div className="flex items-center justify-center py-12 gap-2" style={{ color: C.muted }}>
                  <Loader2 size={16} className="animate-spin" />
                  <span className="text-[10px] font-black uppercase">Carregando...</span>
                </div>
              ) : messages.length === 0 ? (
                <div className="flex items-center justify-center h-full">
                  <p className="text-[10px] font-black uppercase tracking-widest" style={{ color: C.muted }}>Nenhuma mensagem</p>
                </div>
              ) : (
                messages.map((msg, i) => {
                  const fromMe = msg.key?.fromMe;
                  const text = extractText(msg);
                  const ts = msg.messageTimestamp;
                  return (
                    <div key={msg.key?.id || i} className={`flex ${fromMe ? 'justify-end' : 'justify-start'}`}>
                      <div
                        className="max-w-[70%] px-4 py-2.5 rounded-2xl"
                        style={{
                          background: fromMe ? C.msgMe : C.msgOther,
                          borderBottomRightRadius: fromMe ? 4 : undefined,
                          borderBottomLeftRadius: !fromMe ? 4 : undefined,
                        }}
                      >
                        <p className="text-xs" style={{ color: C.text }}>{text}</p>
                        {ts && (
                          <p className="text-[9px] mt-1 text-right" style={{ color: C.muted }}>
                            {new Date(ts * 1000).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div className="px-4 py-3 flex items-end gap-3" style={{ borderTop: `1px solid ${C.border}` }}>
              <textarea
                value={newMsg}
                onChange={e => setNewMsg(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
                placeholder="Digite uma mensagem... (Enter para enviar)"
                rows={1}
                className="flex-1 px-4 py-2.5 rounded-2xl text-xs outline-none resize-none"
                style={{ background: C.input, border: `1px solid ${C.border}`, color: C.text, maxHeight: 120 }}
              />
              <button
                onClick={sendMessage}
                disabled={!newMsg.trim() || sending}
                className="p-3 rounded-2xl flex-shrink-0 disabled:opacity-40"
                style={{ background: 'linear-gradient(135deg,#1d4ed8,#3b82f6)', color: '#fff' }}
              >
                {sending ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
              </button>
            </div>
          </>
        )}
      </div>

      {/* Nova Mensagem Modal */}
      {showNewChat && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.85)' }}>
          <div className="w-full max-w-sm rounded-3xl overflow-hidden" style={{ background: '#0D1020', border: `1px solid ${C.border}` }}>
            <div className="p-5 flex justify-between items-center" style={{ borderBottom: `1px solid ${C.border}` }}>
              <h3 className="text-sm font-black uppercase tracking-widest" style={{ color: C.text }}>Nova Mensagem</h3>
              <button onClick={() => setShowNewChat(false)} style={{ color: C.muted }}>×</button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <p className="text-[9px] font-black uppercase tracking-widest mb-1.5" style={{ color: C.muted }}>Número (com código do país)</p>
                <input type="text" value={newChatPhone} onChange={e => setNewChatPhone(e.target.value)}
                  placeholder="5511999999999"
                  className="w-full px-3 py-2.5 rounded-xl text-xs font-bold outline-none"
                  style={{ background: C.input, border: `1px solid ${C.border}`, color: C.text }} />
              </div>
              <div>
                <p className="text-[9px] font-black uppercase tracking-widest mb-1.5" style={{ color: C.muted }}>Mensagem</p>
                <textarea value={newChatText} onChange={e => setNewChatText(e.target.value)} rows={3}
                  placeholder="Digite sua mensagem..."
                  className="w-full px-3 py-2.5 rounded-xl text-xs font-bold outline-none resize-none"
                  style={{ background: C.input, border: `1px solid ${C.border}`, color: C.text }} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <button onClick={() => setShowNewChat(false)}
                  className="py-2.5 rounded-xl text-[10px] font-black uppercase"
                  style={{ background: C.input, border: `1px solid ${C.border}`, color: C.muted }}>
                  Cancelar
                </button>
                <button onClick={sendNewChat} disabled={sendingNew}
                  className="py-2.5 rounded-xl text-[10px] font-black uppercase disabled:opacity-50 flex items-center justify-center gap-2"
                  style={{ background: 'linear-gradient(135deg,#1d4ed8,#3b82f6)', color: '#fff' }}>
                  {sendingNew ? <Loader2 size={11} className="animate-spin" /> : <Send size={11} />}
                  Enviar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* QR Connect Modal */}
      {showConnect && apiConfig && instance && (
        <WaConnect
          apiUrl={apiConfig.apiUrl}
          apiKey={apiConfig.apiKey}
          instanceName={instance.instance_name}
          onConnected={handleConnected}
        />
      )}
    </div>
  );
};

export default Conversations;
