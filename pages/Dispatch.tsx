import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Users, MessageSquare, Clock, Play, Square, Plus, Trash2, Upload, Loader2, Wifi, WifiOff } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { whatsappService, WaContact, WaInstance } from '../services/whatsappService';
import WaConnect from '../components/WaConnect';
import { usePlan } from '../context/PlanContext';
import { usePlanGate } from '../components/UpgradeModal';

// ─── Paleta ───────────────────────────────────────────────────────
const C = {
  bg: '#0D1117',
  card: '#0A0B14',
  border: 'rgba(255,255,255,0.07)',
  text: '#E2E8F0',
  muted: '#64748B',
  accent: '#3B82F6',
  accentBg: 'rgba(59,130,246,0.12)',
  accentText: '#93C5FD',
  green: '#22C55E',
  greenBg: 'rgba(34,197,94,0.12)',
  amber: '#F59E0B',
  amberBg: 'rgba(245,158,11,0.12)',
  red: '#EF4444',
  redBg: 'rgba(239,68,68,0.1)',
  input: 'rgba(255,255,255,0.05)',
};

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
const rand = (min: number, max: number) => min + Math.random() * (max - min);
const formatPhone = (p: string) => {
  const d = p.replace(/\D/g, '');
  if (d.length === 13) return `+${d.slice(0, 2)} (${d.slice(2, 4)}) ${d.slice(4, 9)}-${d.slice(9)}`;
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  return p;
};

// ─── Componentes ──────────────────────────────────────────────────
const Label: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <p className="text-[9px] font-black uppercase tracking-widest mb-2" style={{ color: C.muted }}>{children}</p>
);

const Card: React.FC<{ title: string; subtitle?: string; icon?: React.ReactNode; children: React.ReactNode }> = ({ title, subtitle, icon, children }) => (
  <div className="rounded-2xl p-5 space-y-4" style={{ background: C.card, border: `1px solid ${C.border}` }}>
    <div className="flex items-start gap-3">
      {icon && <div className="mt-0.5" style={{ color: C.muted }}>{icon}</div>}
      <div>
        <h2 className="text-sm font-black uppercase tracking-widest" style={{ color: C.text }}>{title}</h2>
        {subtitle && <p className="text-[10px] mt-0.5" style={{ color: C.muted }}>{subtitle}</p>}
      </div>
    </div>
    {children}
  </div>
);

const NumInput: React.FC<{ value: number; onChange: (v: number) => void; min?: number; max?: number }> = ({ value, onChange, min = 0, max = 9999 }) => (
  <input
    type="number"
    value={value}
    onChange={e => onChange(Math.min(max, Math.max(min, Number(e.target.value))))}
    className="w-16 text-center font-black text-sm rounded-xl px-2 py-2 outline-none"
    style={{ background: C.input, border: `1px solid ${C.border}`, color: C.text }}
  />
);

