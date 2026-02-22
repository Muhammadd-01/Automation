import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LayoutDashboard, Users, Mail, LogOut, Shield, Database, Edit, MessageCircle, Instagram, Settings as SettingsIcon, BarChart3, FlaskConical, Sparkles, Bot, Search, Briefcase } from 'lucide-react';
import { useMemo } from 'react';

const Layout = ({ children }) => {
    const { user, logout } = useAuth();
    const location = useLocation();

    const navItems = useMemo(() => {
        const items = [
            { type: 'link', path: '/', icon: <LayoutDashboard size={20} />, label: 'Dashboard' },

            { type: 'header', label: 'Email Automation' },
            { type: 'link', path: '/users', icon: <Mail size={20} />, label: 'Contacts' },
            { type: 'link', path: '/templates', icon: <Edit size={20} />, label: 'Templates' },
            { type: 'link', path: '/data', icon: <Database size={20} />, label: 'Data & Logs' },

            { type: 'header', label: 'WhatsApp Automation' },
            { type: 'link', path: '/whatsapp/contacts', icon: <MessageCircle size={20} />, label: 'Contacts' },
            { type: 'link', path: '/whatsapp/templates', icon: <Edit size={20} />, label: 'Templates' },
            { type: 'link', path: '/whatsapp/data', icon: <Database size={20} />, label: 'Data & Logs' },

            { type: 'header', label: 'Instagram Automation' },
            { type: 'link', path: '/instagram/contacts', icon: <Instagram size={20} />, label: 'Contacts' },
            { type: 'link', path: '/instagram/templates', icon: <Edit size={20} />, label: 'Templates' },
            { type: 'link', path: '/instagram/data', icon: <Database size={20} />, label: 'Data & Logs' },

            { type: 'header', label: 'CV Outreach' },
            { type: 'link', path: '/cv/send-email', icon: <Mail size={20} />, label: 'Send CV Email' },
            { type: 'link', path: '/cv/send-whatsapp', icon: <MessageCircle size={20} />, label: 'Send CV WhatsApp' },
            { type: 'link', path: '/cv/email-data', icon: <Briefcase size={20} />, label: 'Recruiter Emails' },
            { type: 'link', path: '/cv/whatsapp-data', icon: <Database size={20} />, label: 'Recruiter Phones' },

            { type: 'header', label: 'Intelligent Marketing' },
            { type: 'link', path: '/analytics/templates', icon: <BarChart3 size={20} />, label: 'Template Analytics' },
            { type: 'link', path: '/analytics/ab-testing', icon: <FlaskConical size={20} />, label: 'A/B Testing' },
            { type: 'link', path: '/pitch-generator', icon: <Sparkles size={20} />, label: 'Pitch Generator' },
            { type: 'link', path: '/ai-control', icon: <Bot size={20} />, label: 'AI Control' },
            { type: 'link', path: '/discovery', icon: <Search size={20} />, label: 'Lead Discovery' },
        ];

        if (user?.role === 'superadmin') {
            items.push({ type: 'header', label: 'Admin' });
            items.push({ type: 'link', path: '/admins', icon: <Shield size={20} />, label: 'Team Management' });
            items.push({ type: 'link', path: '/settings', icon: <SettingsIcon size={20} />, label: 'System Settings' });
        }

        return items;
    }, [user?.role]);

    return (
        <div className="flex h-screen bg-slate-50 font-sans text-slate-900">
            {/* Sidebar */}
            <div className="w-72 bg-slate-900 text-white flex flex-col shadow-2xl relative overflow-hidden">
                {/* Decorative background blob */}
                <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 z-0"></div>

                <div className="p-8 z-10 border-b border-slate-700/50 flex flex-col items-center text-center">
                    <div className="w-16 h-16 mb-4 rounded-xl overflow-hidden shadow-lg shadow-blue-500/20 ring-2 ring-white/10">
                        <img src="/logo.jpg" alt="Nexovate Logo" className="w-full h-full object-cover" />
                    </div>
                    <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-indigo-400 bg-clip-text text-transparent tracking-tight">
                        Nexovate Digital
                    </h1>
                    <p className="text-slate-400 text-[10px] mt-1 tracking-[0.1em] uppercase font-semibold">Client Automation System</p>
                </div>

                <nav className="flex-1 px-4 py-8 space-y-2 z-10 overflow-y-auto">
                    {navItems.map((item, index) => {
                        if (item.type === 'header') {
                            return (
                                <div key={index} className="px-4 pt-6 pb-2">
                                    <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">{item.label}</p>
                                </div>
                            );
                        }
                        return (
                            <Link
                                key={item.path}
                                to={item.path}
                                className={`flex items-center gap-4 px-6 py-3 rounded-xl transition-all duration-300 group ${location.pathname === item.path
                                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/30 translate-x-1'
                                    : 'text-slate-400 hover:bg-slate-800 hover:text-white hover:translate-x-1'
                                    }`}
                            >
                                <span className={`transition-all duration-300 ${location.pathname === item.path ? 'scale-110' : 'group-hover:scale-110'}`}>
                                    {item.icon}
                                </span>
                                <span className="font-medium text-sm">{item.label}</span>
                            </Link>
                        );
                    })}
                </nav>

                <div className="p-6 border-t border-slate-700/50 bg-slate-800/30 z-10 backdrop-blur-sm">
                    <Link to="/profile" className="flex items-center gap-3 mb-4 px-2 hover:bg-white/5 p-2 rounded-lg transition-colors cursor-pointer group/profile">
                        <div className="w-10 h-10 rounded-full bg-slate-700 overflow-hidden ring-2 ring-white/10 group-hover/profile:ring-blue-500 transition-all">
                            {/* Use useAuth user here if available, otherwise fallback */}
                            <img
                                src={user?.image || "https://ui-avatars.com/api/?name=" + (user?.name || "Admin+User") + "&background=0D8ABC&color=fff"}
                                alt="Admin"
                                className="w-full h-full object-cover"
                                onError={(e) => { e.target.onerror = null; e.target.src = "https://ui-avatars.com/api/?name=Admin" }}
                            />
                        </div>
                        <div className="overflow-hidden">
                            <p className="text-sm font-semibold text-white truncate group-hover/profile:text-blue-400 transition-colors">{user?.name || 'Admin User'}</p>
                            <p className="text-xs text-slate-400 truncate">{user?.email || 'View Profile'}</p>
                        </div>
                    </Link>
                    <button
                        onClick={logout}
                        className="flex items-center gap-3 px-4 py-3 w-full text-red-400 hover:bg-red-500/10 hover:text-red-300 rounded-xl transition-colors text-sm font-medium group"
                    >
                        <LogOut size={18} className="group-hover:-translate-x-1 transition-transform" />
                        Sign Out
                    </button>
                </div>
            </div>

            {/* Main Content */}
            <div className="flex-1 flex flex-col overflow-hidden">
                <header className="bg-white/80 backdrop-blur-md px-8 py-5 flex justify-between items-center z-10 border-b border-slate-200 sticky top-0">
                    <div>
                        <h2 className="text-2xl font-bold text-slate-800 tracking-tight">
                            {navItems.find(i => i.path === location.pathname)?.label || 'Overview'}
                        </h2>
                        <p className="text-slate-500 text-sm mt-1 font-medium">Manage your automation workflow</p>
                    </div>
                    <div className="flex items-center gap-4">
                        <div className="flex items-center gap-2 px-3 py-1.5 bg-emerald-100/50 text-emerald-700 text-xs font-bold rounded-full border border-emerald-200/50 shadow-sm animate-pulse">
                            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                            System Active
                        </div>
                    </div>
                </header>
                <main className="flex-1 overflow-auto p-8 bg-slate-50/50">
                    <div className="max-w-7xl mx-auto animate-fade-in-up">
                        {children}
                    </div>
                </main>
            </div>
        </div>
    );
};

export default Layout;
