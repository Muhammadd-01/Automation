import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import {
    Sparkles, Mail, MessagesSquare, Send, Copy,
    CheckCircle, Star, ThumbsUp, Lightbulb, Bot
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useLocation } from 'react-router-dom';

const PitchGenerator = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const [loading, setLoading] = useState(false);
    const [services, setServices] = useState([]);
    const [selectedService, setSelectedService] = useState('');
    const [leadType, setLeadType] = useState('cold');
    const [customData, setCustomData] = useState({
        businessName: '',
        name: '',
        industry: '',
        location: '',
        pain: '',
        auditData: null
    });
    const [generatedPitches, setGeneratedPitches] = useState(null);
    const [copiedPitch, setCopiedPitch] = useState(null);

    const API_URL = import.meta.env.VITE_API_URL ? `${import.meta.env.VITE_API_URL}/api` : 'http://localhost:5001/api';

    useEffect(() => {
        const token = localStorage.getItem('token');
        if (!token) {
            navigate('/login');
            return;
        }
        fetchServices();

        if (location.state?.businessName) {
            setCustomData(prev => ({
                ...prev,
                businessName: location.state.businessName,
                name: location.state.contactName || prev.name,
                industry: location.state.niche || prev.industry,
                location: location.state.city || prev.location,
                auditData: location.state.auditData || null
            }));
            // Auto-select a relevant service if coming from audit
            if (!selectedService) setSelectedService('web_development');
            toast.success(`Context loaded for ${location.state.businessName}`);
        }
        if (location.state?.importedPitch) {
            setGeneratedPitches(location.state.importedPitch);
        }
    }, [location.state]);

    const fetchServices = async () => {
        try {
            const token = localStorage.getItem('token');
            const { data } = await axios.get(`${API_URL}/pitch/services`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setServices(data);
        } catch (error) {
            console.error('Error fetching services:', error);
        }
    };

    const handleGenerate = async () => {
        if (!selectedService) {
            toast.error('Please select a service');
            return;
        }

        try {
            setLoading(true);
            const token = localStorage.getItem('token');
            const { data } = await axios.post(`${API_URL}/pitch/generate`, {
                serviceType: selectedService,
                leadType,
                ...customData
            }, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setGeneratedPitches(data);
            toast.success('Pitches generated!');
        } catch (error) {
            toast.error('Failed to generate pitches');
        } finally {
            setLoading(false);
        }
    };

    const copyToClipboard = (text, type) => {
        navigator.clipboard.writeText(text);
        setCopiedPitch(type);
        toast.success('Copied to clipboard!');
        setTimeout(() => setCopiedPitch(null), 2000);
    };

    const getPlatformIcon = (platform) => {
        const icons = {
            email: <Mail className="text-blue-400" size={20} />,
            whatsapp: <MessagesSquare className="text-green-400" size={20} />,
            instagram: <Send className="text-pink-400" size={20} />
        };
        return icons[platform];
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-900 via-indigo-900 to-gray-900 text-white p-6">
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="max-w-6xl mx-auto"
            >
                {/* Header */}
                <div className="flex flex-col md:flex-row justify-between items-center mb-8 gap-4">
                    <div className="text-center md:text-left">
                        <h1 className="text-3xl font-bold bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent flex items-center justify-center md:justify-start gap-3">
                            <Sparkles className="text-yellow-400" />
                            AI Pitch Genius
                        </h1>
                        <p className="text-gray-400 mt-2">Generate hyper-personalized, ultra-unique pitches powered by Google Gemini</p>
                    </div>
                    {location.state?.businessName && (
                        <button
                            onClick={() => navigate('/discovery')}
                            className="px-4 py-2 bg-gray-800 hover:bg-gray-700 rounded-lg text-sm font-medium border border-gray-700 transition-all flex items-center gap-2"
                        >
                            Return to Audit
                        </button>
                    )}
                </div>

                {/* Configuration */}
                <div className="bg-white/10 backdrop-blur-lg rounded-xl p-6 border border-white/20 mb-8">
                    <h2 className="text-lg font-semibold mb-4">Configure Pitch</h2>

                    <div className="grid grid-cols-2 gap-4 mb-4">
                        <div>
                            <label className="block text-sm text-gray-400 mb-2">Service Type</label>
                            <select
                                value={selectedService}
                                onChange={(e) => setSelectedService(e.target.value)}
                                className="w-full p-3 bg-gray-700/50 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            >
                                <option value="">Select a service...</option>
                                {services.map(s => (
                                    <option key={s.id} value={s.id}>{s.name}</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm text-gray-400 mb-2">Lead Type</label>
                            <select
                                value={leadType}
                                onChange={(e) => setLeadType(e.target.value)}
                                className="w-full p-3 bg-gray-700/50 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            >
                                <option value="cold">Cold Lead</option>
                                <option value="warm">Warm Lead</option>
                                <option value="local">Local Business</option>
                                <option value="international">International</option>
                            </select>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4 mb-4">
                        <div>
                            <label className="block text-sm text-gray-400 mb-2">Business Name</label>
                            <input
                                type="text"
                                value={customData.businessName}
                                onChange={(e) => setCustomData({ ...customData, businessName: e.target.value })}
                                placeholder="e.g., Awesome Startup Inc."
                                className="w-full p-3 bg-gray-700/50 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            />
                        </div>
                        <div>
                            <label className="block text-sm text-gray-400 mb-2">Contact Name</label>
                            <input
                                type="text"
                                value={customData.name}
                                onChange={(e) => setCustomData({ ...customData, name: e.target.value })}
                                placeholder="e.g., John"
                                className="w-full p-3 bg-gray-700/50 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4 mb-4">
                        <div>
                            <label className="block text-sm text-gray-400 mb-2">Industry / Niche</label>
                            <input
                                type="text"
                                value={customData.industry}
                                onChange={(e) => setCustomData({ ...customData, industry: e.target.value })}
                                placeholder="e.g., Real Estate, Dentist"
                                className="w-full p-3 bg-gray-700/50 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            />
                        </div>
                        <div>
                            <label className="block text-sm text-gray-400 mb-2">Location</label>
                            <input
                                type="text"
                                value={customData.location}
                                onChange={(e) => setCustomData({ ...customData, location: e.target.value })}
                                placeholder="e.g., New York, London"
                                className="w-full p-3 bg-gray-700/50 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            />
                        </div>
                    </div>

                    <div className="mb-6">
                        <label className="block text-sm text-gray-400 mb-2">Pain Points / Specific Requirements</label>
                        <textarea
                            value={customData.pain}
                            onChange={(e) => setCustomData({ ...customData, pain: e.target.value })}
                            placeholder="e.g., Their website is slow, They lack mobile presence, They have bad reviews about customer service..."
                            className="w-full p-3 bg-gray-700/50 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 h-24"
                        />
                    </div>

                    {customData.auditData && (
                        <div className="mb-6 px-4 py-2 bg-green-500/10 border border-green-500/20 rounded-lg flex items-center gap-2 text-sm text-green-400">
                            <Bot size={16} />
                            <span>Audit Data Imported: AI will reference specific technical findings.</span>
                        </div>
                    )}

                    <button
                        onClick={handleGenerate}
                        disabled={loading}
                        className="w-full p-3 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 rounded-lg font-semibold flex items-center justify-center gap-2 disabled:opacity-50 transition-all shadow-lg hover:shadow-indigo-500/20"
                    >
                        {loading ? (
                            <div className="flex items-center gap-2">
                                <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-white"></div>
                                <span>AI is Writing Unique Pitches...</span>
                            </div>
                        ) : (
                            <>
                                <Sparkles size={18} />
                                {generatedPitches ? 'Regenerate Unique Pitches' : 'Generate AI Pitches'}
                            </>
                        )}
                    </button>
                </div>

                {/* Generated Pitches */}
                {generatedPitches && (
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="space-y-6"
                    >
                        {/* Email Pitch */}
                        <div className="bg-white/10 backdrop-blur-lg rounded-xl p-6 border border-white/20">
                            <div className="flex justify-between items-start mb-4">
                                <div className="flex items-center gap-3">
                                    {getPlatformIcon('email')}
                                    <h3 className="font-semibold">Email Pitch</h3>
                                    <span className="px-2 py-1 bg-blue-500/20 text-blue-400 rounded text-xs">
                                        Score: {generatedPitches.evaluation?.emailScore || 0}/100
                                    </span>
                                </div>
                                <button
                                    onClick={() => copyToClipboard(generatedPitches.email.body, 'email')}
                                    className="p-2 hover:bg-white/10 rounded-lg"
                                >
                                    {copiedPitch === 'email' ? <CheckCircle className="text-green-400" size={18} /> : <Copy size={18} />}
                                </button>
                            </div>
                            <div className="bg-gray-800/50 rounded-lg p-4 mb-4">
                                <p className="text-sm text-gray-400 mb-2">Subject: {generatedPitches.email.subject}</p>
                                <pre className="whitespace-pre-wrap text-sm">{generatedPitches.email.body}</pre>
                            </div>
                            <div className="flex flex-wrap gap-2">
                                {generatedPitches.evaluation?.emailReasoning?.map((reason, i) => (
                                    <span key={i} className="text-xs px-2 py-1 bg-green-500/20 text-green-400 rounded">
                                        {reason}
                                    </span>
                                ))}
                            </div>
                        </div>

                        {/* WhatsApp Pitch */}
                        <div className="bg-white/10 backdrop-blur-lg rounded-xl p-6 border border-white/20">
                            <div className="flex justify-between items-start mb-4">
                                <div className="flex items-center gap-3">
                                    {getPlatformIcon('whatsapp')}
                                    <h3 className="font-semibold">WhatsApp Pitch</h3>
                                    <span className="px-2 py-1 bg-green-500/20 text-green-400 rounded text-xs">
                                        Score: {generatedPitches.evaluation?.whatsappScore || 0}/100
                                    </span>
                                </div>
                                <button
                                    onClick={() => copyToClipboard(generatedPitches.whatsapp, 'whatsapp')}
                                    className="p-2 hover:bg-white/10 rounded-lg"
                                >
                                    {copiedPitch === 'whatsapp' ? <CheckCircle className="text-green-400" size={18} /> : <Copy size={18} />}
                                </button>
                            </div>
                            <div className="bg-gray-800/50 rounded-lg p-4 mb-4">
                                <pre className="whitespace-pre-wrap text-sm">{generatedPitches.whatsapp}</pre>
                            </div>
                            <div className="flex flex-wrap gap-2">
                                {generatedPitches.evaluation?.whatsappReasoning?.map((reason, i) => (
                                    <span key={i} className="text-xs px-2 py-1 bg-green-500/20 text-green-400 rounded">
                                        {reason}
                                    </span>
                                ))}
                            </div>
                        </div>

                        {/* Instagram Pitch */}
                        <div className="bg-white/10 backdrop-blur-lg rounded-xl p-6 border border-white/20">
                            <div className="flex justify-between items-start mb-4">
                                <div className="flex items-center gap-3">
                                    {getPlatformIcon('instagram')}
                                    <h3 className="font-semibold">Instagram DM</h3>
                                    <span className="px-2 py-1 bg-pink-500/20 text-pink-400 rounded text-xs">
                                        Score: {generatedPitches.evaluation?.instagramScore || 0}/100
                                    </span>
                                </div>
                                <button
                                    onClick={() => copyToClipboard(generatedPitches.instagram, 'instagram')}
                                    className="p-2 hover:bg-white/10 rounded-lg"
                                >
                                    {copiedPitch === 'instagram' ? <CheckCircle className="text-green-400" size={18} /> : <Copy size={18} />}
                                </button>
                            </div>
                            <div className="bg-gray-800/50 rounded-lg p-4 mb-4">
                                <pre className="whitespace-pre-wrap text-sm">{generatedPitches.instagram}</pre>
                            </div>
                            <div className="flex flex-wrap gap-2">
                                {generatedPitches.evaluation?.instagramReasoning?.map((reason, i) => (
                                    <span key={i} className="text-xs px-2 py-1 bg-green-500/20 text-green-400 rounded">
                                        {reason}
                                    </span>
                                ))}
                            </div>
                        </div>

                        {/* Recommendations */}
                        <div className="bg-gradient-to-r from-indigo-500/20 to-purple-500/20 rounded-xl p-6 border border-indigo-500/30">
                            <div className="flex items-center gap-2 mb-4">
                                <Lightbulb className="text-yellow-400" size={20} />
                                <h3 className="font-semibold">Recommendations</h3>
                            </div>
                            <ul className="space-y-2">
                                {generatedPitches.evaluation?.recommendations?.map((rec, i) => (
                                    <li key={i} className="flex items-start gap-2 text-sm text-gray-300">
                                        <ThumbsUp className="text-indigo-400 mt-0.5" size={14} />
                                        {rec}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </motion.div>
                )}
            </motion.div>
        </div>
    );
};

export default PitchGenerator;
