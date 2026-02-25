import { useState, useEffect } from 'react';
import axios from '../api/axios';
import { Users, Mail, CheckCircle, XCircle, TrendingUp, Activity, BarChart3, RefreshCw, MessageCircle, Instagram, Shield, Zap } from 'lucide-react';

const Dashboard = () => {
    const [analytics, setAnalytics] = useState(null);
    const [settings, setSettings] = useState(null);
    const [loading, setLoading] = useState(true);
    const [isRefreshing, setIsRefreshing] = useState(false);

    useEffect(() => {
        fetchData();
        const interval = setInterval(fetchData, 30000);
        return () => clearInterval(interval);
    }, []);

    const fetchData = async () => {
        if (!analytics) setLoading(true);
        else setIsRefreshing(true);

        try {
            const [analyticsRes, settingsRes] = await Promise.all([
                axios.get('/analytics'),
                axios.get('/settings')
            ]);
            setAnalytics(analyticsRes.data);
            setSettings(settingsRes.data);
        } catch (error) {
            console.error('Error fetching data:', error);
        } finally {
            setLoading(false);
            setIsRefreshing(false);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-96">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
        );
    }

    if (!analytics) {
        return <div className="text-center text-slate-500 py-12">Failed to load analytics</div>;
    }

    const StatCard = ({ icon: Icon, label, value, color, subtitle }) => {
        const bgColors = {
            blue: 'bg-blue-50',
            green: 'bg-green-50',
            emerald: 'bg-emerald-50',
            pink: 'bg-pink-50',
            red: 'bg-red-50',
            indigo: 'bg-indigo-50',
            slate: 'bg-slate-50'
        };
        const iconBgColors = {
            blue: 'bg-blue-100',
            green: 'bg-green-100',
            emerald: 'bg-emerald-100',
            pink: 'bg-pink-100',
            red: 'bg-red-100',
            indigo: 'bg-indigo-100',
            slate: 'bg-slate-100'
        };
        const textColors = {
            blue: 'text-blue-600',
            green: 'text-green-600',
            emerald: 'text-emerald-600',
            pink: 'text-pink-600',
            red: 'text-red-600',
            indigo: 'text-indigo-600',
            slate: 'text-slate-600'
        };

        return (
            <div className={`bg-white p-6 rounded-2xl shadow-sm border border-slate-100 relative overflow-hidden group hover:shadow-lg transition-all`}>
                <div className={`absolute right-0 top-0 w-32 h-32 ${bgColors[color]} rounded-full -mr-10 -mt-10 transition-transform group-hover:scale-150`}></div>
                <div className="relative z-10">
                    <div className={`flex items-center gap-3 mb-2 ${textColors[color]}`}>
                        <div className={`p-2 ${iconBgColors[color]} rounded-lg`}>
                            <Icon size={24} />
                        </div>
                        <span className="font-semibold text-sm uppercase tracking-wider">{label}</span>
                    </div>
                    <p className="text-4xl font-extrabold text-slate-800">{value}</p>
                    {subtitle && <p className="text-slate-400 text-sm mt-1">{subtitle}</p>}
                </div>
            </div>
        );
    };

    return (
        <div className="space-y-8 animate-fade-in-up">
            <div className="flex justify-between items-center">
                <h1 className="text-2xl font-bold text-slate-800">Dashboard</h1>
                <button
                    onClick={fetchData}
                    disabled={isRefreshing}
                    className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50 transition-colors shadow-sm"
                >
                    <RefreshCw size={18} className={isRefreshing ? "animate-spin" : ""} />
                    {isRefreshing ? 'Updating...' : 'Refresh Data'}
                </button>
            </div>

            {/* Safety Health Status */}
            {settings && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className={`p-6 rounded-2xl border ${settings.stealthMode ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
                        <div className="flex items-center gap-4">
                            <div className={`p-3 rounded-xl ${settings.stealthMode ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                                <Shield size={28} />
                            </div>
                            <div>
                                <p className="text-sm font-bold uppercase tracking-wider opacity-60">System Mode</p>
                                <p className={`text-2xl font-extrabold ${settings.stealthMode ? 'text-green-800' : 'text-red-800'}`}>
                                    {settings.stealthMode ? 'Safe / Stealth' : 'Unsafe Mode'}
                                </p>
                            </div>
                        </div>
                    </div>
                    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
                        <div>
                            <p className="text-sm font-bold text-slate-500 uppercase tracking-wider">Daily Limits</p>
                            <div className="flex gap-4 mt-2">
                                <div>
                                    <span className="text-emerald-600 font-bold block">WhatsApp</span>
                                    <span className="text-2xl font-extrabold text-slate-800">{settings.dailyLimits?.whatsapp || 20}</span>
                                </div>
                                <div className="w-px bg-slate-200"></div>
                                <div>
                                    <span className="text-pink-600 font-bold block">Instagram</span>
                                    <span className="text-2xl font-extrabold text-slate-800">{settings.dailyLimits?.instagram || 15}</span>
                                </div>
                            </div>
                        </div>
                        <div className="p-3 bg-slate-50 rounded-xl text-slate-400">
                            <Zap size={28} />
                        </div>
                    </div>
                    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
                        <div className="p-3 bg-blue-50 rounded-xl text-blue-600">
                            <Activity size={28} />
                        </div>
                        <div>
                            <p className="text-sm font-bold text-slate-500 uppercase tracking-wider">Avg Delay</p>
                            <p className="text-2xl font-extrabold text-slate-800">
                                {Math.round(settings.safety?.minDelaySeconds / 60) || 3}-{Math.round(settings.safety?.maxDelaySeconds / 60) || 12} <span className="text-sm font-normal text-slate-400">mins</span>
                            </p>
                        </div>
                    </div>
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {/* Row 1: Sent Stats */}
                <StatCard
                    icon={Users}
                    label="Total Contacts"
                    value={analytics.totalContacts}
                    color="blue"
                    subtitle="All platforms aggregated"
                />
                <StatCard
                    icon={CheckCircle}
                    label="Emails Sent"
                    value={analytics.totalEmailsSent}
                    color="green"
                    subtitle={`${analytics.platforms?.email?.inRetryLoop || 0} in active follow-up`}
                />
                <StatCard
                    icon={MessageCircle}
                    label="WhatsApp Sent"
                    value={analytics.platforms?.whatsapp?.sent || 0}
                    color="emerald"
                    subtitle={`${analytics.platforms?.whatsapp?.inRetryLoop || 0} in active follow-up`}
                />
                <StatCard
                    icon={Instagram}
                    label="Instagram DMs"
                    value={analytics.platforms?.instagram?.sent || 0}
                    color="pink"
                    subtitle={`${analytics.platforms?.instagram?.inRetryLoop || 0} in active follow-up`}
                />

                {/* Row 2: Failed Stats & Success Rate */}
                <StatCard
                    icon={XCircle}
                    label="Emails Failed"
                    value={analytics.totalEmailsFailed}
                    color="red"
                    subtitle="Delivery errors"
                />
                <StatCard
                    icon={XCircle}
                    label="WhatsApp Failed"
                    value={analytics.platforms?.whatsapp?.failed || 0}
                    color="red"
                    subtitle="Delivery errors"
                />
                <StatCard
                    icon={XCircle}
                    label="Instagram Failed"
                    value={analytics.platforms?.instagram?.failed || 0}
                    color="red"
                    subtitle="Delivery errors"
                />
                <StatCard
                    icon={TrendingUp}
                    label="Avg Success Rate"
                    value={`${analytics.successRate}%`}
                    color="indigo"
                    subtitle="All platforms combined"
                />
            </div>

            {/* CV Outreach Stats */}
            {analytics.cvOutreach && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <StatCard
                        icon={Mail}
                        label="CV Emails Sent"
                        value={analytics.cvOutreach.emailSent}
                        color="blue"
                        subtitle={`${analytics.cvOutreach.emailFailed} failed`}
                    />
                    <StatCard
                        icon={MessageCircle}
                        label="CV WhatsApp Sent"
                        value={analytics.cvOutreach.whatsappSent}
                        color="green"
                        subtitle={`${analytics.cvOutreach.whatsappFailed} failed`}
                    />
                    <StatCard
                        icon={CheckCircle}
                        label="Total CVs Sent"
                        value={analytics.cvOutreach.totalSent}
                        color="emerald"
                        subtitle="Email + WhatsApp combined"
                    />
                </div>
            )}

            {/* Secondary Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-gradient-to-br from-blue-500 to-indigo-600 p-6 rounded-2xl shadow-lg text-white">
                    <div className="flex items-center gap-3 mb-3">
                        <Activity size={28} />
                        <span className="font-bold text-lg">Active Campaigns</span>
                    </div>
                    <p className="text-5xl font-extrabold mb-2">{analytics.activeCampaigns}</p>
                    <p className="text-blue-100 text-sm">Running automations</p>
                </div>

                <div className="bg-gradient-to-br from-emerald-500 to-teal-600 p-6 rounded-2xl shadow-lg text-white">
                    <div className="flex items-center gap-3 mb-3">
                        <Mail size={28} />
                        <span className="font-bold text-lg">Today</span>
                    </div>
                    <p className="text-5xl font-extrabold mb-2">{analytics.emailsSentToday}</p>
                    <p className="text-emerald-100 text-sm">Total interactions (All channels)</p>
                </div>

                <div className="bg-gradient-to-br from-violet-500 to-purple-600 p-6 rounded-2xl shadow-lg text-white">
                    <div className="flex items-center gap-3 mb-3">
                        <BarChart3 size={28} />
                        <span className="font-bold text-lg">This Week</span>
                    </div>
                    <p className="text-5xl font-extrabold mb-2">{analytics.emailsSentThisWeek}</p>
                    <p className="text-violet-100 text-sm">Total interactions (All channels)</p>
                </div>
            </div>

            {/* Category Breakdowns */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Email Breakdown */}
                <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
                    <h3 className="text-lg font-bold text-slate-800 mb-6 flex items-center gap-2">
                        <Mail className="text-blue-600" size={20} />
                        Email Distribution
                    </h3>
                    <div className="grid grid-cols-1 gap-4">
                        {(Array.isArray(analytics.categoryBreakdown) ? analytics.categoryBreakdown : []).map((cat, idx) => {
                            const percentage = analytics.emailContacts > 0 ? ((cat.count / analytics.emailContacts) * 100).toFixed(1) : 0;
                            return (
                                <div key={idx} className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                                    <div className="flex justify-between items-center mb-2">
                                        <span className="font-semibold text-slate-700 capitalize text-sm">
                                            {(cat._id || '').replace(/_/g, ' ')}
                                        </span>
                                        <span className="text-xs font-bold text-blue-600">{cat.count}</span>
                                    </div>
                                    <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                                        <div
                                            className="bg-blue-500 h-full rounded-full"
                                            style={{ width: `${percentage}%` }}
                                        ></div>
                                    </div>
                                    <span className="text-[10px] text-slate-400 mt-1 block">{percentage}%</span>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* WhatsApp Breakdown */}
                <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
                    <h3 className="text-lg font-bold text-slate-800 mb-6 flex items-center gap-2">
                        <MessageCircle className="text-emerald-600" size={20} />
                        WhatsApp Distribution
                    </h3>
                    <div className="grid grid-cols-1 gap-4">
                        {(Array.isArray(analytics.waCategoryBreakdown) ? analytics.waCategoryBreakdown : []).map((cat, idx) => {
                            const total = analytics.platforms?.whatsapp?.contacts || 1;
                            const percentage = ((cat.count / total) * 100).toFixed(1);
                            return (
                                <div key={idx} className="bg-emerald-50 p-4 rounded-xl border border-emerald-100">
                                    <div className="flex justify-between items-center mb-2">
                                        <span className="font-semibold text-slate-700 capitalize text-sm">
                                            {(cat._id || '').replace(/_/g, ' ')}
                                        </span>
                                        <span className="text-xs font-bold text-emerald-600">{cat.count}</span>
                                    </div>
                                    <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                                        <div
                                            className="bg-emerald-500 h-full rounded-full"
                                            style={{ width: `${percentage}%` }}
                                        ></div>
                                    </div>
                                    <span className="text-[10px] text-slate-500 mt-1 block">{percentage}%</span>
                                </div>
                            );
                        })}
                        {(!analytics.waCategoryBreakdown || analytics.waCategoryBreakdown?.length === 0) && (
                            <p className="text-slate-400 text-sm text-center py-4">No data yet</p>
                        )}
                    </div>
                </div>

                {/* Instagram Breakdown */}
                <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
                    <h3 className="text-lg font-bold text-slate-800 mb-6 flex items-center gap-2">
                        <Instagram className="text-pink-600" size={20} />
                        Instagram Distribution
                    </h3>
                    <div className="grid grid-cols-1 gap-4">
                        {(Array.isArray(analytics.igCategoryBreakdown) ? analytics.igCategoryBreakdown : []).map((cat, idx) => {
                            const total = analytics.platforms?.instagram?.contacts || 1;
                            const percentage = ((cat.count / total) * 100).toFixed(1);
                            return (
                                <div key={idx} className="bg-pink-50 p-4 rounded-xl border border-pink-100">
                                    <div className="flex justify-between items-center mb-2">
                                        <span className="font-semibold text-slate-700 capitalize text-sm">
                                            {(cat._id || '').replace(/_/g, ' ')}
                                        </span>
                                        <span className="text-xs font-bold text-pink-600">{cat.count}</span>
                                    </div>
                                    <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                                        <div
                                            className="bg-pink-500 h-full rounded-full"
                                            style={{ width: `${percentage}%` }}
                                        ></div>
                                    </div>
                                    <span className="text-[10px] text-slate-500 mt-1 block">{percentage}%</span>
                                </div>
                            );
                        })}
                        {(!analytics.igCategoryBreakdown || analytics.igCategoryBreakdown?.length === 0) && (
                            <p className="text-slate-400 text-sm text-center py-4">No data yet</p>
                        )}
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 gap-8">


                {/* Recent Activity */}
                <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
                    <h3 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-2">
                        <Activity className="text-green-600" />
                        Recent Activity
                    </h3>
                    <div className="space-y-3">
                        {(Array.isArray(analytics.recentActivity) ? analytics.recentActivity : []).slice(0, 8).map((log, idx) => (
                            <div key={idx} className="flex items-center gap-4 p-3 bg-slate-50 rounded-xl hover:bg-slate-100 transition-colors">
                                <div className={`p-2 rounded-lg shrink-0 ${log.type === 'whatsapp' ? 'bg-green-100 text-green-600' :
                                    log.type === 'instagram' ? 'bg-pink-100 text-pink-600' :
                                        'bg-blue-100 text-blue-600'
                                    }`}>
                                    {log.type === 'whatsapp' ? <MessageCircle size={18} /> :
                                        log.type === 'instagram' ? <Instagram size={18} /> :
                                            <Mail size={18} />
                                    }
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="font-semibold text-slate-700 text-sm truncate">{log.recipient || 'Unknown'}</p>
                                    <p className="text-xs text-slate-500 truncate">
                                        {(log.campaignId || log.templateId)?.title || 'Template'} • {(log.campaignId || log.templateId)?.category?.replace(/_/g, ' ')}
                                    </p>
                                </div>
                                <div className="text-right shrink-0">
                                    <span className={`text-xs font-bold px-2 py-0.5 rounded capitalize ${log.status === 'sent' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                                        }`}>
                                        {log.status}
                                    </span>
                                    <p className="text-[10px] text-slate-400 mt-1">
                                        {new Date(log.sentAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </p>
                                </div>
                            </div>
                        ))}
                        {analytics.recentActivity?.length === 0 && (
                            <p className="text-slate-400 text-center py-4">No recent activity</p>
                        )}
                    </div>
                </div>
            </div>
        </div >
    );
};

export default Dashboard;
