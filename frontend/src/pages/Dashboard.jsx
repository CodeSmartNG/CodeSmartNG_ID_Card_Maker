import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import api from '../services/api';
import { formatNaira, formatDate } from '../utils/formatters';

/* ── UI Components ── */

const Icons = {
  revenue: <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>,
  members: <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg>,
  cards: <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" /></svg>,
  trend: <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" /></svg>,
};

function StatCard({ label, value, sub, icon, tone = 'default' }) {
  const toneStyles = {
    success: 'bg-emerald-50 text-emerald-600 ring-emerald-100',
    info: 'bg-blue-50 text-blue-600 ring-blue-100',
    default: 'bg-indigo-50 text-indigo-600 ring-indigo-100',
  };

  return (
    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-start gap-4 hover:shadow-md transition-shadow">
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ring-4 ${toneStyles[tone] || toneStyles.default}`}>
        {icon}
      </div>
      <div>
        <div className="text-sm font-semibold text-slate-500 mb-1">{label}</div>
        <div className="text-2xl font-extrabold text-slate-900 tracking-tight">{value}</div>
        {sub && <div className="text-xs font-medium text-slate-400 mt-1">{sub}</div>}
      </div>
    </div>
  );
}

function EmptyState({ title, message, actionLabel, actionTo }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center mb-4 border border-slate-100">
        <svg className="w-8 h-8 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
        </svg>
      </div>
      <h3 className="text-lg font-bold text-slate-900 mb-1">{title}</h3>
      <p className="text-slate-500 text-sm max-w-xs mb-6">{message}</p>
      {actionLabel && actionTo && (
        <Link to={actionTo} className="px-5 py-2.5 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 hover:shadow-lg hover:shadow-indigo-500/30 transition-all">
          {actionLabel}
        </Link>
      )}
    </div>
  );
}

function SkeletonCard() {
  return (
    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-start gap-4">
      <div className="w-12 h-12 rounded-xl bg-slate-100 animate-pulse flex-shrink-0" />
      <div className="flex-1 space-y-3 py-1">
        <div className="h-4 bg-slate-100 rounded animate-pulse w-1/2" />
        <div className="h-6 bg-slate-100 rounded animate-pulse w-3/4" />
      </div>
    </div>
  );
}

/* ── Main Dashboard ── */

export default function Dashboard() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [recentPayments, setRecentPayments] = useState([]);
  const [memberCount, setMemberCount] = useState(0);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const [statsRes, paymentsRes, membersRes] = await Promise.all([
          api.get('/payments/stats'),
          api.get('/payments?limit=5&status=SUCCESS'),
          api.get('/members?limit=1'),
        ]);
        if (cancelled) return;
        setStats(statsRes.data);
        setRecentPayments(paymentsRes.data.data || []);
        setMemberCount(membersRes.data.meta?.total || 0);
      } catch (err) {
        if (cancelled) return;
        setError(err.response?.data?.message || 'Failed to load dashboard');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => { cancelled = true; };
  }, []);

  const successCount = stats?.byStatus?.find((s) => s.status === 'SUCCESS')?.count || 0;
  const pendingCount = stats?.byStatus?.find((s) => s.status === 'PENDING')?.count || 0;

  // Format today's date for the header
  const today = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date());

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full font-sans">
      
      {/* ── Header ── */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 mb-8">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-1 bg-slate-100 text-slate-600 rounded-md text-[11px] font-bold uppercase tracking-wide mb-3">
            {today}
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
            Welcome back, {user?.name?.split(' ')[0] || 'there'} 👋
          </h1>
          <p className="text-slate-500 mt-1">
            Here's what's happening at <span className="font-semibold text-slate-700">{user?.organization?.name || 'your organization'}</span>.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link to="/members/new" className="px-4 py-2.5 bg-white border border-slate-200 text-slate-700 rounded-xl font-bold hover:bg-slate-50 transition shadow-sm flex items-center gap-2">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>
            Member
          </Link>
          <Link to="/cards/new" className="px-4 py-2.5 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 transition shadow-sm flex items-center gap-2">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>
            New ID Card
          </Link>
        </div>
      </div>

      {/* ── Error Banner ── */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl mb-8 text-sm font-semibold flex items-center gap-2">
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
          {error}
        </div>
      )}

      {/* ── Stats Grid ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {loading ? (
          <><SkeletonCard /><SkeletonCard /><SkeletonCard /><SkeletonCard /></>
        ) : (
          <>
            <StatCard label="Total Revenue" value={formatNaira(stats?.totalRevenue || 0)} sub={`${successCount} payments`} icon={Icons.revenue} tone="success" />
            <StatCard label="Members" value={memberCount.toLocaleString()} sub="Active records" icon={Icons.members} />
            <StatCard label="Cards Issued" value={successCount.toLocaleString()} sub={`${pendingCount} pending`} icon={Icons.cards} tone="info" />
            <StatCard label="Last 30 Days" value={formatNaira(stats?.last30Days?.revenue || 0)} sub={`${stats?.last30Days?.payments || 0} payments`} icon={Icons.trend} />
          </>
        )}
      </div>

      {/* ── Main Content Grid ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left: Recent Payments */}
        <section className="lg:col-span-2 bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-lg font-bold text-slate-900">Recent Payments</h2>
            <Link to="/cards/history" className="text-sm font-bold text-indigo-600 hover:text-indigo-800 transition">
              View all →
            </Link>
          </div>
          
          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex items-center gap-4 animate-pulse">
                  <div className="w-10 h-10 rounded-full bg-slate-100" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-slate-100 rounded w-1/3" />
                    <div className="h-3 bg-slate-100 rounded w-1/4" />
                  </div>
                </div>
              ))}
            </div>
          ) : recentPayments.length === 0 ? (
            <EmptyState title="No payments yet" message="Design your first ID card to start receiving payments." actionLabel="Create ID Card" actionTo="/cards/new" />
          ) : (
            <div className="flex flex-col gap-2">
              {recentPayments.map((payment) => (
                <div key={payment.id} className="flex items-center gap-4 p-3 rounded-xl hover:bg-slate-50 transition-colors border border-transparent hover:border-slate-100">
                  <div className="w-10 h-10 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-sm flex-shrink-0">
                    {payment.card?.member?.firstName?.[0] || '?'}{payment.card?.member?.lastName?.[0] || ''}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-bold text-slate-900 truncate">
                      {payment.card?.member?.firstName} {payment.card?.member?.lastName}
                    </div>
                    <div className="text-xs text-slate-500 font-mono mt-0.5">
                      {payment.card?.cardNumber} · {formatDate(payment.createdAt)}
                    </div>
                  </div>
                  <div className="text-sm font-extrabold text-emerald-600 flex-shrink-0">
                    {formatNaira(payment.amount)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Right: Quick Actions */}
        <section className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8">
          <h2 className="text-lg font-bold text-slate-900 mb-6">Quick Actions</h2>
          
          <div className="flex flex-col gap-3">
            <Link to="/cards/history" className="flex items-center gap-4 p-4 rounded-2xl border border-slate-100 hover:border-indigo-200 hover:bg-indigo-50 transition-all group">
              <div className="w-10 h-10 bg-slate-50 group-hover:bg-white rounded-xl flex items-center justify-center transition-colors text-indigo-600 shadow-sm border border-slate-100 group-hover:border-indigo-100">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
              </div>
              <div>
                <div className="text-sm font-bold text-slate-900 group-hover:text-indigo-700 transition-colors">Card History</div>
                <div className="text-xs text-slate-500 mt-0.5">View & Download Cards</div>
              </div>
            </Link>

            <Link to="/members" className="flex items-center gap-4 p-4 rounded-2xl border border-slate-100 hover:border-indigo-200 hover:bg-indigo-50 transition-all group">
              <div className="w-10 h-10 bg-slate-50 group-hover:bg-white rounded-xl flex items-center justify-center transition-colors text-indigo-600 shadow-sm border border-slate-100 group-hover:border-indigo-100">
                {Icons.members}
              </div>
              <div>
                <div className="text-sm font-bold text-slate-900 group-hover:text-indigo-700 transition-colors">Members List</div>
                <div className="text-xs text-slate-500 mt-0.5">View all registered members</div>
              </div>
            </Link>

            <Link to="/organization" className="flex items-center gap-4 p-4 rounded-2xl border border-slate-100 hover:border-indigo-200 hover:bg-indigo-50 transition-all group">
              <div className="w-10 h-10 bg-slate-50 group-hover:bg-white rounded-xl flex items-center justify-center transition-colors text-indigo-600 shadow-sm border border-slate-100 group-hover:border-indigo-100">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>
              </div>
              <div>
                <div className="text-sm font-bold text-slate-900 group-hover:text-indigo-700 transition-colors">Organization</div>
                <div className="text-xs text-slate-500 mt-0.5">Update logo & details</div>
              </div>
            </Link>
          </div>
        </section>

      </div>
    </div>
  );
}
