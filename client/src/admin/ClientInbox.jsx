import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as Icons from 'lucide-react';
import Swal from 'sweetalert2';
import { adminApi } from '../lib/api';

const statuses = [
  ['new', 'New'], ['viewed', 'Viewed'], ['in-progress', 'In Progress'], ['replied', 'Replied'], ['closed', 'Closed']
];
const statusStyles = {
  new: 'bg-blue-50 text-blue-700 border-blue-200', viewed: 'bg-slate-50 text-slate-600 border-slate-200',
  'in-progress': 'bg-amber-50 text-amber-700 border-amber-200', replied: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  closed: 'bg-zinc-100 text-zinc-600 border-zinc-200'
};
const dateFilters = [['', 'Any time'], ['today', 'Today'], ['week', 'This week'], ['month', 'This month']];
const fieldLabel = key => key.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/[_-]+/g, ' ').replace(/\b\w/g, letter => letter.toUpperCase());
const isDateField = key => /(^|_)(date|.*At)$/i.test(key) || /date$/i.test(key);
const formatDate = (value, options) => {
  if (!value) return 'Not provided';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : new Intl.DateTimeFormat('en-IN', options || { dateStyle: 'medium', timeStyle: 'short' }).format(date);
};
const formatValue = (key, value) => {
  if (value === null || value === undefined || value === '') return 'Not provided';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (isDateField(key)) return formatDate(value);
  if (Array.isArray(value)) return value.map(item => typeof item === 'object' ? JSON.stringify(item) : String(item)).join(', ');
  if (typeof value === 'object') return JSON.stringify(value, null, 2);
  return String(value);
};
const relativeDate = value => {
  const date = new Date(value); if (Number.isNaN(date.getTime())) return '';
  const days = Math.floor((Date.now() - date.getTime()) / 86400000);
  if (days === 0) return date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  if (days === 1) return 'Yesterday';
  if (days < 7) return date.toLocaleDateString('en-IN', { weekday: 'short' });
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
};
const notify = (title, icon = 'success') => Swal.fire({ toast: true, position: 'top-end', icon, title, showConfirmButton: false, timer: 1900 });

