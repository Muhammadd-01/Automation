import { useState, useEffect } from 'react';
import axios from '../api/axios';
import { Search, Database, FileSpreadsheet, Instagram } from 'lucide-react';
import * as XLSX from 'xlsx';
import { useToast } from '../context/ToastContext';

const InstagramData = () => {
    const [contacts, setContacts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const { addToast } = useToast();

    useEffect(() => {
        fetchContacts();
    }, []);

    const fetchContacts = async () => {
        try {
            const { data } = await axios.get('/instagram/contacts');
            setContacts(Array.isArray(data) ? data : []);
            setLoading(false);
        } catch (error) {
            console.error('Error fetching contacts:', error);
            setContacts([]);
            addToast('Failed to load data', 'error');
            setLoading(false);
        }
    };

    const handleExport = () => {
        const exportData = contacts.map(contact => ({
            'Full Name': contact.name,
            'Username': contact.username,
            'Business Name': contact.businessName || 'N/A',
            'Category': contact.category,
            'History': contact.historyDetails ? contact.historyDetails.map(h => `${h.service} (${new Date(h.date).toLocaleDateString()})`).join('; ') : '',
            'Date Added': contact.formattedDate || 'N/A'
        }));

        const ws = XLSX.utils.json_to_sheet(exportData);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "Instagram Contacts");
        XLSX.writeFile(wb, `Instagram_Contacts_${new Date().toISOString().slice(0, 10)}.xlsx`);
        addToast('Data exported successfully!', 'success');
    };

    const filteredContacts = (Array.isArray(contacts) ? contacts : []).filter(contact =>
        (contact.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (contact.username || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (contact.businessName || '').toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="space-y-6 animate-fade-in-up">
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col md:flex-row justify-between items-center gap-4">
                <div className="flex items-center gap-3">
                    <div className="bg-pink-100 p-3 rounded-xl">
                        <Database className="text-pink-600" size={28} />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold text-slate-800">Instagram Data</h1>
                        <p className="text-slate-500 text-sm">Stored contacts and DM history</p>
                    </div>
                </div>
                <div className="flex gap-3 w-full md:w-auto">
                    <div className="relative flex-1 md:w-64">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                        <input
                            type="text"
                            placeholder="Search contacts..."
                            className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-pink-500/20 outline-none"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                    <button
                        onClick={handleExport}
                        className="flex items-center gap-2 bg-pink-600 hover:bg-pink-700 text-white px-5 py-2 rounded-xl font-semibold transition-all shadow-lg shadow-pink-500/20 active:scale-95"
                    >
                        <FileSpreadsheet size={20} />
                        Export Excel
                    </button>
                </div>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead className="bg-slate-50 border-b border-slate-200">
                            <tr>
                                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Name</th>
                                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Username</th>
                                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Business</th>
                                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Recent Activity</th>
                                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Date Added</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {loading ? (
                                <tr>
                                    <td colSpan="5" className="px-6 py-8 text-center text-slate-500">Loading data...</td>
                                </tr>
                            ) : filteredContacts.length === 0 ? (
                                <tr>
                                    <td colSpan="5" className="px-6 py-8 text-center text-slate-500">No contacts found.</td>
                                </tr>
                            ) : (
                                filteredContacts.map((contact) => (
                                    <tr key={contact._id} className="hover:bg-slate-50/50 transition-colors">
                                        <td className="px-6 py-4 text-sm font-medium text-slate-900">{contact.name}</td>
                                        <td className="px-6 py-4 text-sm text-slate-600 font-medium">@{contact.username}</td>
                                        <td className="px-6 py-4 text-sm text-slate-600">{contact.businessName || '-'}</td>
                                        <td className="px-6 py-4">
                                            <div className="flex flex-col gap-1 max-h-32 overflow-y-auto">
                                                {contact.historyDetails && contact.historyDetails.length > 0 ? (
                                                    contact.historyDetails.slice(0, 5).map((h, i) => (
                                                        <span key={i} className="text-xs text-slate-600 bg-slate-50 px-2 py-1 rounded border border-slate-100 flex justify-between w-full md:w-48">
                                                            <span className="font-semibold capitalize">{h.service.replace(/_/g, ' ')}</span>
                                                            <span className="text-slate-400 ml-2">
                                                                {new Date(h.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                                                            </span>
                                                        </span>
                                                    ))
                                                ) : (
                                                    <span className="text-slate-400 italic text-xs">No activity yet</span>
                                                )}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-sm text-slate-500">
                                            {contact.formattedDate || 'N/A'}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default InstagramData;
