import { useState, useEffect } from 'react';
import axios from '../api/axios';
import { MessageCircle, Search, Clock, CheckCircle, XCircle, Trash2, RefreshCw } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useToast } from '../context/ToastContext';
import ConfirmDialog from '../components/ConfirmDialog';

const CvWhatsAppData = () => {
    const [logs, setLogs] = useState([]);
    const [filter, setFilter] = useState('');
    const [selectedLogs, setSelectedLogs] = useState([]);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [isResending, setIsResending] = useState(null);

    const { addToast } = useToast();

    const fetchData = async () => {
        try {
            const res = await axios.get('/cv/whatsapp-logs');
            setLogs(Array.isArray(res.data) ? res.data : []);
        } catch (error) {
            console.error("Failed to fetch logs", error);
        }
    };

    useEffect(() => {
        fetchData();
        const interval = setInterval(fetchData, 10000);
        return () => clearInterval(interval);
    }, []);

    const filteredLogs = logs.filter(log =>
        log.recipient.includes(filter) ||
        (log.messageSnippet && log.messageSnippet.toLowerCase().includes(filter.toLowerCase()))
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
                await axios.delete(`/cv/whatsapp-logs/${deleteTarget.id}`);
                addToast('Log deleted successfully', 'success');
            } else {
                await axios.post('/cv/whatsapp-logs/delete-multiple', { ids: deleteTarget.ids });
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

    const handleResend = async (log) => {
        setIsResending(log._id);
        try {
            addToast('WhatsApp resend coming soon - requires original CV file', 'info');
            // WhatsApp resend is more complex as we need the original CV file
            // This would require storing the CV path in the log or implementing a file management system
        } finally {
            setTimeout(() => setIsResending(null), 1000);
        }
    };

    return (
        <div className="space-y-8">
            <div className="flex flex-col md:flex-row justify-between items-center gap-4 bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                <div className="flex items-center gap-3">
                    <div className="bg-green-100 p-2 rounded-lg text-green-600">
                        <Clock size={24} />
                    </div>
                    <div>
                        <h3 className="text-xl font-bold text-slate-800">WhatsApp Send History</h3>
                        <p className="text-xs text-slate-500">Log of direct WhatsApp blasts</p>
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
                            className="w-full pl-11 pr-4 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-green-500/20 focus:border-green-500 outline-none transition-all"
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
                                        className="rounded text-green-600 focus:ring-green-500"
                                    />
                                </th>
                                <th className="px-6 py-4 text-sm font-bold text-slate-600 uppercase">Time</th>
                                <th className="px-6 py-4 text-sm font-bold text-slate-600 uppercase">Number</th>
                                <th className="px-6 py-4 text-sm font-bold text-slate-600 uppercase">Message Snippet</th>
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
                                        className="hover:bg-green-50/50 transition-colors"
                                    >
                                        <td className="px-6 py-4">
                                            <input
                                                type="checkbox"
                                                checked={selectedLogs.includes(log._id)}
                                                onChange={() => handleSelectOne(log._id)}
                                                className="rounded text-green-600 focus:ring-green-500"
                                            />
                                        </td>
                                        <td className="px-6 py-4 text-slate-500 text-sm">
                                            {new Date(log.sentAt).toLocaleString()}
                                        </td>
                                        <td className="px-6 py-4 font-mono text-sm font-semibold text-slate-700">
                                            {log.recipient}
                                        </td>
                                        <td className="px-6 py-4 text-slate-600 text-sm truncate max-w-xs">
                                            {log.messageSnippet}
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
                                                {log.status === 'failed' && (
                                                    <button
                                                        onClick={() => handleResend(log)}
                                                        disabled={isResending === log._id}
                                                        className="p-1.5 text-green-600 hover:bg-green-100 rounded-lg transition-colors disabled:opacity-50"
                                                        title="Resend"
                                                    >
                                                        <RefreshCw
                                                            size={16}
                                                            className={isResending === log._id ? 'animate-spin' : ''}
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
                                    <td colSpan="6" className="text-center py-12 text-slate-400">No logs found.</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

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

export default CvWhatsAppData;
