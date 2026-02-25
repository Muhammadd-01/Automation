import { useState, useEffect } from 'react';
import axios from '../api/axios';
import { Download, Search, Database, FileSpreadsheet } from 'lucide-react';
import * as XLSX from 'xlsx';
import { useToast } from '../context/ToastContext';

const StoredData = () => {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const { addToast } = useToast();

    useEffect(() => {
        fetchUsers();
    }, []);

    const fetchUsers = async () => {
        try {
            const { data } = await axios.get('/users');
            setUsers(Array.isArray(data) ? data : []);
            setLoading(false);
        } catch (error) {
            console.error('Error fetching users:', error);
            addToast('Failed to load data', 'error');
            setLoading(false);
        }
    };

    const handleExport = () => {
        const data = Array.isArray(users) ? users : [];
        const exportData = data.map(user => ({
            'Full Name': user.name,
            'Email Address': user.email,
            'Business Name': user.businessName || 'N/A',
            'Primary Category': user.category,
            'All Sent Services': user.sentServices ? user.sentServices.join(', ') : user.category,
            'Date Added': user.formattedDate || 'N/A',
            'Status': 'Active'
        }));

        const ws = XLSX.utils.json_to_sheet(exportData);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "Stored Contacts");
        XLSX.writeFile(wb, `Nexovate_Contacts_${new Date().toISOString().slice(0, 10)}.xlsx`);
        addToast('Data exported successfully!', 'success');
    };

    const filteredUsers = users.filter(user =>
        user.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.businessName?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="space-y-6 animate-fade-in-up">
            {/* Header */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col md:flex-row justify-between items-center gap-4">
                <div className="flex items-center gap-3">
                    <div className="bg-blue-100 p-3 rounded-xl">
                        <Database className="text-blue-600" size={28} />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold text-slate-800">Data Storage</h1>
                        <p className="text-slate-500 text-sm">View and manage your stored contact database</p>
                    </div>
                </div>
                <div className="flex gap-3 w-full md:w-auto">
                    <div className="relative flex-1 md:w-64">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                        <input
                            type="text"
                            placeholder="Search contacts..."
                            className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 outline-none"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                    <button
                        onClick={handleExport}
                        className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white px-5 py-2 rounded-xl font-semibold transition-all shadow-lg shadow-green-500/20 active:scale-95"
                    >
                        <FileSpreadsheet size={20} />
                        Export Excel
                    </button>
                </div>
            </div>

            {/* Data Table */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead className="bg-slate-50 border-b border-slate-200">
                            <tr>
                                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Contact Name</th>
                                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Email</th>
                                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Business</th>
                                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Service History</th>
                                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Date Added</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {loading ? (
                                <tr>
                                    <td colSpan="5" className="px-6 py-8 text-center text-slate-500">Loading data...</td>
                                </tr>
                            ) : filteredUsers?.length === 0 ? (
                                <tr>
                                    <td colSpan="5" className="px-6 py-8 text-center text-slate-500">No contacts found matching your search.</td>
                                </tr>
                            ) : (
                                filteredUsers.map((user) => (
                                    <tr key={user._id} className="hover:bg-slate-50/50 transition-colors">
                                        <td className="px-6 py-4 text-sm font-medium text-slate-900">{user.name}</td>
                                        <td className="px-6 py-4 text-sm text-slate-600 font-mono">{user.email}</td>
                                        <td className="px-6 py-4 text-sm text-slate-600">{user.businessName || '-'}</td>
                                        <td className="px-6 py-4">
                                            <div className="flex flex-col gap-1">
                                                {user.historyDetails && user.historyDetails.length > 0 ? (
                                                    user.historyDetails?.map((h, i) => (
                                                        <span key={i} className="text-xs text-slate-600 bg-slate-50 px-2 py-1 rounded border border-slate-100 flex justify-between w-full md:w-48">
                                                            <span className="font-semibold capitalize">{h.service.replace(/_/g, ' ')}</span>
                                                            <span className="text-slate-400 ml-2">
                                                                {new Date(h.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                                                            </span>
                                                        </span>
                                                    ))
                                                ) : user.sentServices && user.sentServices.length > 0 ? (
                                                    // Fallback for old data without history timestamps
                                                    user.sentServices?.map((srv, i) => (
                                                        <span key={i} className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-50 text-blue-700 capitalize border border-blue-100 w-fit">
                                                            {srv.replace(/_/g, ' ')}
                                                        </span>
                                                    ))
                                                ) : (
                                                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-600 capitalize w-fit">
                                                        {user.category?.replace(/_/g, ' ') || 'General'}
                                                    </span>
                                                )}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-sm text-slate-500">
                                            {user.formattedDate || 'N/A'}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
                <div className="bg-slate-50 px-6 py-4 border-t border-slate-200 text-sm text-slate-500 flex justify-between items-center">
                    <span>Showing {filteredUsers?.length || 0} of {users?.length || 0} contacts</span>
                </div>
            </div>
        </div>
    );
};

export default StoredData;