function StatusBadge({ status }) {
  const label = statuses.find(([value]) => value === status)?.[1] || fieldLabel(status || 'new');
  return <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-wider ${statusStyles[status] || statusStyles.viewed}`}><span className="h-1.5 w-1.5 rounded-full bg-current" />{label}</span>;
}

function InboxSkeleton() {
  return <div className="grid min-h-[560px] lg:grid-cols-[minmax(300px,420px)_1fr] animate-pulse"><div className="border-r border-ink/10 p-4 space-y-3">{Array.from({ length: 6 }, (_, i) => <div key={i} className="rounded-2xl bg-ink/[.045] p-5"><div className="h-3 w-1/3 rounded bg-ink/10" /><div className="mt-4 h-3 w-3/4 rounded bg-ink/10" /><div className="mt-3 h-2 w-full rounded bg-ink/5" /></div>)}</div><div className="hidden p-8 lg:block"><div className="h-5 w-1/3 rounded bg-ink/10" /><div className="mt-6 h-10 w-3/4 rounded bg-ink/10" /><div className="mt-12 grid grid-cols-2 gap-4">{Array.from({ length: 6 }, (_, i) => <div key={i} className="h-24 rounded-2xl bg-ink/[.045]" />)}</div></div></div>;
}

function EmptyInbox({ filtered }) {
  return <div className="grid min-h-[460px] place-items-center px-7 text-center"><div><span className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-gold/10 text-gold"><Icons.Inbox size={28} /></span><h3 className="serif mt-5 text-3xl">{filtered ? 'No matching inquiries' : 'Your inbox is clear'}</h3><p className="mx-auto mt-2 max-w-xs text-xs leading-6 text-ink/45">{filtered ? 'Try changing your search or filters.' : 'New consultation requests will appear here automatically.'}</p></div></div>;
}

export default function ClientInbox() {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [filters, setFilters] = useState({ status: '', date: '', practiceArea: '', sort: 'createdAt', order: 'desc' });
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState(null);
  const [mobileDetail, setMobileDetail] = useState(false);
  const params = useMemo(() => ({ page, limit: 20, search: debouncedSearch || undefined, ...Object.fromEntries(Object.entries(filters).filter(([, value]) => value !== '')) }), [page, debouncedSearch, filters]);
  const queryKey = ['consultations', params];
  const { data, isLoading, isFetching, isError, refetch } = useQuery({ queryKey, queryFn: () => adminApi.consultations(params), placeholderData: previous => previous });
  const items = data?.items || [];
  const selected = items.find(item => item._id === selectedId) || null;
  const selectedEmail = selected?.email || selected?.emailAddress || '';
  const selectedPhone = selected?.phone || selected?.phoneNumber || selected?.mobile || '';

  useEffect(() => { const timer = setTimeout(() => { setDebouncedSearch(search.trim()); setPage(1); }, 350); return () => clearTimeout(timer); }, [search]);
  useEffect(() => { if (items.length && !items.some(item => item._id === selectedId)) setSelectedId(items[0]._id); if (!items.length) setSelectedId(null); }, [items, selectedId]);

  const updateStatus = useMutation({
    mutationFn: ({ id, status }) => adminApi.updateConsultationStatus(id, status),
    onMutate: async ({ id, status }) => { await qc.cancelQueries({ queryKey }); const previous = qc.getQueryData(queryKey); qc.setQueryData(queryKey, old => old ? { ...old, items: old.items.map(item => item._id === id ? { ...item, status } : item) } : old); return { previous }; },
    onError: (error, _variables, context) => { if (context?.previous) qc.setQueryData(queryKey, context.previous); notify(error.response?.data?.message || 'Status update failed', 'error'); },
    onSuccess: () => notify('Status updated'),
    onSettled: () => qc.invalidateQueries({ queryKey: ['consultations'] })
  });
  const selectItem = item => { setSelectedId(item._id); setMobileDetail(true); if (item.status === 'new') updateStatus.mutate({ id: item._id, status: 'viewed' }); };
  const changeFilter = (key, value) => { setFilters(current => ({ ...current, [key]: value })); setPage(1); };
  const copy = async (value, label) => { if (!value) return notify(`${label} is not available`, 'info'); try { await navigator.clipboard.writeText(value); notify(`${label} copied`); } catch { notify('Could not copy to clipboard', 'error'); } };
  const remove = async item => {
    const result = await Swal.fire({ title: 'Delete consultation?', text: 'Are you sure you want to delete this consultation?', icon: 'warning', showCancelButton: true, cancelButtonText: 'Cancel', confirmButtonText: 'Delete', confirmButtonColor: '#dc2626', reverseButtons: true, showLoaderOnConfirm: true, allowOutsideClick: () => !Swal.isLoading(), preConfirm: () => adminApi.deleteConsultation(item._id).catch(error => Swal.showValidationMessage(error.response?.data?.message || 'Delete failed')) });
    if (!result.isConfirmed) return;
    qc.setQueryData(queryKey, old => old ? { ...old, items: old.items.filter(entry => entry._id !== item._id), pagination: { ...old.pagination, total: Math.max(0, old.pagination.total - 1) } } : old);
    setSelectedId(null); setMobileDetail(false); notify('Consultation deleted'); qc.invalidateQueries({ queryKey: ['consultations'] });
  };
  const hasFilters = Boolean(debouncedSearch || filters.status || filters.date || filters.practiceArea);
  const clearFilters = () => { setSearch(''); setDebouncedSearch(''); setFilters({ status: '', date: '', practiceArea: '', sort: 'createdAt', order: 'desc' }); setPage(1); };
  const stats = data?.stats || { total: 0, new: 0, replied: 0, closed: 0, today: 0 };
  const statCards = [['Total Consultations', stats.total, 'Inbox', 'text-indigo-600 bg-indigo-50'], ['New Requests', stats.new, 'Sparkles', 'text-blue-600 bg-blue-50'], ['Replied', stats.replied, 'Send', 'text-emerald-600 bg-emerald-50'], ['Closed', stats.closed, 'CheckCircle2', 'text-zinc-600 bg-zinc-100'], ["Today's Requests", stats.today, 'CalendarDays', 'text-amber-600 bg-amber-50']];

  return <div className="client-inbox">
    <div className="mb-7 flex flex-wrap items-end justify-between gap-5"><div><p className="eyebrow">Lead management</p><h1 className="serif mt-2 text-4xl sm:text-5xl">Client Inbox</h1><p className="mt-3 max-w-2xl text-xs leading-6 text-ink/50 sm:text-sm">Manage, review, track and respond to all client consultation inquiries.</p></div><button type="button" onClick={() => refetch()} disabled={isFetching} className="btn border border-ink/10 bg-white"><Icons.RefreshCw className={isFetching ? 'animate-spin' : ''} size={15} />Refresh</button></div>
    <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">{statCards.map(([label, value, icon, colors]) => { const C = Icons[icon]; return <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} key={label} className="rounded-2xl border border-ink/[.07] bg-white p-4 shadow-[0_10px_30px_rgba(16,32,27,.04)] sm:p-5"><div className={`grid h-9 w-9 place-items-center rounded-xl ${colors}`}><C size={17} /></div><strong className="mt-4 block text-2xl">{value}</strong><span className="mt-1 block text-[10px] text-ink/45">{label}</span></motion.div>; })}</div>
    <div className="overflow-hidden rounded-[24px] border border-ink/10 bg-white shadow-[0_24px_70px_rgba(16,32,27,.08)]">
      <div className="border-b border-ink/10 bg-white p-3 sm:p-4"><div className="flex flex-col gap-3 xl:flex-row"><label className="relative min-w-0 flex-1"><Icons.Search className="absolute left-4 top-1/2 -translate-y-1/2 text-ink/35" size={17} /><input value={search} onChange={event => setSearch(event.target.value)} className="admin-input pl-11 pr-10" placeholder="Search name, email, phone, subject or message..." />{search && <button type="button" aria-label="Clear search" onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-ink/35"><Icons.X size={15} /></button>}</label><div className="grid grid-cols-2 gap-2 sm:grid-cols-4 xl:flex"> <select aria-label="Date filter" value={filters.date} onChange={event => changeFilter('date', event.target.value)} className="admin-input xl:w-36">{dateFilters.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select><select aria-label="Status filter" value={filters.status} onChange={event => changeFilter('status', event.target.value)} className="admin-input xl:w-36"><option value="">All statuses</option>{statuses.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select><select aria-label="Practice area filter" value={filters.practiceArea} onChange={event => changeFilter('practiceArea', event.target.value)} className="admin-input xl:w-44"><option value="">All practice areas</option>{data?.practiceAreas?.map(area => <option key={area}>{area}</option>)}</select><select aria-label="Sort consultations" value={`${filters.sort}:${filters.order}`} onChange={event => { const [sort, order] = event.target.value.split(':'); setFilters(current => ({ ...current, sort, order })); setPage(1); }} className="admin-input xl:w-44"><option value="createdAt:desc">Newest first</option><option value="createdAt:asc">Oldest first</option><option value="updatedAt:desc">Recently updated</option><option value="name:asc">Name A-Z</option></select></div></div>{hasFilters && <div className="mt-3 flex items-center justify-between gap-3"><span className="text-[10px] text-ink/40">{data?.pagination?.total || 0} matching inquiries</span><button type="button" onClick={clearFilters} className="text-[10px] font-bold text-gold hover:underline">Clear all filters</button></div>}</div>
      {isLoading ? <InboxSkeleton /> : isError ? <div className="grid min-h-[520px] place-items-center text-center"><div><Icons.WifiOff className="mx-auto text-red-500" /><h3 className="mt-4 font-bold">Could not load the inbox</h3><button onClick={() => refetch()} className="mt-3 text-xs text-gold">Try again</button></div></div> : !items.length ? <EmptyInbox filtered={hasFilters} /> : <div className="grid min-h-[620px] lg:grid-cols-[minmax(310px,420px)_minmax(0,1fr)]">
        <section className={`${mobileDetail ? 'hidden lg:flex' : 'flex'} min-h-0 flex-col border-r border-ink/10 bg-[#fbfcfb]`}><div className="flex items-center justify-between border-b border-ink/10 px-5 py-3"><span className="text-[10px] font-bold uppercase tracking-widest text-ink/40">{data.pagination.total} conversations</span>{isFetching && <Icons.LoaderCircle className="animate-spin text-gold" size={14} />}</div><div className="max-h-[680px] flex-1 overflow-y-auto">{items.map(item => <button type="button" key={item._id} onClick={() => selectItem(item)} className={`group relative w-full border-b border-ink/[.07] p-4 text-left transition hover:bg-white sm:p-5 ${selectedId === item._id ? 'bg-white shadow-[inset_3px_0_0_#b88a44]' : ''}`}><div className="flex items-start gap-3">{item.status === 'new' ? <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-blue-500 shadow-[0_0_0_4px_rgba(59,130,246,.1)]" /> : <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-transparent" />}<div className="min-w-0 flex-1"><div className="flex items-start justify-between gap-3"><b className={`truncate text-sm ${item.status === 'new' ? 'font-extrabold' : 'font-semibold'}`}>{item.name || item.fullName || 'Unnamed client'}</b><time className="shrink-0 text-[9px] text-ink/40">{relativeDate(item.createdAt)}</time></div><p className="mt-2 truncate text-xs font-semibold text-ink/70">{item.subject || item.practiceArea || 'Consultation inquiry'}</p><p className="mt-1 line-clamp-2 text-[10px] leading-5 text-ink/40">{item.message || item.email || 'No message provided'}</p><div className="mt-3 flex items-center justify-between gap-2"><StatusBadge status={item.status} />{item.practiceArea && <span className="max-w-[48%] truncate text-[9px] text-ink/35">{item.practiceArea}</span>}</div></div></div></button>)}</div><div className="mt-auto flex items-center justify-between border-t border-ink/10 bg-white px-4 py-3"><button disabled={page <= 1} onClick={() => setPage(current => current - 1)} className="rounded-xl border border-ink/10 p-2 disabled:opacity-30"><Icons.ChevronLeft size={16} /></button><span className="text-[10px] text-ink/45">Page {data.pagination.page} of {Math.max(data.pagination.pages, 1)}</span><button disabled={page >= data.pagination.pages} onClick={() => setPage(current => current + 1)} className="rounded-xl border border-ink/10 p-2 disabled:opacity-30"><Icons.ChevronRight size={16} /></button></div></section>
        <AnimatePresence mode="wait">{selected ? <motion.section key={selected._id} initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} className={`${mobileDetail ? 'block' : 'hidden lg:block'} min-w-0 bg-white`}><div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 border-b border-ink/10 bg-white/95 px-4 py-3 backdrop-blur sm:px-6"><button type="button" onClick={() => setMobileDetail(false)} className="flex items-center gap-2 text-xs text-ink/55 lg:hidden"><Icons.ArrowLeft size={16} />Inbox</button><div className="ml-auto flex items-center gap-2"><select aria-label="Change consultation status" value={selected.status || 'new'} disabled={updateStatus.isPending} onChange={event => updateStatus.mutate({ id: selected._id, status: event.target.value })} className="admin-input min-h-10 w-auto py-2 text-xs">{statuses.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select><button type="button" title="Delete consultation" onClick={() => remove(selected)} className="grid h-10 w-10 place-items-center rounded-xl border border-red-200 text-red-600 transition hover:bg-red-50"><Icons.Trash2 size={16} /></button></div></div><div className="p-5 sm:p-7 xl:p-9"><div className="flex flex-col gap-5 border-b border-ink/10 pb-7 sm:flex-row sm:items-start sm:justify-between"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><StatusBadge status={selected.status} /><span className="text-[9px] uppercase tracking-wider text-ink/35">Received {formatDate(selected.createdAt)}</span></div><h2 className="serif mt-4 text-3xl leading-tight sm:text-4xl">{selected.subject || selected.practiceArea || 'Consultation inquiry'}</h2><p className="mt-2 text-xs text-ink/45">From <b className="text-ink/75">{selected.name || selected.fullName || 'Unnamed client'}</b>{selectedEmail ? ` <${selectedEmail}>` : ''}</p></div><div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-gold to-[#8d642d] text-sm font-bold text-white shadow-lg">{(selected.name || selected.fullName || 'C').split(/\s+/).map(word => word[0]).slice(0, 2).join('').toUpperCase()}</div></div>
          <div className="my-6 flex flex-wrap gap-2">{selectedPhone && <a href={`tel:${selectedPhone}`} className="inbox-action"><Icons.Phone size={14} />Call Client</a>}{selectedEmail && <a href={`mailto:${selectedEmail}?subject=${encodeURIComponent(`Re: ${selected.subject || 'Your consultation inquiry'}`)}`} className="inbox-action"><Icons.Mail size={14} />Email Client</a>}{selectedEmail && <button type="button" onClick={() => copy(selectedEmail, 'Email')} className="inbox-action"><Icons.Copy size={14} />Copy Email</button>}{selectedPhone && <button type="button" onClick={() => copy(selectedPhone, 'Phone number')} className="inbox-action"><Icons.Copy size={14} />Copy Phone</button>}<button type="button" disabled={selected.status === 'replied'} onClick={() => updateStatus.mutate({ id: selected._id, status: 'replied' })} className="inbox-action"><Icons.Send size={14} />Mark Replied</button><button type="button" disabled={selected.status === 'closed'} onClick={() => updateStatus.mutate({ id: selected._id, status: 'closed' })} className="inbox-action"><Icons.CheckCircle2 size={14} />Mark Closed</button></div>
          {selected.message && <div className="mb-7 rounded-2xl border border-gold/15 bg-[#fbfaf6] p-5 sm:p-6"><div className="flex items-center gap-2 text-[9px] font-extrabold uppercase tracking-[.18em] text-gold"><Icons.MessageSquareText size={14} />Client message</div><p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-ink/70">{selected.message}</p></div>}
          <div><div className="mb-4 flex items-center gap-2"><Icons.Database size={15} className="text-gold" /><h3 className="text-xs font-extrabold uppercase tracking-widest">Complete submission data</h3></div><div className="grid gap-3 sm:grid-cols-2">{Object.entries(selected).filter(([key]) => !['_id', '__v'].includes(key)).map(([key, value]) => <div key={key} className={`rounded-2xl border border-ink/[.07] bg-[#fafbfa] p-4 ${['message', 'address', 'notes'].includes(key) || typeof value === 'object' ? 'sm:col-span-2' : ''}`}><dt className="text-[9px] font-bold uppercase tracking-[.15em] text-ink/35">{fieldLabel(key)}</dt><dd className={`mt-2 break-words text-xs leading-6 text-ink/75 ${typeof value === 'object' ? 'whitespace-pre-wrap font-mono text-[10px]' : 'whitespace-pre-wrap'}`}>{formatValue(key, value)}</dd></div>)}</div></div>
        </div></motion.section> : <div className="hidden place-items-center text-center lg:grid"><div><Icons.MousePointerClick className="mx-auto text-gold" size={28} /><h3 className="serif mt-4 text-3xl">Select an inquiry</h3><p className="mt-2 text-xs text-ink/40">Choose a client request to view every submitted field.</p></div></div>}</AnimatePresence>
      </div>}
    </div>
  </div>;
}