// ─── Página principal ──────────────────────────────────────────────
const Dispatch: React.FC = () => {
  const { plan, can } = usePlan();
  const { gate, UpgradeGate } = usePlanGate();
  const [userId, setUserId] = useState<string | null>(null);

  // New arch: global config + per-user instance
  const [apiConfig, setApiConfig] = useState<{ apiUrl: string; apiKey: string } | null>(null);
  const [instance, setInstance] = useState<WaInstance | null>(null);
  const [loadingApi, setLoadingApi] = useState(true);
  const [showConnect, setShowConnect] = useState(false);

  // Contacts
  const [contacts, setContacts] = useState<WaContact[]>([]);
  const [loadingContacts, setLoadingContacts] = useState(true);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [search, setSearch] = useState('');
  const [filterInactive, setFilterInactive] = useState(false);
  const [inactiveDays, setInactiveDays] = useState(30);

  // Manual add contact
  const [showAddContact, setShowAddContact] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [addingContact, setAddingContact] = useState(false);

  // Messages
  const [messages, setMessages] = useState<string[]>(['']);
  const MAX_MSG = 5;

  // Timing
  const [delayMin, setDelayMin] = useState(30);
  const [delayMax, setDelayMax] = useState(60);
  const [pauseAfter, setPauseAfter] = useState(20);
  const [pauseMin, setPauseMin] = useState(120);
  const [pauseMax, setPauseMax] = useState(300);

  // Dispatch state
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentLog, setCurrentLog] = useState('');
  const runningRef = useRef(false);
  const campaignRef = useRef<string | null>(null);

  // Encarte from Generator
  const [encarteUrl, setEncarteUrl] = useState<string | null>(null);
  const [campaignName, setCampaignName] = useState('');

  useEffect(() => {
    const stored = sessionStorage.getItem('dispatch_encarte_url');
    const storedName = sessionStorage.getItem('dispatch_campaign_name');
    if (stored) {
      setEncarteUrl(stored);
      setCampaignName(storedName || 'Campanha via Encarte');
      sessionStorage.removeItem('dispatch_encarte_url');
      sessionStorage.removeItem('dispatch_campaign_name');
    }
  }, []);

  useEffect(() => {
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) return;
      setUserId(user.id);

      const [config, c] = await Promise.all([
        whatsappService.getSystemConfig(),
        whatsappService.listContacts(user.id).catch(() => [] as WaContact[]),
      ]);

      setContacts(c);
      setLoadingContacts(false);

      if (!config) {
        setLoadingApi(false);
        return;
      }
      setApiConfig(config);

      const inst = await whatsappService.getOrCreateInstance(user.id, config.apiUrl, config.apiKey).catch(() => null);
      if (inst) {
        // Refresh connection state from Evolution API
        const state = await whatsappService.checkConnection(config.apiUrl, config.apiKey, inst.instance_name);
        const isOpen = state === 'open';
        if (isOpen !== inst.is_connected) {
          await whatsappService.updateInstance(user.id, { is_connected: isOpen }).catch(() => {});
          inst.is_connected = isOpen;
        }
        setInstance(inst);
      }
      setLoadingApi(false);
    });
  }, []);

  const handleConnected = async () => {
    if (!userId || !apiConfig || !instance) return;
    await whatsappService.updateInstance(userId, { is_connected: true }).catch(() => {});
    setInstance(prev => prev ? { ...prev, is_connected: true } : prev);
    setShowConnect(false);
  };

  // Contacts helpers
  const filtered = contacts.filter(c => {
    const matchSearch = c.name.toLowerCase().includes(search.toLowerCase()) || c.phone.includes(search);
    if (filterInactive) {
      if (!c.last_interaction) return matchSearch;
      const days = (Date.now() - new Date(c.last_interaction).getTime()) / 86400000;
      return matchSearch && days >= inactiveDays;
    }
    return matchSearch;
  });

  const toggleAll = () => {
    if (selectedIds.size === filtered.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filtered.map(c => c.id)));
    }
  };

  const toggleContact = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const addContact = async () => {
    if (!userId || !newName.trim() || !newPhone.trim()) return;
    setAddingContact(true);
    try {
      const c = await whatsappService.addContact(userId, newName.trim(), newPhone.trim());
      setContacts(prev => [...prev, c].sort((a, b) => a.name.localeCompare(b.name)));
      setNewName(''); setNewPhone('');
      setShowAddContact(false);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setAddingContact(false);
    }
  };

  const deleteContact = async (id: string) => {
    if (!confirm('Remover contato?')) return;
    await whatsappService.deleteContact(id);
    setContacts(prev => prev.filter(c => c.id !== id));
    setSelectedIds(prev => { const n = new Set(prev); n.delete(id); return n; });
  };

  const importCSV = async (file: File) => {
    if (!userId) return;
    const text = await file.text();
    const rows = text.split('\n').slice(1).map(line => {
      const parts = line.split(/[,;]/);
      return { name: parts[0]?.trim() || '', phone: parts[1]?.trim() || '' };
    }).filter(r => r.name && r.phone);
    try {
      const count = await whatsappService.importContacts(userId, rows);
      const updated = await whatsappService.listContacts(userId);
      setContacts(updated);
      alert(`${count} contatos importados!`);
    } catch (err: any) {
      alert(err.message);
    }
  };

  // ── Dispatch logic ────────────────────────────────────────────
  const startDispatch = useCallback(async () => {
    const activeMessages = messages.filter(m => m.trim());
    const selectedContacts = contacts.filter(c => selectedIds.has(c.id));

    if (activeMessages.length === 0) { alert('Adicione pelo menos uma mensagem.'); return; }
    if (selectedContacts.length === 0) { alert('Selecione pelo menos um contato.'); return; }
    if (!apiConfig) { alert('Evolution API não configurada pelo administrador.'); return; }
    if (!instance?.is_connected) { setShowConnect(true); return; }

    const { apiUrl, apiKey } = apiConfig;
    const instanceName = instance.instance_name;

    setProgress(0);
    setRunning(true);
    runningRef.current = true;

    try {
      const campaign = await whatsappService.createCampaign({
        user_id: userId!,
        name: campaignName || `Disparo ${new Date().toLocaleDateString('pt-BR')}`,
        encarte_url: encarteUrl || undefined,
        messages: activeMessages,
        contact_ids: selectedContacts.map(c => c.id),
        status: 'running',
        delay_min: delayMin,
        delay_max: delayMax,
        pause_after: pauseAfter,
        pause_min: pauseMin,
        pause_max: pauseMax,
        sent_count: 0,
        total_count: selectedContacts.length,
      });
      campaignRef.current = campaign.id;
    } catch { /* table may not exist yet */ }

    let msgIndex = 0;
    let sentInBatch = 0;
    let sentTotal = 0;

    for (let i = 0; i < selectedContacts.length; i++) {
      if (!runningRef.current) break;

      const contact = selectedContacts[i];
      const message = activeMessages[msgIndex % activeMessages.length];
      setCurrentLog(`Enviando para ${contact.name}...`);

      try {
        if (encarteUrl) {
          await whatsappService.sendImage(apiUrl, apiKey, instanceName, contact.phone, encarteUrl, message);
        } else {
          await whatsappService.sendText(apiUrl, apiKey, instanceName, contact.phone, message);
        }
        sentTotal++;
        msgIndex++;
      } catch (err: any) {
        setCurrentLog(`Erro: ${err.message}`);
      }

      setProgress(i + 1);
      sentInBatch++;

      if (!runningRef.current) break;

      if (sentInBatch >= pauseAfter && i < selectedContacts.length - 1) {
        sentInBatch = 0;
        const pauseMs = rand(pauseMin, pauseMax) * 1000;
        setCurrentLog(`Pausa de proteção: ${Math.round(pauseMs / 1000)}s...`);
        await sleep(pauseMs);
      } else if (i < selectedContacts.length - 1) {
        await sleep(rand(delayMin, delayMax) * 1000);
      }
    }

    runningRef.current = false;
    setRunning(false);
    setCurrentLog(`Concluído! ${sentTotal} mensagens enviadas.`);

    if (campaignRef.current) {
      await whatsappService.updateCampaignStatus(campaignRef.current, 'completed', sentTotal).catch(() => {});
    }
  }, [contacts, selectedIds, messages, apiConfig, instance, encarteUrl, campaignName, userId, delayMin, delayMax, pauseAfter, pauseMin, pauseMax]);

  const stopDispatch = () => {
    runningRef.current = false;
    setRunning(false);
    setCurrentLog('Disparo interrompido.');
    if (campaignRef.current) {
      whatsappService.updateCampaignStatus(campaignRef.current, 'paused').catch(() => {});
    }
  };

  const selectedCount = selectedIds.size;
  const activeMessages = messages.filter(m => m.trim());
  const estimatedTime = selectedCount > 0
    ? Math.round(((delayMin + delayMax) / 2 * selectedCount + Math.floor(selectedCount / pauseAfter) * (pauseMin + pauseMax) / 2) / 60)
    : 0;

  const connOk = !loadingApi && apiConfig && instance?.is_connected;
  const connStatus = loadingApi ? 'loading' : !apiConfig ? 'no_config' : !instance?.is_connected ? 'disconnected' : 'connected';

  return (
    <div className="space-y-6 pb-16 max-w-3xl mx-auto" style={{ color: C.text }}>

      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-black uppercase tracking-tight" style={{ color: C.text }}>Disparador</h1>
          <p className="text-[10px] font-bold uppercase tracking-widest mt-1" style={{ color: C.muted }}>
            Mensagens em massa com rotação e delay inteligente
          </p>
        </div>
        {/* Connection badge */}
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl" style={{
          background: connStatus === 'connected' ? C.greenBg : C.redBg
        }}>
          {connStatus === 'loading' && <Loader2 size={12} className="animate-spin" style={{ color: C.muted }} />}
          {connStatus === 'connected' && (
            <>
              <div className="w-2 h-2 rounded-full animate-pulse" style={{ background: C.green }} />
              <span className="text-[10px] font-black uppercase" style={{ color: C.green }}>WhatsApp Online</span>
              <Wifi size={12} style={{ color: C.green }} />
            </>
          )}
          {(connStatus === 'disconnected' || connStatus === 'no_config') && (
            <>
              <WifiOff size={12} style={{ color: C.muted }} />
              <span className="text-[10px] font-black uppercase" style={{ color: C.muted }}>
                {connStatus === 'no_config' ? 'API não configurada' : 'WhatsApp desconectado'}
              </span>
              {connStatus === 'disconnected' && (
                <button
                  onClick={() => setShowConnect(true)}
                  className="text-[10px] font-black uppercase"
                  style={{ color: C.accent }}
                >
                  Conectar
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Banner de plano — mostra aviso para Start */}
      {plan && !can('bulk_dispatch') && (
        <div className="px-5 py-3.5 rounded-2xl flex items-center gap-3" style={{ background: 'rgba(59,130,246,0.08)', border: '1px solid rgba(59,130,246,0.2)' }}>
          <i className="fa-solid fa-lock text-sm" style={{ color: '#3B82F6' }} />
          <div className="flex-1">
            <p className="text-[10px] font-black uppercase tracking-widest" style={{ color: '#60A5FA' }}>
              Plano {plan.name} — Disparo Manual
            </p>
            <p className="text-[10px] mt-0.5" style={{ color: '#334155' }}>
              Disparo em massa automático disponível a partir do plano Pro.
            </p>
          </div>
          <span className="text-[9px] font-black px-2 py-1 rounded-lg" style={{ background: 'rgba(59,130,246,0.15)', color: '#93C5FD' }}>
            Pro+
          </span>
        </div>
      )}

      {/* No API config warning */}
      {!loadingApi && !apiConfig && (
        <div className="px-5 py-4 rounded-2xl" style={{ background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.25)' }}>
          <p className="text-xs font-black uppercase tracking-widest" style={{ color: C.amber }}>Aguardando configuração</p>
          <p className="text-[10px] mt-1" style={{ color: C.muted }}>
            O administrador ainda não configurou a Evolution API. Aguarde ou entre em contato.
          </p>
        </div>
      )}

      {/* Encarte vinculado */}
      {encarteUrl && (
        <div className="flex items-center gap-3 px-4 py-3 rounded-2xl" style={{ background: C.accentBg, border: `1px solid rgba(59,130,246,0.25)` }}>
          <img src={encarteUrl} alt="Encarte" className="w-12 h-16 object-cover rounded-lg" />
          <div className="flex-1 min-w-0">
            <p className="text-xs font-black uppercase tracking-widest" style={{ color: C.accentText }}>Encarte vinculado</p>
            <input
              type="text"
              value={campaignName}
              onChange={e => setCampaignName(e.target.value)}
              placeholder="Nome da campanha"
              className="mt-1 text-xs font-bold bg-transparent outline-none w-full"
              style={{ color: C.text }}
            />
          </div>
        </div>
      )}

      {/* 1. Clientes */}
      <Card title="1. Selecionar Clientes" icon={<Users size={16} />}>
        <div className="flex gap-2">
          <button
            onClick={() => setFilterInactive(false)}
            className="flex-1 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest"
            style={{
              background: !filterInactive ? C.text : C.input,
              color: !filterInactive ? C.bg : C.muted,
              border: `1px solid ${C.border}`
            }}
          >
            Todos
          </button>
          <button
            onClick={() => setFilterInactive(true)}
            className="flex-1 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest"
            style={{
              background: filterInactive ? C.accentBg : C.input,
              color: filterInactive ? C.accentText : C.muted,
              border: `1px solid ${filterInactive ? C.accent : C.border}`
            }}
          >
            Inativos +{inactiveDays}d
          </button>
          {filterInactive && (
            <input
              type="number"
              value={inactiveDays}
              onChange={e => setInactiveDays(Number(e.target.value))}
              className="w-16 text-center rounded-xl text-[10px] font-black outline-none"
              style={{ background: C.input, border: `1px solid ${C.border}`, color: C.text }}
            />
          )}
        </div>

        <input
          type="text"
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Buscar cliente..."
          className="w-full px-3 py-2.5 rounded-xl text-sm outline-none"
          style={{ background: C.input, border: `1px solid ${C.border}`, color: C.text }}
        />

        <div className="flex items-center justify-between">
          <button onClick={toggleAll} className="text-[10px] font-black uppercase tracking-widest" style={{ color: C.accent }}>
            {selectedIds.size === filtered.length ? 'Desmarcar Todos' : 'Selecionar Todos'}
          </button>
          <span className="text-[10px] font-black uppercase" style={{ color: C.muted }}>
            {selectedCount} de {contacts.length} selecionados
          </span>
        </div>

        {loadingContacts ? (
          <div className="flex items-center justify-center py-8 gap-2" style={{ color: C.muted }}>
            <Loader2 size={16} className="animate-spin" />
            <span className="text-xs font-bold uppercase">Carregando...</span>
          </div>
        ) : (
          <div className="space-y-1 max-h-72 overflow-y-auto">
            {filtered.length === 0 && (
              <div className="text-center py-8">
                <p className="text-xs font-black uppercase tracking-widest" style={{ color: C.muted }}>Nenhum contato</p>
                <p className="text-[10px] mt-1" style={{ color: '#2D3A4E' }}>Adicione contatos abaixo</p>
              </div>
            )}
            {filtered.map(c => (
              <div
                key={c.id}
                onClick={() => toggleContact(c.id)}
                className="flex items-center gap-3 px-3 py-2.5 rounded-xl cursor-pointer group"
                style={{
                  background: selectedIds.has(c.id) ? C.accentBg : 'transparent',
                  border: `1px solid ${selectedIds.has(c.id) ? C.accent : 'transparent'}`
                }}
              >
                <div
                  className="w-4 h-4 rounded flex-shrink-0 flex items-center justify-center"
                  style={{
                    background: selectedIds.has(c.id) ? C.accent : C.input,
                    border: `1px solid ${selectedIds.has(c.id) ? C.accent : C.border}`
                  }}
                >
                  {selectedIds.has(c.id) && <span className="text-white text-[8px] font-black">✓</span>}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-black truncate" style={{ color: C.text }}>{c.name}</p>
                  <p className="text-[10px]" style={{ color: C.muted }}>{formatPhone(c.phone)}</p>
                </div>
                <button
                  onClick={e => { e.stopPropagation(); deleteContact(c.id); }}
                  className="opacity-0 group-hover:opacity-100 p-1 rounded"
                  style={{ color: C.red }}
                >
                  <Trash2 size={11} />
                </button>
              </div>
            ))}
          </div>
        )}

        {showAddContact ? (
          <div className="flex gap-2 pt-2" style={{ borderTop: `1px solid ${C.border}` }}>
            <input type="text" placeholder="Nome" value={newName} onChange={e => setNewName(e.target.value)}
              className="flex-1 px-2 py-2 rounded-xl text-xs outline-none"
              style={{ background: C.input, border: `1px solid ${C.border}`, color: C.text }} />
            <input type="text" placeholder="Telefone (55...)" value={newPhone}
              onChange={e => setNewPhone(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && addContact()}
              className="flex-1 px-2 py-2 rounded-xl text-xs outline-none"
              style={{ background: C.input, border: `1px solid ${C.border}`, color: C.text }} />
            <button onClick={addContact} disabled={addingContact}
              className="px-3 py-2 rounded-xl text-[10px] font-black uppercase"
              style={{ background: 'linear-gradient(135deg,#1d4ed8,#3b82f6)', color: '#fff' }}>
              {addingContact ? <Loader2 size={11} className="animate-spin" /> : 'OK'}
            </button>
            <button onClick={() => setShowAddContact(false)}
              className="px-2 py-2 rounded-xl text-[10px] font-black uppercase"
              style={{ background: C.input, color: C.muted }}>✕</button>
          </div>
        ) : (
          <div className="flex gap-2 pt-2" style={{ borderTop: `1px solid ${C.border}` }}>
            <button onClick={() => setShowAddContact(true)}
              className="flex items-center gap-2 px-3 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest"
              style={{ background: C.input, border: `1px solid ${C.border}`, color: C.muted }}>
              <Plus size={11} /> Adicionar
            </button>
            <label className="flex items-center gap-2 px-3 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest cursor-pointer"
              style={{ background: C.input, border: `1px solid ${C.border}`, color: C.muted }}>
              <Upload size={11} /> Importar CSV
              <input type="file" accept=".csv,.txt" className="hidden"
                onChange={e => { const f = e.target.files?.[0]; if (f) importCSV(f); e.target.value = ''; }} />
            </label>
          </div>
        )}
      </Card>

      {/* 2. Mensagens */}
      <Card title="2. Mensagens (até 5)" icon={<MessageSquare size={16} />} subtitle="O sistema alterna as mensagens em sequência a cada envio.">
        <div className="space-y-2">
          {messages.map((msg, i) => (
            <div key={i} className="flex gap-2 items-start">
              <div className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 mt-2 text-[9px] font-black"
                style={{ background: C.accentBg, color: C.accentText }}>
                {i + 1}
              </div>
              <textarea
                value={msg}
                onChange={e => { const next = [...messages]; next[i] = e.target.value; setMessages(next); }}
                rows={2}
                placeholder={`Mensagem ${i + 1}...`}
                className="flex-1 px-3 py-2 rounded-xl text-xs outline-none resize-none"
                style={{ background: C.input, border: `1px solid ${C.border}`, color: C.text }}
              />
              {messages.length > 1 && (
                <button onClick={() => setMessages(prev => prev.filter((_, j) => j !== i))}
                  className="mt-2 p-1 rounded" style={{ color: C.muted }}>
                  <Trash2 size={12} />
                </button>
              )}
            </div>
          ))}
        </div>
        {messages.length < MAX_MSG && (
          <button
            onClick={() => setMessages(prev => [...prev, ''])}
            className="w-full py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest mt-2"
            style={{ border: `1px dashed ${C.border}`, color: C.muted }}
          >
            + Adicionar Mensagem
          </button>
        )}
      </Card>

      {/* 3. Timing */}
      <Card title="3. Timing de Envio" icon={<Clock size={16} />}>
        <div className="space-y-4">
          <div>
            <Label>Delay entre mensagens</Label>
            <div className="flex items-center gap-3">
              <NumInput value={delayMin} onChange={setDelayMin} min={5} max={delayMax} />
              <span className="text-xs font-black" style={{ color: C.muted }}>s —</span>
              <NumInput value={delayMax} onChange={setDelayMax} min={delayMin} max={600} />
              <span className="text-xs font-black" style={{ color: C.muted }}>s</span>
            </div>
            <p className="text-[9px] mt-1.5" style={{ color: C.muted }}>Variação aleatória — evita detecção de padrão</p>
          </div>
          <div>
            <Label>Intervalo de proteção</Label>
            <div className="space-y-2">
              <div className="flex items-center gap-3">
                <span className="text-[10px] font-black uppercase w-24" style={{ color: C.muted }}>Pausar após</span>
                <NumInput value={pauseAfter} onChange={setPauseAfter} min={5} max={500} />
                <span className="text-[10px] font-black uppercase" style={{ color: C.muted }}>Mensagens</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-[10px] font-black uppercase w-24" style={{ color: C.muted }}>Pausar por</span>
                <NumInput value={pauseMin} onChange={setPauseMin} min={30} />
                <span className="text-[10px] font-black" style={{ color: C.muted }}>—</span>
                <NumInput value={pauseMax} onChange={setPauseMax} min={pauseMin} />
                <span className="text-[10px] font-black uppercase" style={{ color: C.muted }}>s</span>
              </div>
            </div>
            <p className="text-[9px] mt-1.5" style={{ color: C.muted }}>Simula comportamento humano — reduz risco de bloqueio</p>
          </div>
        </div>

        {selectedCount > 0 && (
          <div className="mt-4 p-4 rounded-xl space-y-1.5" style={{ background: C.amberBg, border: `1px solid rgba(245,158,11,0.25)` }}>
            <p className="text-[10px] font-black uppercase tracking-widest mb-2" style={{ color: C.amber }}>Resumo do Disparo</p>
            <p className="text-[10px]" style={{ color: C.amber }}>
              📋 {selectedCount} destinatários — {activeMessages.length} mensagem{activeMessages.length > 1 ? 's em rotação' : ''}
            </p>
            <p className="text-[10px]" style={{ color: C.amber }}>
              ⏱ Delay {delayMin}-{delayMax}s — Pausa {Math.round(pauseMin / 60)}-{Math.round(pauseMax / 60)}min a cada {pauseAfter} msgs
            </p>
            <p className="text-[9px] mt-1" style={{ color: 'rgba(245,158,11,0.7)' }}>
              Tempo estimado mínimo: ~{estimatedTime}m
            </p>
          </div>
        )}

        {(running || progress > 0) && (
          <div className="mt-3 space-y-2">
            <div className="flex justify-between text-[10px] font-black uppercase" style={{ color: C.muted }}>
              <span>{currentLog}</span>
              <span>{progress}/{selectedCount}</span>
            </div>
            <div className="h-2 rounded-full overflow-hidden" style={{ background: C.input }}>
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: `${selectedCount ? (progress / selectedCount) * 100 : 0}%`,
                  background: 'linear-gradient(90deg,#1d4ed8,#3b82f6)'
                }}
              />
            </div>
          </div>
        )}

        <div className="flex gap-3 pt-2">
          {running ? (
            <button
              onClick={stopDispatch}
              className="flex-1 flex items-center justify-center gap-2 py-3.5 rounded-xl font-black uppercase text-[11px] tracking-widest"
              style={{ background: C.redBg, border: `1px solid rgba(239,68,68,0.3)`, color: C.red }}
            >
              <Square size={14} /> Parar Disparo
            </button>
          ) : (
            <button
              onClick={() => {
                if (!can('bulk_dispatch')) {
                  gate(
                    'Disparo em Massa',
                    'Pro',
                    'O plano Start inclui apenas disparo manual. Faça upgrade para Pro ou Max para usar o disparo em massa automático com delay e rotação de mensagens.'
                  );
                  return;
                }
                startDispatch();
              }}
              disabled={selectedCount === 0 || activeMessages.length === 0 || loadingApi}
              className="flex-1 flex items-center justify-center gap-2 py-3.5 rounded-xl font-black uppercase text-[11px] tracking-widest disabled:opacity-40"
              style={{ background: 'linear-gradient(135deg,#15803d,#22c55e)', color: '#fff', boxShadow: '0 4px 20px rgba(34,197,94,0.25)' }}
            >
              {!can('bulk_dispatch') && <i className="fa-solid fa-lock text-xs" />}
              <Play size={14} /> Iniciar Disparo — {selectedCount} Clientes
            </button>
          )}
        </div>
      </Card>

      {/* QR Connect Modal */}
      {showConnect && apiConfig && instance && (
        <WaConnect
          apiUrl={apiConfig.apiUrl}
          apiKey={apiConfig.apiKey}
          instanceName={instance.instance_name}
          onConnected={handleConnected}
        />
      )}

      {UpgradeGate}
    </div>
  );
};

export default Dispatch;
