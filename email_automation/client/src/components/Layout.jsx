import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LayoutDashboard, Users, Mail, LogOut, Shield, Database, Edit, MessageCircle, Instagram, Settings as SettingsIcon, BarChart3, FlaskConical, Sparkles, Bot, Search, Briefcase, X, Menu } from 'lucide-react';
import { useMemo, useState, useEffect } from 'react';

const Layout = ({ children }) => {
    const { user, logout } = useAuth();
    const location = useLocation();
    const [sidebarOpen, setSidebarOpen] = useState(window.innerWidth >= 1024);

    // Close sidebar on route change (mobile only)
    useEffect(() => {
        if (window.innerWidth < 1024) {
            setSidebarOpen(false);
        }
    }, [location.pathname]);

    // Update sidebar state on resize
    useEffect(() => {
        const handleResize = () => {
            if (window.innerWidth >= 1024) {
                setSidebarOpen(true);
            } else {
                setSidebarOpen(false);
            }
        };
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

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

    const SidebarContent = () => (
        <>
            {/* Decorative background */}
            <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 z-0"></div>

            {/* Header / Logo */}
            <div className="p-6 z-10 border-b border-slate-700/50 flex flex-col items-center text-center relative">
                {/* Close button — visible on mobile/tablet */}
                <button
                    onClick={() => setSidebarOpen(false)}
                    className="absolute top-4 right-4 lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-700 transition-colors"
                    aria-label="Close sidebar"
                >
                    <X size={20} />
                </button>

                <div className="w-14 h-14 mb-3 rounded-xl overflow-hidden shadow-lg shadow-blue-500/20 ring-2 ring-white/10">
                    <img src="/logo.jpg" alt="Nexovate Logo" className="w-full h-full object-cover" />
                </div>
                <h1 className="text-xl font-bold bg-gradient-to-r from-blue-400 to-indigo-400 bg-clip-text text-transparent tracking-tight">
                    Nexovate Digital
                </h1>
                <p className="text-slate-400 text-[9px] mt-1 tracking-[0.1em] uppercase font-semibold">Client Automation System</p>
            </div>

            {/* Nav */}
            <nav className="flex-1 px-3 py-6 space-y-1 z-10 overflow-y-auto relative">
                {navItems.map((item, index) => {
                    if (item.type === 'header') {
                        return (
                            <div key={index} className="px-3 pt-5 pb-1">
                                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{item.label}</p>
                            </div>
                        );
                    }
                    return (
                        <Link
                            key={item.path}
                            to={item.path}
                            className={`flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all duration-300 group ${location.pathname === item.path
                                ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/30 translate-x-1'
                                : 'text-slate-400 hover:bg-slate-800 hover:text-white hover:translate-x-1'
                                }`}
                        >
                            <span className={`transition-all duration-300 flex-shrink-0 ${location.pathname === item.path ? 'scale-110' : 'group-hover:scale-110'}`}>
                                {item.icon}
                            </span>
                            <span className="font-medium text-sm truncate">{item.label}</span>
                        </Link>
                    );
                })}
            </nav>

            {/* Profile + Logout */}
            <div className="p-4 border-t border-slate-700/50 bg-slate-800/30 z-10 backdrop-blur-sm relative">
                <Link to="/profile" className="flex items-center gap-3 mb-3 px-2 py-2 hover:bg-white/5 rounded-lg transition-colors cursor-pointer group/profile">
                    <div className="w-9 h-9 rounded-full bg-slate-700 overflow-hidden ring-2 ring-white/10 group-hover/profile:ring-blue-500 transition-all flex-shrink-0">
                        <img
                            src={user?.image || "https://ui-avatars.com/api/?name=" + (user?.name || "Admin+User") + "&background=0D8ABC&color=fff"}
                            alt="Admin"
                            className="w-full h-full object-cover"
                            onError={(e) => { e.target.onerror = null; e.target.src = "https://ui-avatars.com/api/?name=Admin" }}
                        />
                    </div>
                    <div className="overflow-hidden min-w-0">
                        <p className="text-sm font-semibold text-white truncate group-hover/profile:text-blue-400 transition-colors">{user?.name || 'Admin User'}</p>
                        <p className="text-xs text-slate-400 truncate">{user?.email || 'View Profile'}</p>
                    </div>
                </Link>
                <button
                    onClick={logout}
                    className="flex items-center gap-3 px-4 py-2.5 w-full text-red-400 hover:bg-red-500/10 hover:text-red-300 rounded-xl transition-colors text-sm font-medium group"
                >
                    <LogOut size={18} className="group-hover:-translate-x-1 transition-transform flex-shrink-0" />
                    Sign Out
                </button>
            </div>
        </>
    );

    return (
        <div className="flex h-screen bg-slate-50 font-sans text-slate-900 overflow-hidden">

            {/* ── MOBILE OVERLAY ── */}
            {sidebarOpen && (
                <div
                    className="fixed inset-0 bg-black/60 z-30 lg:hidden"
                    onClick={() => setSidebarOpen(false)}
                    aria-hidden="true"
                />
            )}

            {/* ── SIDEBAR ── */}
            <aside
                className={`
                    fixed inset-y-0 left-0 z-40 w-64 bg-slate-900 text-white flex flex-col shadow-2xl overflow-hidden
                    transform transition-all duration-300 ease-in-out
                    ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
                    lg:static lg:flex-shrink-0
                `}
                style={{ width: sidebarOpen ? '16rem' : '0' }}
            >
                <div className="min-w-[16rem] h-full flex flex-col">
                    <SidebarContent />
                </div>
            </aside>

            {/* ── MAIN CONTENT ── */}
            <div className="flex-1 flex flex-col overflow-hidden min-w-0">

                {/* Header */}
                <header className="bg-white/90 backdrop-blur-md px-4 sm:px-6 md:px-8 py-4 flex justify-between items-center z-20 border-b border-slate-200 sticky top-0 flex-shrink-0">
                    <div className="flex items-center gap-3 min-w-0">
                        {/* Hamburger — mobile/tablet only */}
                        <button
                            onClick={() => setSidebarOpen(!sidebarOpen)}
                            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors flex-shrink-0"
                            aria-label="Toggle sidebar"
                        >
                            <Menu size={22} />
                        </button>
                        <div className="min-w-0">
                            <h2 className="text-lg sm:text-xl md:text-2xl font-bold text-slate-800 tracking-tight truncate">
                                {navItems.find(i => i.path === location.pathname)?.label || 'Overview'}
                            </h2>
                            <p className="text-slate-500 text-xs sm:text-sm mt-0.5 font-medium hidden sm:block">Manage your automation workflow</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2 sm:gap-4 flex-shrink-0">
                        <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-emerald-100/50 text-emerald-700 text-xs font-bold rounded-full border border-emerald-200/50 shadow-sm animate-pulse">
                            <span className="w-2 h-2 rounded-full bg-emerald-500 flex-shrink-0"></span>
                            <span className="hidden sm:inline">System Active</span>
                            <span className="sm:hidden">Live</span>
                        </div>
                    </div>
                </header>

                {/* Page content */}
                <main className="flex-1 overflow-auto p-3 sm:p-5 md:p-8 bg-slate-50/50">
                    <div className="max-w-7xl mx-auto w-full animate-fade-in-up">
                        {children}
                    </div>
                </main>
            </div>
        </div>
    );
};

export default Layout;
