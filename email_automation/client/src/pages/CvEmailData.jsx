import { useState, useEffect } from 'react';
import axios from '../api/axios';
import { Mail, Search, Clock, CheckCircle, XCircle, Trash2, RefreshCw, Upload, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useToast } from '../context/ToastContext';
import ConfirmDialog from '../components/ConfirmDialog';

const CvEmailData = () => {
    const [logs, setLogs] = useState([]);
    const [filter, setFilter] = useState('');
    const [selectedLogs, setSelectedLogs] = useState([]);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [savedSenders, setSavedSenders] = useState(new Set());
    const [resendingLog, setResendingLog] = useState(null);
    const [showResendModal, setShowResendModal] = useState(false);
    const [resendData, setResendData] = useState({ cv: null, message: '' });
    const [isResending, setIsResending] = useState(false);

    const { addToast } = useToast();

    const fetchData = async () => {
        try {
            const res = await axios.get('/cv/email-logs');
            const data = Array.isArray(res.data) ? res.data : [];
            setLogs(data);

            // Extract unique senders and check which have saved credentials
            const uniqueSenders = [...new Set(data.map(log => log.sender))];
            const sendersWithCreds = new Set();

            for (const sender of uniqueSenders) {
                try {
                    const profileRes = await axios.get(`/cv/sender-profile?email=${sender}`);
                    if (profileRes.data && profileRes.data.appPassword) {
                        sendersWithCreds.add(sender.toLowerCase());
                    }
                } catch (err) {
                    // No profile found, skip
                }
            }

            setSavedSenders(sendersWithCreds);
        } catch (error) {
            console.error("Failed to fetch logs", error);
        }
    };

    useEffect(() => {
        fetchData();
        const interval = setInterval(fetchData, 30000);
        return () => clearInterval(interval);
    }, []);

    const filteredLogs = (Array.isArray(logs) ? logs : []).filter(log =>
        (log.recipient || '').toLowerCase().includes(filter.toLowerCase()) ||
        (log.subject || '').toLowerCase().includes(filter.toLowerCase())
    );

    const handleSelectAll = (e) => {
        if (e.target.checked) {
            setSelectedLogs(filteredLogs.map(log => log._id));
        } else {
            setSelectedLogs([]);
        }
    };

    const handleSelectOne = (id) => {
        if (selectedLogs.includes(id)) {
            setSelectedLogs(selectedLogs.filter(logId => logId !== id));
        } else {
            setSelectedLogs([...selectedLogs, id]);
        }
    };

    const handleDeleteSingle = (id) => {
        setDeleteTarget({ type: 'single', id });
        setShowDeleteConfirm(true);
    };

    const handleDeleteMultiple = () => {
        if (selectedLogs.length === 0) return addToast('No logs selected', 'error');
        setDeleteTarget({ type: 'multiple', ids: selectedLogs });
        setShowDeleteConfirm(true);
    };

    const confirmDelete = async () => {
        try {
            if (deleteTarget.type === 'single') {
                await axios.delete(`/cv/email-logs/${deleteTarget.id}`);
                addToast('Log deleted successfully', 'success');
            } else {
                await axios.post('/cv/email-logs/delete-multiple', { ids: deleteTarget.ids });
                addToast(`${deleteTarget.ids.length} logs deleted`, 'success');
                setSelectedLogs([]);
            }
            fetchData();
            window.scrollTo({ top: 0, behavior: 'smooth' });
        } catch (error) {
            addToast('Failed to delete', 'error');
        } finally {
            setShowDeleteConfirm(false);
            setDeleteTarget(null);
        }
    };

    const openResendModal = (log) => {
        setResendingLog(log);
        setResendData({ cv: null, message: '' });
        setShowResendModal(true);
    };

    const handleResend = async () => {
        if (!resendingLog) return;

        setIsResending(true);
        try {
            const formData = new FormData();
            if (resendData.cv) {
                formData.append('cv', resendData.cv);
            }
            if (resendData.message) {
                formData.append('customMessage', resendData.message);
            }

            const res = await axios.post(`/cv/email-logs/${resendingLog._id}/resend`, formData);
            if (res.data.success) {
                addToast('Email resent successfully!', 'success');
                setShowResendModal(false);
                setResendingLog(null);
                fetchData();
            } else {
                addToast('Failed to resend email', 'error');
            }
        } catch (error) {
            addToast(error.response?.data?.message || 'Failed to resend', 'error');
        } finally {
            setIsResending(false);
        }
    };

    return (
        <div className="space-y-8">
            <div className="flex flex-col md:flex-row justify-between items-center gap-4 bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                <div className="flex items-center gap-3">
                    <div className="bg-blue-100 p-2 rounded-lg text-blue-600">
                        <Clock size={24} />
                    </div>
                    <div>
                        <h3 className="text-xl font-bold text-slate-800">Email Send History</h3>
                        <p className="text-xs text-slate-500">Log of direct email blasts</p>
                    </div>
                </div>

                <div className="flex items-center gap-3 w-full md:w-auto">
                    {selectedLogs.length > 0 && (
                        <button
                            onClick={handleDeleteMultiple}
                            className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg text-sm font-semibold flex items-center gap-2 transition-colors"
                        >
                            <Trash2 size={16} />
                            Delete ({selectedLogs.length})
                        </button>
                    )}

                    <div className="relative flex-1 md:w-80">
                        <Search className="absolute left-4 top-3 text-slate-400" size={18} />
                        <input
                            type="text"
                            placeholder="Search logs..."
                            className="w-full pl-11 pr-4 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
                            value={filter}
                            onChange={(e) => setFilter(e.target.value)}
                        />
                    </div>
                </div>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead>
                            <tr className="bg-slate-50 border-b border-slate-200">
                                <th className="px-6 py-4">
                                    <input
                                        type="checkbox"
                                        checked={selectedLogs.length === filteredLogs.length && filteredLogs.length > 0}
                                        onChange={handleSelectAll}
                                        className="rounded text-blue-600 focus:ring-blue-500"
                                    />
                                </th>
                                <th className="px-6 py-4 text-sm font-bold text-slate-600 uppercase">Qty</th>
                                <th className="px-6 py-4 text-sm font-bold text-slate-600 uppercase">Time</th>
                                <th className="px-6 py-4 text-sm font-bold text-slate-600 uppercase">Recipient</th>
                                <th className="px-6 py-4 text-sm font-bold text-slate-600 uppercase">Subject</th>
                                <th className="px-6 py-4 text-sm font-bold text-slate-600 uppercase">Sender</th>
                                <th className="px-6 py-4 text-sm font-bold text-slate-600 uppercase">Status</th>
                                <th className="px-6 py-4 text-sm font-bold text-slate-600 uppercase">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            <AnimatePresence>
                                {(Array.isArray(filteredLogs) ? filteredLogs : []).map((log) => (
                                    <motion.tr
                                        key={log._id}
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: 1 }}
                                        exit={{ opacity: 0 }}
                                        className="hover:bg-blue-50/50 transition-colors"
                                    >
                                        <td className="px-6 py-4">
                                            <input
                                                type="checkbox"
                                                checked={selectedLogs.includes(log._id)}
                                                onChange={() => handleSelectOne(log._id)}
                                                className="rounded text-blue-600 focus:ring-blue-500"
                                            />
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded-full text-xs font-bold">
                                                {log.quantity || 1}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-slate-500 text-sm">
                                            {new Date(log.sentAt).toLocaleString()}
                                        </td>
                                        <td className="px-6 py-4 font-mono text-sm font-semibold text-slate-700">
                                            {log.recipient}
                                        </td>
                                        <td className="px-6 py-4 text-slate-600 text-sm">
                                            {log.subject}
                                        </td>
                                        <td className="px-6 py-4 text-slate-500 text-xs">
                                            {log.sender}
                                        </td>
                                        <td className="px-6 py-4">
                                            {log.status === 'sent' ? (
                                                <span className="flex items-center gap-1 text-green-600 text-xs font-bold uppercase">
                                                    <CheckCircle size={14} /> Sent
                                                </span>
                                            ) : (
                                                <span className="flex items-center gap-1 text-red-600 text-xs font-bold uppercase" title={log.error}>
                                                    <XCircle size={14} /> Failed
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-2">
                                                {savedSenders.has(log.sender.toLowerCase()) && (
                                                    <button
                                                        onClick={() => openResendModal(log)}
                                                        disabled={isResending && resendingLog?._id === log._id}
                                                        className="p-1.5 text-blue-600 hover:bg-blue-100 rounded-lg transition-colors disabled:opacity-50"
                                                        title="Resend (credentials saved)"
                                                    >
                                                        <RefreshCw
                                                            size={16}
                                                            className={isResending && resendingLog?._id === log._id ? 'animate-spin' : ''}
                                                        />
                                                    </button>
                                                )}
                                                <button
                                                    onClick={() => handleDeleteSingle(log._id)}
                                                    className="p-1.5 text-red-600 hover:bg-red-100 rounded-lg transition-colors"
                                                    title="Delete"
                                                >
                                                    <Trash2 size={16} />
                                                </button>
                                            </div>
                                        </td>
                                    </motion.tr>
                                ))}
                            </AnimatePresence>
                            {filteredLogs.length === 0 && (
                                <tr>
                                    <td colSpan="8" className="text-center py-12 text-slate-400">No logs found.</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Resend Modal */}
            {showResendModal && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <motion.div
                        initial={{ scale: 0.9, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6"
                    >
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="text-xl font-bold text-slate-800">Resend Email</h3>
                            <button
                                onClick={() => setShowResendModal(false)}
                                className="p-1 hover:bg-slate-100 rounded-lg transition-colors"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <div className="space-y-4">
                            <div>
                                <p className="text-sm text-slate-600 mb-2">To: <span className="font-mono font-bold">{resendingLog?.recipient}</span></p>
                                <p className="text-sm text-slate-600">Subject: <span className="font-semibold">{resendingLog?.subject}</span></p>
                            </div>

                            <div className="space-y-2">
                                <label className="text-sm font-semibold text-slate-600">Attach CV (Optional)</label>
                                <div className="border-2 border-dashed border-slate-300 rounded-xl p-4 text-center hover:border-blue-500 hover:bg-blue-50 transition-all cursor-pointer relative">
                                    <input
                                        type="file"
                                        onChange={(e) => setResendData({ ...resendData, cv: e.target.files[0] })}
                                        className="absolute inset-0 opacity-0 cursor-pointer"
                                    />
                                    <div className="flex flex-col items-center gap-2 pointer-events-none">
                                        <Upload className="text-blue-500" size={20} />
                                        <span className="text-sm font-medium text-slate-600">
                                            {resendData.cv ? resendData.cv.name : 'Click to Upload CV'}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <label className="text-sm font-semibold text-slate-600">Custom Message (Optional)</label>
                                <textarea
                                    className="w-full border border-slate-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all resize-none"
                                    rows="4"
                                    placeholder="Add a custom reminder message..."
                                    value={resendData.message}
                                    onChange={(e) => setResendData({ ...resendData, message: e.target.value })}
                                />
                            </div>

                            <div className="flex gap-3">
                                <button
                                    onClick={() => setShowResendModal(false)}
                                    disabled={isResending}
                                    className="flex-1 px-4 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition-colors disabled:opacity-50"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={handleResend}
                                    disabled={isResending}
                                    className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
                                >
                                    <RefreshCw size={16} className={isResending ? 'animate-spin' : ''} />
                                    {isResending ? 'Resending...' : 'Resend'}
                                </button>
                            </div>
                        </div>
                    </motion.div>
                </div>
            )}

            <ConfirmDialog
                isOpen={showDeleteConfirm}
                onClose={() => setShowDeleteConfirm(false)}
                onConfirm={confirmDelete}
                title="Delete Logs"
                message={
                    deleteTarget?.type === 'single'
                        ? 'Are you sure you want to delete this log?'
                        : `Are you sure you want to delete ${deleteTarget?.ids?.length} logs?`
                }
            />
        </div>
    );
};

export default CvEmailData;
