import { useState, useEffect } from 'react';
import axios from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { Shield, Plus, X, Trash2, UserPlus, Phone, Mail } from 'lucide-react';
import { useToast } from '../context/ToastContext';

const AdminManagement = () => {
    const { user } = useAuth();
    const { addToast } = useToast();

    const [admins, setAdmins] = useState([]);
    const [newAdmin, setNewAdmin] = useState({ name: '', email: '', password: '', phone: '', image: '' });
    const [showAddAdmin, setShowAddAdmin] = useState(false);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (user?.role === 'superadmin') {
            fetchAdmins();
        }
    }, [user]);

    const fetchAdmins = async () => {
        try {
            const { data } = await axios.get('/auth/admins');
            setAdmins(data);
        } catch (error) {
            console.error(error);
            addToast('Failed to load admins', 'error');
        }
    };

    const handleAddAdmin = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            await axios.post('/auth/admins', newAdmin);
            addToast('New Admin added successfully', 'success');
            setNewAdmin({ name: '', email: '', password: '', phone: '', image: '' });
            setShowAddAdmin(false);
            fetchAdmins();
        } catch (error) {
            addToast(error.response?.data?.message || 'Failed to add admin', 'error');
        } finally {
            setLoading(false);
        }
    };

    const handleDeleteAdmin = async (id) => {
        if (!confirm('Are you sure you want to remove this admin?')) return;
        try {
            await axios.delete(`/auth/admins/${id}`);
            addToast('Admin removed', 'info');
            fetchAdmins();
        } catch (error) {
            addToast(error.response?.data?.message || 'Failed to delete', 'error');
        }
    };

    if (user?.role !== 'superadmin') {
        return (
            <div className="flex items-center justify-center h-96">
                <p className="text-slate-500 text-lg">You do not have permission to view this page.</p>
            </div>
        );
    }

    return (
        <div className="space-y-8 animate-fade-in-up">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
                        <Shield className="text-purple-600" /> Admin Management
                    </h2>
                    <p className="text-slate-500 mt-1">Manage system access and team members</p>
                </div>
                <button
                    onClick={() => setShowAddAdmin(!showAddAdmin)}
                    className="bg-purple-600 hover:bg-purple-700 text-white px-5 py-2.5 rounded-xl font-bold flex items-center gap-2 transition-all shadow-lg shadow-purple-500/20"
                >
                    {showAddAdmin ? <X size={20} /> : <UserPlus size={20} />}
                    {showAddAdmin ? 'Cancel' : 'Add New Admin'}
                </button>
            </div>

            {/* Add Admin Form */}
            {showAddAdmin && (
                <div className="bg-purple-50 p-8 rounded-2xl border border-purple-100 animate-slide-down shadow-inner">
                    <h4 className="font-bold text-purple-800 mb-6 flex items-center gap-2">
                        <Plus size={18} /> Create New Admin Account
                    </h4>
                    <form onSubmit={handleAddAdmin}>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
                            <div className="space-y-2">
                                <label className="text-sm font-semibold text-purple-700">Full Name</label>
                                <input type="text" placeholder="John Doe" required
                                    className="w-full border border-purple-200 rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-purple-500/50 bg-white"
                                    value={newAdmin.name} onChange={e => setNewAdmin({ ...newAdmin, name: e.target.value })} />
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-semibold text-purple-700">Email Address</label>
                                <input type="email" placeholder="john@company.com" required
                                    className="w-full border border-purple-200 rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-purple-500/50 bg-white"
                                    value={newAdmin.email} onChange={e => setNewAdmin({ ...newAdmin, email: e.target.value })} />
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-semibold text-purple-700">Password</label>
                                <input type="password" placeholder="••••••••" required
                                    className="w-full border border-purple-200 rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-purple-500/50 bg-white"
                                    value={newAdmin.password} onChange={e => setNewAdmin({ ...newAdmin, password: e.target.value })} />
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-semibold text-purple-700">Phone (Optional)</label>
                                <input type="text" placeholder="+1 234..."
                                    className="w-full border border-purple-200 rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-purple-500/50 bg-white"
                                    value={newAdmin.phone} onChange={e => setNewAdmin({ ...newAdmin, phone: e.target.value })} />
                            </div>
                        </div>
                        <div className="mt-6 flex justify-end">
                            <button
                                type="submit"
                                disabled={loading}
                                className="bg-purple-600 text-white font-bold px-8 py-3 rounded-xl hover:bg-purple-700 transition-colors shadow-md shadow-purple-500/10"
                            >
                                {loading ? 'Creating...' : 'Create Account'}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* Admins List */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead>
                            <tr className="bg-slate-50 border-b border-slate-200">
                                <th className="px-8 py-5 text-sm font-bold text-slate-600 uppercase tracking-wider">Admin User</th>
                                <th className="px-8 py-5 text-sm font-bold text-slate-600 uppercase tracking-wider">Contact Info</th>
                                <th className="px-8 py-5 text-sm font-bold text-slate-600 uppercase tracking-wider">Role</th>
                                <th className="px-8 py-5 text-sm font-bold text-slate-600 uppercase tracking-wider">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {(Array.isArray(admins) ? admins : []).map(adm => (
                                <tr key={adm._id} className="hover:bg-slate-50 transition-colors group">
                                    <td className="px-8 py-5">
                                        <div className="flex items-center gap-4">
                                            <div className="w-12 h-12 rounded-full bg-slate-100 overflow-hidden ring-2 ring-white shadow-sm">
                                                <img
                                                    src={adm.image || `https://ui-avatars.com/api/?name=${adm.name}&background=random`}
                                                    alt={adm.name}
                                                    className="w-full h-full object-cover"
                                                    onError={(e) => { e.target.onerror = null; e.target.src = `https://ui-avatars.com/api/?name=${adm.name}` }}
                                                />
                                            </div>
                                            <div>
                                                <span className="font-bold text-slate-800 block text-lg">{adm.name}</span>
                                                <span className="text-xs text-slate-400">ID: ...{adm._id.slice(-6)}</span>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-8 py-5">
                                        <div className="space-y-1">
                                            <div className="flex items-center gap-2 text-slate-600 text-sm">
                                                <Mail size={14} className="text-slate-400" /> {adm.email}
                                            </div>
                                            {adm.phone && (
                                                <div className="flex items-center gap-2 text-slate-600 text-sm">
                                                    <Phone size={14} className="text-slate-400" /> {adm.phone}
                                                </div>
                                            )}
                                        </div>
                                    </td>
                                    <td className="px-8 py-5">
                                        {adm.role === 'superadmin' ? (
                                            <span className="bg-purple-100 text-purple-700 text-xs font-bold px-3 py-1.5 rounded-full inline-flex items-center gap-1 border border-purple-200">
                                                <Shield size={12} /> SUPER ADMIN
                                            </span>
                                        ) : (
                                            <span className="bg-blue-100 text-blue-700 text-xs font-bold px-3 py-1.5 rounded-full inline-flex items-center gap-1 border border-blue-200">
                                                ADMIN
                                            </span>
                                        )}
                                    </td>
                                    <td className="px-8 py-5">
                                        {adm.role !== 'superadmin' && (
                                            <button
                                                onClick={() => handleDeleteAdmin(adm._id)}
                                                className="p-2.5 text-red-500 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors opacity-60 group-hover:opacity-100"
                                                title="Delete Account"
                                            >
                                                <Trash2 size={20} />
                                            </button>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default AdminManagement;
