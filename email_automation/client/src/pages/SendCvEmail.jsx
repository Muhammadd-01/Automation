import { useState, useEffect } from 'react';
import axios from '../api/axios';
import { Send, Upload, FileText, Mail, Settings, ChevronDown, ChevronUp, FileSpreadsheet, Eye, EyeOff, Save, Check } from 'lucide-react';
import { useToast } from '../context/ToastContext';

const SendCvEmail = () => {
    const [recipients, setRecipients] = useState('');
    const [recipientsFile, setRecipientsFile] = useState(null);
    const [subject, setSubject] = useState('Job Application – [Role] – [Your Name]');
    const [body, setBody] = useState(`Dear Hiring Manager,

I am writing to express my interest in the position at your company.

Please find my CV attached.

Best regards,
[Your Name]`);
    const [cvFile, setCvFile] = useState(null);
    const [loading, setLoading] = useState(false);

    // Sender Config
    const [showSenderSettings, setShowSenderSettings] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [senderConfig, setSenderConfig] = useState({
        email: '',
        password: ''
    });
    const [saveCredentials, setSaveCredentials] = useState(false);
    const [passwordFound, setPasswordFound] = useState(false);

    const { addToast } = useToast();

    // Auto-detect password
    useEffect(() => {
        const checkProfile = async () => {
            if (senderConfig.email && senderConfig.email.includes('@')) {
                try {
                    const res = await axios.get(`/cv/sender-profile?email=${senderConfig.email}`);
                    if (res.data && res.data.appPassword) {
                        setSenderConfig(prev => ({ ...prev, password: res.data.appPassword }));
                        setPasswordFound(true);
                        addToast('Saved App Password loaded!', 'success');
                    } else {
                        setPasswordFound(false);
                    }
                } catch (err) {
                    // Not found is fine
                    setPasswordFound(false);
                }
            }
        };

        const timeoutId = setTimeout(checkProfile, 800);
        return () => clearTimeout(timeoutId);
    }, [senderConfig.email]);


    const handleSend = async (e) => {
        e.preventDefault();
        if (!recipients.trim() && !recipientsFile) return addToast('Please enter emails or upload a recipient list', 'error');
        if (!cvFile) return addToast('Please upload a CV', 'error');

        setLoading(true);
        const formData = new FormData();
        formData.append('cv', cvFile);
        formData.append('subject', subject);
        formData.append('body', body);
        formData.append('recipients', recipients);
        if (recipientsFile) {
            formData.append('recipientsFile', recipientsFile);
        }

        if (senderConfig.email && senderConfig.password) {
            formData.append('senderEmail', senderConfig.email);
            formData.append('senderPassword', senderConfig.password);

            // Save if requested
            if (saveCredentials) {
                try {
                    const formDataSave = new FormData();
                    formDataSave.append('email', senderConfig.email);
                    formDataSave.append('appPassword', senderConfig.password);

                    // Backend uses upload.none() which expects multipart/form-data
                    await axios.post('/cv/save-sender-profile', formDataSave);
                    addToast('Credentials saved for future use!', 'success');
                } catch (e) {
                    console.error("Failed to save profile", e);
                    // Don't block the main send
                }
            }
        }

        try {
            const res = await axios.post('/cv/send-email', formData);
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
                    <div className="bg-blue-100 p-2 rounded-lg text-blue-600">
                        <Mail size={24} />
                    </div>
                    <h3 className="text-xl font-bold text-slate-800">Direct Email Blast</h3>
                </div>

                <form onSubmit={handleSend} className="space-y-6 flex-1 flex flex-col">

                    {/* Sender Configuration */}
                    <div className="border border-slate-200 rounded-xl overflow-hidden">
                        <button
                            type="button"
                            onClick={() => setShowSenderSettings(!showSenderSettings)}
                            className="w-full bg-slate-50 px-4 py-3 flex justify-between items-center text-sm font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
                        >
                            <span className="flex items-center gap-2">
                                <Settings size={16} />
                                {senderConfig.email ? <span className="text-blue-600 truncate max-w-[200px]">{senderConfig.email}</span> : 'Configure Custom Sender'}
                            </span>
                            {showSenderSettings ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                        </button>

                        {showSenderSettings && (
                            <div className="p-4 bg-white border-t border-slate-200 space-y-4">
                                <div className="bg-yellow-50 text-yellow-800 text-xs p-3 rounded-lg border border-yellow-200">
                                    <p className="font-bold mb-1">🛑 READ BEFORE SENDING:</p>
                                    <ul className="list-disc pl-4 space-y-1">
                                        <li>You <b>CANNOT</b> use your regular Gmail password.</li>
                                        <li>You <b>MUST</b> have 2-Step Verification enabled on your Google Account.</li>
                                        <li>You must generate an <b>App Password</b>: Go to Google Account {'>'} Search "App Passwords" {'>'} Create one.</li>
                                        <li>Use that 16-character code below.</li>
                                    </ul>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-xs font-semibold text-slate-600">Your Email Address</label>
                                    <input
                                        type="email"
                                        placeholder="you@gmail.com"
                                        className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-blue-500"
                                        value={senderConfig.email}
                                        onChange={(e) => setSenderConfig({ ...senderConfig, email: e.target.value })}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <div className="flex justify-between">
                                        <label className="text-xs font-semibold text-slate-600">Google App Password (16 Chars)</label>
                                        {passwordFound && <span className="text-xs text-green-600 font-bold flex items-center gap-1"><Check size={12} /> Auto-loaded</span>}
                                    </div>
                                    <div className="relative">
                                        <input
                                            type={showPassword ? "text" : "password"}
                                            placeholder="xxxx xxxx xxxx xxxx"
                                            className="w-full border border-slate-200 rounded-lg pl-3 pr-10 py-2 text-sm outline-none focus:border-blue-500 font-mono"
                                            value={senderConfig.password}
                                            onChange={(e) => setSenderConfig({ ...senderConfig, password: e.target.value })}
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowPassword(!showPassword)}
                                            className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
                                        >
                                            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                        </button>
                                    </div>

                                    {!passwordFound && (
                                        <div className="flex items-center gap-2 mt-2">
                                            <input
                                                type="checkbox"
                                                id="saveCreds"
                                                className="rounded text-blue-600 focus:ring-blue-500"
                                                checked={saveCredentials}
                                                onChange={(e) => setSaveCredentials(e.target.checked)}
                                            />
                                            <label htmlFor="saveCreds" className="text-xs text-slate-600 cursor-pointer">
                                                Save this App Password for future use
                                            </label>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="space-y-4 flex-1 flex flex-col">
                        <div className="flex-1 flex flex-col space-y-2">
                            <label className="text-sm font-semibold text-slate-600">Recipients List (Paste)</label>
                            <textarea
                                className="w-full flex-1 border border-slate-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all resize-none font-mono text-sm"
                                placeholder={"recruiter1@company.com\nrecruiter2@company.com\n..."}
                                value={recipients}
                                onChange={(e) => setRecipients(e.target.value)}
                            />
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-semibold text-slate-600">OR Upload Recipients File</label>
                            <div className="border border-dashed border-slate-300 rounded-xl p-4 text-center hover:border-blue-500 hover:bg-blue-50 transition-all cursor-pointer relative">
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
                        <label className="text-sm font-semibold text-slate-600">Attach CV (PDF/DOCX)</label>
                        <div className="border-2 border-dashed border-slate-300 rounded-xl p-6 text-center hover:border-blue-500 hover:bg-blue-50 transition-all cursor-pointer relative">
                            <input
                                type="file"
                                onChange={(e) => setCvFile(e.target.files[0])}
                                className="absolute inset-0 opacity-0 cursor-pointer"
                            />
                            <div className="flex flex-col items-center gap-2 pointer-events-none">
                                <Upload className="text-blue-500" size={24} />
                                <span className="font-medium text-slate-600">{cvFile ? cvFile.name : 'Click to Upload CV'}</span>
                            </div>
                        </div>
                    </div>
                </form>
            </div>

            {/* Right: Content Editing */}
            <div className="flex-1 bg-white rounded-2xl shadow-sm border border-slate-100 p-8 flex flex-col overflow-y-auto">
                <div className="flex items-center gap-3 mb-6">
                    <div className="bg-purple-100 p-2 rounded-lg text-purple-600">
                        <FileText size={24} />
                    </div>
                    <h3 className="text-xl font-bold text-slate-800">Email Content</h3>
                </div>

                <div className="space-y-6 flex-1 flex flex-col">
                    <div className="space-y-2">
                        <label className="text-sm font-semibold text-slate-600">Subject Line</label>
                        <input
                            type="text"
                            className="w-full border border-slate-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
                            value={subject}
                            onChange={(e) => setSubject(e.target.value)}
                        />
                    </div>

                    <div className="space-y-2 flex-1 flex flex-col">
                        <label className="text-sm font-semibold text-slate-600">Email Body</label>
                        <div className="text-xs text-slate-400 mb-2">Available Variable: {`{email}`}</div>
                        <textarea
                            className="w-full flex-1 border border-slate-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all resize-none min-h-[300px]"
                            value={body}
                            onChange={(e) => setBody(e.target.value)}
                        />
                    </div>

                    <button
                        onClick={handleSend}
                        disabled={loading || (!recipients.trim() && !recipientsFile)}
                        className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white font-bold py-4 rounded-xl transition-all shadow-lg shadow-blue-500/20 flex items-center justify-center gap-2"
                    >
                        {loading ? 'Sending...' : <><Send size={20} /> Send Blast</>}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default SendCvEmail;
