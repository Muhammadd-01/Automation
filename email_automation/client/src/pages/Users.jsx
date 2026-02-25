import { useState, useEffect } from 'react';
import axios from '../api/axios';
import { Upload, UserPlus, Search, Briefcase, Trash2, Send, X, FileText, Clock } from 'lucide-react';
import { useToast } from '../context/ToastContext';
import { motion, AnimatePresence } from 'framer-motion';
import ConfirmDialog from '../components/ConfirmDialog';
import { RefreshCw } from "lucide-react";

const Users = () => {
    const [users, setUsers] = useState([]);
    const [formData, setFormData] = useState({ name: '', email: '', category: 'web_application', businessName: '' });
    const [file, setFile] = useState(null);
    const [loading, setLoading] = useState(false);
    const [uploadCategory, setUploadCategory] = useState('general_services'); // Default for bulk upload
    const [filter, setFilter] = useState('');
    const [selectedCategoryFilter, setSelectedCategoryFilter] = useState('all');
    const [isSearching, setIsSearching] = useState(false);

    // Bulk selection state
    const [selectedIds, setSelectedIds] = useState([]);

    // Bulk delete confirmation dialog state
    const [bulkDeleteConfirm, setBulkDeleteConfirm] = useState({ isOpen: false });
    const [isRefreshing, setIsRefreshing] = useState(false);

    // Toast
    const { addToast } = useToast();

    // Modal State
    const [resendModal, setResendModal] = useState({ show: false, user: null, category: '' });
    const [sending, setSending] = useState(false);

    const [categories, setCategories] = useState([]);

    const fetchData = async () => {
        try {
            const [usersRes, campaignsRes] = await Promise.all([
                axios.get('/users'),
                axios.get('/campaigns')
            ]);

            setUsers(Array.isArray(usersRes.data) ? usersRes.data : []);

            // Extract unique categories from campaigns
            const campaigns = Array.isArray(campaignsRes.data) ? campaignsRes.data : [];
            const uniqueCats = [...new Set(campaigns.map(c => c.category))];
            const formattedCats = uniqueCats.map(cat => ({
                id: cat,
                label: cat.split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')
            }));

            // Add 'general_services' if not present (fallback)
            if (!uniqueCats.includes('general_services')) {
                formattedCats.push({ id: 'general_services', label: 'General Services' });
            }

            setCategories(formattedCats);

            // Fix default selection to match valid category
            if (formattedCats.length > 0) {
                const defaultCat = formattedCats[0].id;
                setFormData(prev => ({ ...prev, category: defaultCat }));
                setUploadCategory(defaultCat);
            }
        } catch (error) {
            console.error("Failed to fetch data", error);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    useEffect(() => {
        setIsSearching(true);
        const timer = setTimeout(() => {
            setIsSearching(false);
        }, 600); // 600ms buffer
        return () => clearTimeout(timer);
    }, [filter, selectedCategoryFilter]);

    // Bulk Selection Logic
    const handleSelectAll = (e) => {
        if (e.target.checked) {
            setSelectedIds(filteredUsers.map(u => u._id));
        } else {
            setSelectedIds([]);
        }
    };

    const handleSelectOne = (id) => {
        if (selectedIds.includes(id)) {
            setSelectedIds(selectedIds.filter(sId => sId !== id));
        } else {
            setSelectedIds([...selectedIds, id]);
        }
    };

    const handleBulkDelete = async () => {
        setIsRefreshing(true);
        try {
            await axios.post('/users/bulk-delete', { ids: selectedIds });
            addToast(`Deleted ${selectedIds.length} users successfully`, 'success');
            setSelectedIds([]);
            await fetchData();
        } catch (error) {
            addToast('Failed to delete users', 'error');
        } finally {
            setIsRefreshing(false);
            setBulkDeleteConfirm({ isOpen: false });
        }
    };

    const openBulkDeleteConfirm = () => {
        setBulkDeleteConfirm({ isOpen: true });
    };

    const handleAddUser = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            await axios.post('/users', formData);
            setFormData({ name: '', email: '', category: 'web_application', businessName: '' });
            fetchData();
            addToast('User added and email sequence started!', 'success');
        } catch (error) {
            addToast(error.response?.data?.message || 'Error adding user', 'error');
        } finally {
            setLoading(false);
        }
    };

    const handleFileUpload = async (e) => {
        e.preventDefault();
        if (!file) return;

        const data = new FormData();
        data.append('file', file);
        data.append('defaultCategory', uploadCategory); // Send the selected category for bulk upload

        try {
            setLoading(true);
            const res = await axios.post('/users/upload', data);
            addToast(res.data.message, 'success');
            fetchData();
            setFile(null);
            document.getElementById('csvUpload').value = '';
        } catch (error) {
            addToast('Error processing file upload', 'error');
        } finally {
            setLoading(false);
        }
    };

    const [confirmDialog, setConfirmDialog] = useState({
        isOpen: false,
        data: null,
        title: '',
        message: '',
        type: 'info'
    });

    const handleDeleteUser = async () => {
        if (!confirmDialog.data) return;
        const id = confirmDialog.data;

        try {
            await axios.delete(`/users/${id}`);
            fetchData();
            addToast('User deleted successfully', 'info');
            setConfirmDialog({ isOpen: false, data: null });
        } catch (error) {
            addToast('Failed to delete user', 'error');
        }
    };

    const confirmDelete = (id) => {
        setConfirmDialog({
            isOpen: true,
            data: id,
            title: 'Delete User?',
            message: 'This will permanently remove the user and their history. This action cannot be undone.',
            type: 'danger'
        });
    };

    const openResendModal = (user) => {
        setResendModal({ show: true, user, category: user.category });
    };

    const handleResend = async () => {
        if (!resendModal.user) return;
        setSending(true);
        try {
            await axios.post('/users/resend', {
                userId: resendModal.user._id,
                category: resendModal.category
            });
            addToast(`Email resent to ${resendModal.user.email}`, 'success');
            setResendModal({ show: false, user: null, category: '' });
            // Refresh to update the "Sent Services" list
            fetchData();
        } catch (error) {
            addToast(error.response?.data?.message || 'Failed to resend email', 'error');
        } finally {
            setSending(false);
        }
    };

    const filteredUsers = (Array.isArray(users) ? users : []).filter(user => {
        const matchesSearch = (user.name || '').toLowerCase().includes(filter.toLowerCase()) ||
            (user.email || '').toLowerCase().includes(filter.toLowerCase());

        const matchesCategory = selectedCategoryFilter === 'all' ||
            (user.sentServices && user.sentServices.includes(selectedCategoryFilter)) ||
            user.category === selectedCategoryFilter;

        return matchesSearch && matchesCategory;
    });

    return (
        <div className="space-y-8 relative">
            <ConfirmDialog
                isOpen={confirmDialog.isOpen}
                onClose={() => setConfirmDialog({ ...confirmDialog, isOpen: false })}
                onConfirm={handleDeleteUser}
                title={confirmDialog.title}
                message={confirmDialog.message}
                type={confirmDialog.type}
            />

            {/* Bulk Delete Confirmation Dialog */}
            <ConfirmDialog
                isOpen={bulkDeleteConfirm.isOpen}
                onClose={() => setBulkDeleteConfirm({ isOpen: false })}
                onConfirm={handleBulkDelete}
                title="Delete Selected Users?"
                message={`You are about to permanently delete ${selectedIds.length} users and their history. This action cannot be undone.`}
                type="danger"
            />

            {/* Resend Modal */}
            {resendModal.show && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 animate-fade-in-up border border-slate-200">
                        <div className="flex justify-between items-center mb-6">
                            <h3 className="text-xl font-bold text-slate-800">Resend Campaign</h3>
                            <button onClick={() => setResendModal({ show: false, user: null, category: '' })} className="text-slate-400 hover:text-slate-600">
                                <X size={24} />
                            </button>
                        </div>

                        <div className="space-y-4">
                            <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                                <p className="text-sm text-slate-500 font-semibold uppercase tracking-wider">Target User</p>
                                <p className="text-slate-800 font-bold text-lg">{resendModal.user?.name}</p>
                                <p className="text-blue-600 text-sm">{resendModal.user?.email}</p>
                            </div>

                            <div className="space-y-2">
                                <label className="text-sm font-semibold text-slate-600">Select Campaign Template</label>
                                <select
                                    className="w-full border border-slate-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all bg-white"
                                    value={resendModal.category}
                                    onChange={(e) => setResendModal({ ...resendModal, category: e.target.value })}
                                >
                                    {categories.map(cat => (
                                        <option key={cat.id} value={cat.id}>{cat.label}</option>
                                    ))}
                                </select>
                            </div>

                            <button
                                onClick={handleResend}
                                disabled={sending}
                                className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white font-bold py-3.5 rounded-xl transition-all shadow-lg shadow-blue-500/20 flex items-center justify-center gap-2 mt-4"
                            >
                                {sending ? 'Sending...' : <><Send size={18} /> Send Application Email</>}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
                {/* Add Single User */}
                <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100 hover:shadow-md transition-shadow">
                    <div className="flex items-center gap-3 mb-6 border-b pb-4 border-slate-100">
                        <div className="bg-blue-100 p-2 rounded-lg text-blue-600">
                            <UserPlus size={24} />
                        </div>
                        <h3 className="text-xl font-bold text-slate-800">Add New User</h3>
                    </div>

                    <form onSubmit={handleAddUser} className="space-y-5">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            <div className="space-y-2">
                                <label className="text-sm font-semibold text-slate-600">Full Name</label>
                                <input
                                    type="text"
                                    className="w-full border border-slate-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
                                    placeholder="John Doe"
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                    required
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-semibold text-slate-600">Email Address</label>
                                <input
                                    type="email"
                                    className="w-full border border-slate-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
                                    placeholder="john@example.com"
                                    value={formData.email}
                                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                    required
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-semibold text-slate-600">Business Name (Optional)</label>
                            <div className="relative">
                                <Briefcase className="absolute left-4 top-3.5 text-slate-400" size={18} />
                                <input
                                    type="text"
                                    className="w-full border border-slate-200 rounded-xl pl-11 pr-4 py-3 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
                                    placeholder="Acme Corp"
                                    value={formData.businessName}
                                    onChange={(e) => setFormData({ ...formData, businessName: e.target.value })}
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-semibold text-slate-600">Category</label>
                            <select
                                className="w-full border border-slate-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all bg-white"
                                value={formData.category}
                                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                            >
                                {categories.map(cat => (
                                    <option key={cat.id} value={cat.id}>{cat.label}</option>
                                ))}
                            </select>
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-bold py-3.5 rounded-xl transition-all shadow-lg shadow-blue-500/20 mt-2 flex justify-center items-center gap-2"
                        >
                            {loading ? (
                                <>
                                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                    Processing...
                                </>
                            ) : 'Add User & Start Automation'}
                        </button>
                    </form>
                </div>

                {/* Bulk Upload */}
                <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100 hover:shadow-md transition-shadow">
                    <div className="flex items-center gap-3 mb-6 border-b pb-4 border-slate-100">
                        <div className="bg-purple-100 p-2 rounded-lg text-purple-600">
                            <Upload size={24} />
                        </div>
                        <h3 className="text-xl font-bold text-slate-800">Bulk User Import</h3>
                    </div>

                    <form onSubmit={handleFileUpload} className="space-y-6">
                        <div className="space-y-2">
                            <label className="text-sm font-semibold text-slate-600">Target Category for Batch</label>
                            <select
                                className="w-full border border-slate-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 outline-none transition-all bg-white"
                                value={uploadCategory}
                                onChange={(e) => setUploadCategory(e.target.value)}
                            >
                                {categories.map(cat => (
                                    <option key={cat.id} value={cat.id}>{cat.label}</option>
                                ))}
                            </select>
                            <p className="text-xs text-slate-400">If CSV doesn't specify a category, this will be used.</p>
                        </div>

                        <div className="border-2 border-dashed border-slate-300 rounded-2xl p-8 text-center hover:border-purple-400 hover:bg-purple-50 transition-all cursor-pointer group">
                            <input
                                type="file"
                                accept=".csv,.xlsx,.xls,.txt"
                                onChange={(e) => setFile(e.target.files[0])}
                                className="hidden"
                                id="csvUpload"
                            />
                            <label htmlFor="csvUpload" className="cursor-pointer w-full h-full block">
                                <div className="bg-purple-100 w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-3 group-hover:scale-110 transition-transform">
                                    <FileText className="text-purple-600" size={28} />
                                </div>
                                <span className="text-slate-600 font-medium text-lg block mb-1">
                                    {file ? file.name : 'Select File (CSV, Excel, TXT)'}
                                </span>
                                <span className="text-sm text-slate-400">Supports CSV, Excel (.xlsx, .xls), TXT</span>
                            </label>
                        </div>

                        <div className="text-sm text-slate-500 bg-slate-50 p-4 rounded-xl border border-slate-100">
                            <strong>📋 Supported Columns:</strong> <code className="bg-slate-200 px-1 py-0.5 rounded text-slate-700">email, name, businessName</code><br />
                            <span className="text-xs mt-1 block opacity-75">Order doesn't matter if headers match. Category column optional.</span>
                        </div>

                        <button
                            type="submit"
                            disabled={!file || loading}
                            className="w-full bg-purple-600 hover:bg-purple-700 disabled:bg-slate-300 text-white font-bold py-3.5 rounded-xl transition-all shadow-lg shadow-blue-500/20"
                        >
                            {loading ? 'Processing & Sending...' : `Start Automation for ${file ? 'Selected File' : 'List'}`}
                        </button>
                    </form>
                </div>
            </div>

            {/* User List */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
                <div className="p-8 border-b border-slate-100 flex flex-col md:flex-row justify-between items-center gap-4">
                    <div className="flex items-center gap-4">
                        <h3 className="text-xl font-bold text-slate-800">Registered Users</h3>
                        {selectedIds.length > 0 && (
                            <button
                                onClick={openBulkDeleteConfirm}
                                className="bg-red-100 text-red-600 px-3 py-1 rounded-lg text-sm font-bold flex items-center gap-2 hover:bg-red-200 transition-colors"
                            >
                                <Trash2 size={16} /> Delete {selectedIds.length} Selected
                            </button>
                        )}
                    </div>

                    <div className="flex flex-col md:flex-row gap-4 w-full md:w-auto">
                        <div className="relative min-w-[200px]">
                            <select
                                className="w-full pl-4 pr-10 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all bg-white appearance-none cursor-pointer"
                                value={selectedCategoryFilter}
                                onChange={(e) => setSelectedCategoryFilter(e.target.value)}
                            >
                                <option value="all">All Services</option>
                                {categories.map(cat => (
                                    <option key={cat.id} value={cat.id}>{cat.label}</option>
                                ))}
                            </select>
                            <div className="absolute right-3 top-3.5 pointer-events-none text-slate-400">
                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9l6 6 6-6" /></svg>
                            </div>
                        </div>

                        <div className="relative w-full md:w-80">
                            <Search className="absolute left-4 top-3 text-slate-400" size={18} />
                            <input
                                type="text"
                                placeholder="Search by name or email..."
                                className="w-full pl-11 pr-4 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
                                value={filter}
                                onChange={(e) => setFilter(e.target.value)}
                            />
                        </div>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead>
                            <tr className="bg-slate-50 border-b border-slate-200">
                                <th className="px-6 py-4 w-12">
                                    <input
                                        type="checkbox"
                                        className="w-5 h-5 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer accent-blue-600"
                                        onChange={handleSelectAll}
                                        checked={filteredUsers?.length > 0 && selectedIds.length === filteredUsers.length}
                                    />
                                </th>
                                <th className="px-6 py-4 text-sm font-bold text-slate-600 uppercase tracking-wider">Name</th>
                                <th className="px-6 py-4 text-sm font-bold text-slate-600 uppercase tracking-wider">Email</th>
                                <th className="px-6 py-4 text-sm font-bold text-slate-600 uppercase tracking-wider">Business</th>
                                <th className="px-6 py-4 text-sm font-bold text-slate-600 uppercase tracking-wider">Active Services</th>
                                <th className="px-6 py-4 text-sm font-bold text-slate-600 uppercase tracking-wider">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 relative">
                            {(isSearching || isRefreshing) ? (
                                <tr>
                                    <td colSpan="6" className="py-20 text-center">
                                        <div className="flex flex-col items-center gap-3">
                                            <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                                            <p className="text-slate-500 font-medium">{isRefreshing ? 'Refreshing...' : 'Searching...'}</p>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                <AnimatePresence mode='popLayout'>
                                    {filteredUsers.map((user) => (
                                        <motion.tr
                                            key={user._id}
                                            layout
                                            initial={{ opacity: 0, y: 20 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            exit={{ opacity: 0, scale: 0.95 }}
                                            transition={{ duration: 0.2 }}
                                            className={`hover:bg-blue-50/50 transition-colors ${selectedIds.includes(user._id) ? 'bg-blue-50' : ''}`}
                                        >
                                            <td className="px-6 py-4">
                                                <input
                                                    type="checkbox"
                                                    className="w-5 h-5 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer accent-blue-600"
                                                    checked={selectedIds.includes(user._id)}
                                                    onChange={() => handleSelectOne(user._id)}
                                                />
                                            </td>
                                            <td className="px-6 py-4 font-semibold text-slate-800 flex items-center gap-2">
                                                {user.name}
                                                {user.inRetryLoop && (
                                                    <span className="bg-blue-50 text-blue-600 text-[10px] font-bold px-2 py-0.5 rounded flex items-center gap-1 animate-pulse border border-blue-100">
                                                        <RefreshCw size={10} className="animate-spin" /> FOLLOWING UP
                                                    </span>
                                                )}
                                            </td>
                                            <td className="px-6 py-4 text-slate-600">{user.email}</td>
                                            <td className="px-6 py-4 text-slate-600">
                                                {user.businessName ? (
                                                    <span className="flex items-center gap-2">
                                                        <Briefcase size={14} className="text-slate-400" /> {user.businessName}
                                                    </span>
                                                ) : (
                                                    <span className="text-slate-400 italic text-sm">-</span>
                                                )}
                                            </td>
                                            <td className="px-6 py-4">
                                                {/* Status Logic based on historyDetails */}
                                                {user.historyDetails && user.historyDetails.length > 0 && user.historyDetails[0].status === 'pending' ? (
                                                    <div className="flex flex-col gap-1">
                                                        <span className="flex items-center gap-1 bg-orange-100 text-orange-700 text-xs font-bold px-3 py-1.5 rounded-full border border-orange-200">
                                                            <Clock size={12} /> Scheduled
                                                        </span>
                                                        {user.historyDetails[0].date && (
                                                            <span className="text-[10px] text-slate-500 font-medium ml-1">
                                                                📅 {new Date(user.historyDetails[0].date).toLocaleString('en-US', {
                                                                    month: 'short',
                                                                    day: 'numeric',
                                                                    hour: 'numeric',
                                                                    minute: '2-digit',
                                                                    hour12: true
                                                                })}
                                                            </span>
                                                        )}
                                                    </div>
                                                ) : (
                                                    <div className="flex flex-wrap gap-2">
                                                        {user.sentServices && user.sentServices.length > 0 ? (
                                                            user.sentServices?.map((srv, idx) => (
                                                                <span key={idx} className="bg-blue-100 text-blue-700 text-xs font-bold px-3 py-1.5 rounded-full capitalize">
                                                                    {srv.replace('_', ' ')}
                                                                </span>
                                                            ))
                                                        ) : (
                                                            <span className="bg-slate-100 text-slate-500 text-xs font-bold px-3 py-1.5 rounded-full capitalize">
                                                                {user.category.replace('_', ' ')}
                                                            </span>
                                                        )}
                                                    </div>
                                                )}
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-2">
                                                    <button
                                                        onClick={() => openResendModal(user)}
                                                        className="p-2 text-blue-600 hover:bg-blue-100 rounded-lg transition-colors"
                                                        title="Resend Email"
                                                    >
                                                        <Send size={18} />
                                                    </button>
                                                    <button
                                                        onClick={() => confirmDelete(user._id)}
                                                        className="p-2 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                                        title="Delete User"
                                                    >
                                                        <Trash2 size={18} />
                                                    </button>
                                                </div>
                                            </td>
                                        </motion.tr>
                                    ))}
                                </AnimatePresence>
                            )}

                            {!isSearching && filteredUsers?.length === 0 && (
                                <tr>
                                    <td colSpan="6" className="text-center py-12 text-slate-400">
                                        No users found matching your search.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default Users;
