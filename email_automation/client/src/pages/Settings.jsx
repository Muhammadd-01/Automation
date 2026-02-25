import { useState, useEffect } from 'react';
import axios from '../api/axios';
import { useToast } from '../context/ToastContext';
import { Shield, Clock, Zap, Settings as SettingsIcon, Save, Info, FileBarChart, Download } from 'lucide-react';

const Settings = () => {
    const [settings, setSettings] = useState({
        stealthMode: true,
        workHours: { start: '10:00', end: '21:00' },
        dailyLimits: { whatsapp: 20, instagram: 15 },
        safety: { minDelaySeconds: 180, maxDelaySeconds: 720, warmupEnabled: true }
    });
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [latestReport, setLatestReport] = useState(null);
    const { addToast } = useToast();

    const fetchLatestReport = async () => {
        try {
            const res = await axios.get('/reports/latest');
            setLatestReport(res.data);
        } catch (error) {
            console.error("Failed to fetch latest report", error);
        }
    };

    useEffect(() => {
        const fetchSettings = async () => {
            try {
                const res = await axios.get('/settings');
                // Merge with defaults to ensure all fields exist
                setSettings(prev => ({ ...prev, ...res.data }));
            } catch (error) {
                console.error("Failed to fetch settings", error);
                addToast("Failed to load settings", "error");
            } finally {
                setLoading(false);
            }
        };
        fetchSettings();
        fetchLatestReport();
    }, []);

    const handleSave = async () => {
        setSaving(true);
        try {
            await axios.put('/settings', settings);
            addToast("Settings saved successfully!", "success");
        } catch (error) {
            console.error("Failed to save settings", error);
            addToast("Failed to save settings", "error");
        } finally {
            setSaving(false);
        }
    };

    if (loading) return <div className="p-8 text-center text-slate-500">Loading settings...</div>;

    return (
        <div className="space-y-8 max-w-4xl mx-auto">
            <div className="flex items-center gap-3 border-b border-slate-200 pb-6">
                <div className="bg-slate-100 p-2 rounded-xl text-slate-700">
                    <SettingsIcon size={28} />
                </div>
                <div>
                    <h1 className="text-2xl font-bold text-slate-800">System Settings</h1>
                    <p className="text-slate-500">Configure safety rules and automation limits</p>
                </div>
            </div>

            {/* Stealth Mode */}
            <div className={`p-6 rounded-2xl border transition-all ${settings.stealthMode ? 'bg-green-50 border-green-200 shadow-sm' : 'bg-white border-slate-200'}`}>
                <div className="flex justify-between items-start">
                    <div className="flex gap-4">
                        <div className={`p-3 rounded-xl ${settings.stealthMode ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-500'}`}>
                            <Shield size={24} />
                        </div>
                        <div>
                            <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                                Stealth Mode
                                {settings.stealthMode && <span className="bg-green-200 text-green-700 text-xs px-2 py-0.5 rounded-full font-bold uppercase">Active</span>}
                            </h3>
                            <p className="text-slate-600 mt-1 max-w-xl">
                                Enforces "Human-Like" behavior. Randomizes message delays (3-12 mins), prevents bursts, and mimics natural usage patterns. <br />
                                <strong>Highly Recommended to prevent bans.</strong>
                            </p>
                        </div>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                        <input
                            type="checkbox"
                            className="sr-only peer"
                            checked={settings.stealthMode}
                            onChange={(e) => setSettings({ ...settings, stealthMode: e.target.checked })}
                        />
                        <div className="w-14 h-7 bg-slate-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-green-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[4px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-green-600"></div>
                    </label>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Work Hours */}
                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                    <div className="flex items-center gap-3 mb-6">
                        <div className="bg-blue-50 p-2 rounded-lg text-blue-600">
                            <Clock size={20} />
                        </div>
                        <h3 className="text-lg font-bold text-slate-800">Working Hours</h3>
                    </div>

                    <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-semibold text-slate-600 mb-1">Start Time</label>
                                <input
                                    type="time"
                                    value={settings.workHours.start}
                                    onChange={(e) => setSettings({ ...settings, workHours: { ...settings.workHours, start: e.target.value } })}
                                    className="w-full border border-slate-200 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500/20"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-semibold text-slate-600 mb-1">End Time</label>
                                <input
                                    type="time"
                                    value={settings.workHours.end}
                                    onChange={(e) => setSettings({ ...settings, workHours: { ...settings.workHours, end: e.target.value } })}
                                    className="w-full border border-slate-200 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500/20"
                                />
                            </div>
                        </div>
                        <p className="text-xs text-slate-400 flex items-center gap-1">
                            <Info size={12} />
                            Automation will pause outside these hours.
                        </p>
                    </div>
                </div>

                {/* Daily Limits */}
                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                    <div className="flex items-center gap-3 mb-6">
                        <div className="bg-orange-50 p-2 rounded-lg text-orange-600">
                            <Zap size={20} />
                        </div>
                        <h3 className="text-lg font-bold text-slate-800">Daily Safety Limits</h3>
                    </div>

                    <div className="space-y-4">
                        <div>
                            <label className="block text-sm font-semibold text-slate-600 mb-1">WhatsApp Messages / Day</label>
                            <input
                                type="number"
                                value={settings.dailyLimits.whatsapp}
                                onChange={(e) => setSettings({ ...settings, dailyLimits: { ...settings.dailyLimits, whatsapp: parseInt(e.target.value) } })}
                                className="w-full border border-slate-200 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-orange-500/20"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-semibold text-slate-600 mb-1">Instagram DMs / Day</label>
                            <input
                                type="number"
                                value={settings.dailyLimits.instagram}
                                onChange={(e) => setSettings({ ...settings, dailyLimits: { ...settings.dailyLimits, instagram: parseInt(e.target.value) } })}
                                className="w-full border border-slate-200 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-orange-500/20"
                            />
                        </div>
                    </div>
                </div>
            </div>

            {/* Weekly Reports Configuration */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-3">
                        <div className="bg-purple-50 p-2 rounded-lg text-purple-600">
                            <FileBarChart size={20} />
                        </div>
                        <h3 className="text-lg font-bold text-slate-800">Weekly Performance Reports</h3>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                        <input
                            type="checkbox"
                            className="sr-only peer"
                            checked={settings.weeklyReports?.enabled}
                            onChange={(e) => setSettings({ ...settings, weeklyReports: { ...settings.weeklyReports, enabled: e.target.checked } })}
                        />
                        <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-purple-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
                    </label>
                </div>

                <div className="space-y-4">
                    <div className="flex flex-col md:flex-row gap-4">
                        <div className="flex-1">
                            <label className="block text-sm font-semibold text-slate-600 mb-1">Report Recipient Email</label>
                            <input
                                type="email"
                                value={settings.weeklyReports?.recipientEmail}
                                onChange={(e) => setSettings({ ...settings, weeklyReports: { ...settings.weeklyReports, recipientEmail: e.target.value } })}
                                placeholder="admin@example.com"
                                className="w-full border border-slate-200 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-purple-500/20"
                            />
                        </div>
                        <div className="flex items-end gap-2">
                            <button
                                onClick={async () => {
                                    try {
                                        await axios.post('/reports/trigger');
                                        addToast("Report generation triggered!", "success");
                                        fetchLatestReport();
                                    } catch (e) {
                                        addToast("Failed to trigger report", "error");
                                    }
                                }}
                                className="px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-100 font-medium transition-colors"
                            >
                                Generate Now
                            </button>
                            {latestReport && (
                                <button
                                    onClick={async () => {
                                        try {
                                            addToast("Preparing download...", "info");
                                            const response = await axios.get('/reports/download/latest', {
                                                responseType: 'blob'
                                            });

                                            // Create download link
                                            const url = window.URL.createObjectURL(new Blob([response.data]));
                                            const link = document.createElement('a');
                                            link.href = url;
                                            link.setAttribute('download', `weekly_report_${new Date().toISOString().split('T')[0]}.xlsx`);
                                            document.body.appendChild(link);
                                            link.click();
                                            link.remove();
                                            window.URL.revokeObjectURL(url);

                                            addToast("Report downloaded successfully!", "success");
                                        } catch (e) {
                                            addToast("Failed to download report", "error");
                                        }
                                    }}
                                    className="px-4 py-2 bg-purple-600 text-white rounded-lg font-medium hover:bg-purple-700 transition-colors flex items-center gap-2"
                                >
                                    <Download size={16} /> Download
                                </button>
                            )}
                        </div>
                    </div>
                    <p className="text-xs text-slate-400">Reports are automatically generated every Sunday at 11:59 PM.</p>
                </div>

                {/* Latest Report Snapshot */}
                {latestReport && (
                    <div className="mt-8 border-t border-slate-100 pt-6">
                        <div className="flex items-center justify-between mb-4">
                            <h4 className="font-bold text-slate-700">Latest Report: {new Date(latestReport.startDate).toLocaleDateString()} - {new Date(latestReport.endDate).toLocaleDateString()}</h4>
                            <div className="bg-blue-600 text-white px-3 py-1 rounded-full text-xs font-bold">
                                {latestReport.totalRatio}% Response Rate
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                            {['email', 'whatsapp', 'instagram'].map(platform => {
                                const data = latestReport[platform] || { sent: 0, replied: 0, seen: 0, ignored: 0 };
                                return (
                                    <div key={platform} className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                                        <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">{platform}</p>
                                        <div className="flex justify-between items-end">
                                            <div>
                                                <p className="text-2xl font-black text-slate-800">{data.sent}</p>
                                                <p className="text-[10px] text-slate-500 font-medium uppercase">Sent Items</p>
                                            </div>
                                            <div className="text-right text-green-600">
                                                <p className="text-lg font-bold">+{data.replied}</p>
                                                <p className="text-[10px] font-medium uppercase opacity-75">Replies</p>
                                            </div>
                                        </div>
                                        <div className="mt-4 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                                            <div
                                                className="h-full bg-blue-500 transition-all duration-1000"
                                                style={{ width: `${data.sent > 0 ? (data.replied / data.sent * 100) : 0}%` }}
                                            ></div>
                                        </div>
                                        <div className="flex justify-between mt-2 text-[10px] text-slate-400 font-bold uppercase">
                                            <span>Seen: {data.seen}</span>
                                            <span>Ignored: {data.ignored}</span>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}
            </div>

            {/* Save Button */}
            <div className="flex justify-end pt-4">
                <button
                    onClick={handleSave}
                    disabled={saving}
                    className="bg-slate-900 hover:bg-slate-800 text-white font-bold py-3 px-8 rounded-xl shadow-lg shadow-slate-900/10 flex items-center gap-2 transition-all disabled:opacity-75"
                >
                    {saving ? 'Saving...' : <><Save size={20} /> Save Configuration</>}
                </button>
            </div>
        </div>
    );
};

export default Settings;
