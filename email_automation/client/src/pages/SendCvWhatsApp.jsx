import { useState } from 'react';
import axios from '../api/axios';
import { Send, Upload, FileText, MessageCircle, FileSpreadsheet } from 'lucide-react';
import { useToast } from '../context/ToastContext';

const SendCvWhatsApp = () => {
    const [recipients, setRecipients] = useState('');
    const [recipientsFile, setRecipientsFile] = useState(null);
    const [message, setMessage] = useState(`Hello 👋,

I hope you're doing well.

I’m reaching out regarding the opportunity at your company. I have attached my CV for your consideration.

Thank you!
[Your Name]`);
    const [cvFile, setCvFile] = useState(null);
    const [loading, setLoading] = useState(false);

    const { addToast } = useToast();

    const handleSend = async (e) => {
        e.preventDefault();
        if (!recipients.trim() && !recipientsFile) return addToast('Please enter numbers or upload a recipient list', 'error');
        if (!cvFile) return addToast('Please upload a CV', 'error');

        setLoading(true);
        const formData = new FormData();
        formData.append('cv', cvFile);
        formData.append('message', message);
        formData.append('recipients', recipients);
        if (recipientsFile) {
            formData.append('recipientsFile', recipientsFile);
        }

        try {
            const res = await axios.post('/cv/send-whatsapp', formData);
            addToast(res.data.message, 'success');
        } catch (error) {
            addToast(error.response?.data?.message || 'Failed to send', 'error');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex flex-col xl:flex-row gap-8 h-[calc(100vh-8rem)]">
            {/* Left: Setup & Recipients */}
            <div className="flex-1 bg-white rounded-2xl shadow-sm border border-slate-100 p-8 flex flex-col overflow-y-auto">
                <div className="flex items-center gap-3 mb-6">
                    <div className="bg-green-100 p-2 rounded-lg text-green-600">
                        <MessageCircle size={24} />
                    </div>
                    <h3 className="text-xl font-bold text-slate-800">Direct WhatsApp Blast</h3>
                </div>

                <form onSubmit={handleSend} className="space-y-6 flex-1 flex flex-col">

                    <div className="space-y-4 flex-1 flex flex-col">
                        <div className="flex-1 flex flex-col space-y-2">
                            <label className="text-sm font-semibold text-slate-600">Recipients List (Paste)</label>
                            <p className="text-xs text-slate-400">Paste numbers here (one per line)</p>
                            <textarea
                                className="w-full flex-1 border border-slate-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-green-500/20 focus:border-green-500 outline-none transition-all resize-none font-mono text-sm"
                                placeholder={"923001234567\n923331234567\n..."}
                                value={recipients}
                                onChange={(e) => setRecipients(e.target.value)}
                            />
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-semibold text-slate-600">OR Upload Recipients File</label>
                            <div className="border border-dashed border-slate-300 rounded-xl p-4 text-center hover:border-green-500 hover:bg-green-50 transition-all cursor-pointer relative">
                                <input
                                    type="file"
                                    accept=".txt,.csv,.xlsx,.xls"
                                    onChange={(e) => setRecipientsFile(e.target.files[0])}
                                    className="absolute inset-0 opacity-0 cursor-pointer"
                                />
                                <div className="flex items-center justify-center gap-2 pointer-events-none">
                                    <FileSpreadsheet className="text-slate-400" size={20} />
                                    <span className="text-sm font-medium text-slate-600">{recipientsFile ? recipientsFile.name : 'Upload .csv or .txt'}</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-semibold text-slate-600">Attach CV (PDF)</label>
                        <div className="border-2 border-dashed border-slate-300 rounded-xl p-6 text-center hover:border-green-500 hover:bg-green-50 transition-all cursor-pointer relative">
                            <input
                                type="file"
                                onChange={(e) => setCvFile(e.target.files[0])}
                                className="absolute inset-0 opacity-0 cursor-pointer"
                            />
                            <div className="flex flex-col items-center gap-2 pointer-events-none">
                                <Upload className="text-green-500" size={24} />
                                <span className="font-medium text-slate-600">{cvFile ? cvFile.name : 'Click to Upload CV'}</span>
                            </div>
                        </div>
                    </div>
                </form>
            </div>

            {/* Right: Content Editing */}
            <div className="flex-1 bg-white rounded-2xl shadow-sm border border-slate-100 p-8 flex flex-col overflow-y-auto">
                <div className="flex items-center gap-3 mb-6">
                    <div className="bg-green-50 p-2 rounded-lg text-green-600">
                        <FileText size={24} />
                    </div>
                    <h3 className="text-xl font-bold text-slate-800">Message Content</h3>
                </div>

                <div className="space-y-6 flex-1 flex flex-col">
                    <div className="space-y-2 flex-1 flex flex-col">
                        <label className="text-sm font-semibold text-slate-600">Message Body</label>
                        <textarea
                            className="w-full flex-1 border border-slate-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-green-500/20 focus:border-green-500 outline-none transition-all resize-none min-h-[300px]"
                            value={message}
                            onChange={(e) => setMessage(e.target.value)}
                        />
                    </div>

                    <button
                        onClick={handleSend}
                        disabled={loading || (!recipients.trim() && !recipientsFile)}
                        className="w-full bg-green-600 hover:bg-green-700 disabled:bg-slate-300 text-white font-bold py-4 rounded-xl transition-all shadow-lg shadow-green-500/20 flex items-center justify-center gap-2"
                    >
                        {loading ? 'Sending...' : <><Send size={20} /> Send Blast</>}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default SendCvWhatsApp;
