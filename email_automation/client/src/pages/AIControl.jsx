import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import {
    Bot, Flame, Pause, Play, Hand, MessageSquare,
    Eye, Clock, AlertCircle, User, CheckCircle
} from 'lucide-react';
import toast from 'react-hot-toast';

const AIControl = () => {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [conversations, setConversations] = useState([]);
    const [hotLeads, setHotLeads] = useState([]);
    const [stats, setStats] = useState(null);
    const [selectedConversation, setSelectedConversation] = useState(null);

    const API_URL = import.meta.env.VITE_API_URL ? `${import.meta.env.VITE_API_URL}/api` : 'http://localhost:5001/api';

    useEffect(() => {
        const token = localStorage.getItem('token');
        if (!token) {
            navigate('/login');
            return;
        }
        fetchData();
        // Auto-refresh every 30 seconds
        const interval = setInterval(fetchData, 30000);
        return () => clearInterval(interval);
    }, []);

    const fetchData = async () => {
        try {
            const token = localStorage.getItem('token');
            const headers = { Authorization: `Bearer ${token}` };

            const [convRes, hotRes, statsRes] = await Promise.all([
                axios.get(`${API_URL}/ai/conversations`, { headers }),
                axios.get(`${API_URL}/ai/hot-leads`, { headers }),
                axios.get(`${API_URL}/ai/stats`, { headers })
            ]);

            setConversations(convRes.data);
            setHotLeads(hotRes.data);
            setStats(statsRes.data);
        } catch (error) {
            console.error('Error fetching data:', error);
        } finally {
            setLoading(false);
        }
    };

    const handlePause = async (id) => {
        try {
            const token = localStorage.getItem('token');
            await axios.put(`${API_URL}/ai/pause/${id}`, {}, {
                headers: { Authorization: `Bearer ${token}` }
            });
            toast.success('Conversation paused');
            fetchData();
        } catch (error) {
            toast.error('Failed to pause');
        }
    };

    const handleResume = async (id) => {
        try {
            const token = localStorage.getItem('token');
            await axios.put(`${API_URL}/ai/resume/${id}`, {}, {
                headers: { Authorization: `Bearer ${token}` }
            });
            toast.success('Conversation resumed');
            fetchData();
        } catch (error) {
            toast.error('Failed to resume');
        }
    };

    const handleSwitchToManual = async (id) => {
        try {
            const token = localStorage.getItem('token');
            await axios.put(`${API_URL}/ai/manual/${id}`, {}, {
                headers: { Authorization: `Bearer ${token}` }
            });
            toast.success('Switched to manual mode');
            fetchData();
        } catch (error) {
            toast.error('Failed to switch');
        }
    };

    const viewConversation = async (id) => {
        try {
            const token = localStorage.getItem('token');
            const { data } = await axios.get(`${API_URL}/ai/conversation/${id}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setSelectedConversation(data);
        } catch (error) {
            toast.error('Failed to load conversation');
        }
    };

    const getStatusColor = (status) => {
        const colors = {
            active: 'bg-green-500',
            paused: 'bg-yellow-500',
            hot_lead: 'bg-red-500',
            manual: 'bg-blue-500',
            opted_out: 'bg-gray-500'
        };
        return colors[status] || 'bg-gray-500';
    };

    const getPlatformIcon = (type) => {
        const icons = {
            whatsapp: '📱',
            instagram: '📸',
            email: '📧'
        };
        return icons[type] || '💬';
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-900 via-green-900 to-gray-900 text-white p-6">
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="max-w-7xl mx-auto"
            >
                {/* Header */}
                <div className="flex justify-between items-center mb-8">
                    <div>
                        <h1 className="text-3xl font-bold bg-gradient-to-r from-green-400 to-emerald-400 bg-clip-text text-transparent flex items-center gap-3">
                            <Bot className="text-green-400" />
                            AI Auto-Responder Control
                        </h1>
                        <p className="text-gray-400 mt-2">Monitor and control AI-powered conversations</p>
                    </div>
                </div>

                {/* Stats */}
                {stats && (
                    <div className="grid grid-cols-5 gap-4 mb-8">
                        <motion.div whileHover={{ scale: 1.02 }} className="bg-white/10 backdrop-blur-lg rounded-xl p-4 border border-white/20">
                            <MessageSquare className="text-blue-400 mb-2" size={24} />
                            <p className="text-2xl font-bold">{stats.total}</p>
                            <p className="text-sm text-gray-400">Total</p>
                        </motion.div>
                        <motion.div whileHover={{ scale: 1.02 }} className="bg-white/10 backdrop-blur-lg rounded-xl p-4 border border-white/20">
                            <Play className="text-green-400 mb-2" size={24} />
                            <p className="text-2xl font-bold">{stats.active}</p>
                            <p className="text-sm text-gray-400">Active</p>
                        </motion.div>
                        <motion.div whileHover={{ scale: 1.02 }} className="bg-white/10 backdrop-blur-lg rounded-xl p-4 border border-white/20">
                            <Flame className="text-red-400 mb-2" size={24} />
                            <p className="text-2xl font-bold">{stats.hotLeads}</p>
                            <p className="text-sm text-gray-400">Hot Leads</p>
                        </motion.div>
                        <motion.div whileHover={{ scale: 1.02 }} className="bg-white/10 backdrop-blur-lg rounded-xl p-4 border border-white/20">
                            <Pause className="text-yellow-400 mb-2" size={24} />
                            <p className="text-2xl font-bold">{stats.paused}</p>
                            <p className="text-sm text-gray-400">Paused</p>
                        </motion.div>
                        <motion.div whileHover={{ scale: 1.02 }} className="bg-white/10 backdrop-blur-lg rounded-xl p-4 border border-white/20">
                            <Hand className="text-purple-400 mb-2" size={24} />
                            <p className="text-2xl font-bold">{stats.manual}</p>
                            <p className="text-sm text-gray-400">Manual</p>
                        </motion.div>
                    </div>
                )}

                {/* Hot Leads Alert */}
                {hotLeads.length > 0 && (
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="bg-gradient-to-r from-red-500/20 to-orange-500/20 rounded-xl p-6 border border-red-500/30 mb-8"
                    >
                        <div className="flex items-center gap-3 mb-4">
                            <Flame className="text-red-400 animate-pulse" size={24} />
                            <h2 className="text-lg font-semibold">Hot Leads Detected!</h2>
                            <span className="px-2 py-1 bg-red-500 rounded text-xs">{hotLeads.length}</span>
                        </div>
                        <div className="grid gap-3">
                            {hotLeads.slice(0, 5).map(lead => (
                                <div key={lead._id} className="flex justify-between items-center bg-white/5 rounded-lg p-3">
                                    <div className="flex items-center gap-3">
                                        <span className="text-xl">{getPlatformIcon(lead.contactType)}</span>
                                        <div>
                                            <p className="font-medium">{lead.contactIdentifier}</p>
                                            <p className="text-sm text-red-400">Trigger: "{lead.hotLeadReason}"</p>
                                        </div>
                                    </div>
                                    <button
                                        onClick={() => viewConversation(lead._id)}
                                        className="px-3 py-1 bg-red-500/20 hover:bg-red-500/30 rounded text-red-400 text-sm"
                                    >
                                        View
                                    </button>
                                </div>
                            ))}
                        </div>
                    </motion.div>
                )}

                <div className="grid grid-cols-3 gap-6">
                    {/* Conversations List */}
                    <div className="col-span-2 bg-white/10 backdrop-blur-lg rounded-xl border border-white/20 overflow-hidden">
                        <div className="p-4 border-b border-white/10">
                            <h2 className="font-semibold">Active Conversations</h2>
                        </div>

                        {loading ? (
                            <div className="flex items-center justify-center py-20">
                                <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-green-500"></div>
                            </div>
                        ) : conversations.length === 0 ? (
                            <div className="text-center py-20 text-gray-400">
                                <Bot size={48} className="mx-auto mb-4 opacity-50" />
                                <p>No active conversations yet</p>
                            </div>
                        ) : (
                            <div className="divide-y divide-white/10 max-h-[600px] overflow-y-auto">
                                {conversations.map((conv, index) => (
                                    <motion.div
                                        key={conv._id}
                                        initial={{ opacity: 0, x: -10 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        transition={{ delay: index * 0.05 }}
                                        className="p-4 hover:bg-white/5 cursor-pointer"
                                        onClick={() => viewConversation(conv._id)}
                                    >
                                        <div className="flex justify-between items-start">
                                            <div className="flex items-center gap-3">
                                                <span className="text-2xl">{getPlatformIcon(conv.contactType)}</span>
                                                <div>
                                                    <p className="font-medium">{conv.contactIdentifier}</p>
                                                    <div className="flex items-center gap-2 mt-1">
                                                        <span className={`w-2 h-2 rounded-full ${getStatusColor(conv.status)}`}></span>
                                                        <span className="text-xs text-gray-400 capitalize">{conv.status.replace('_', ' ')}</span>
                                                        <span className="text-xs text-gray-500">•</span>
                                                        <span className="text-xs text-gray-500">{conv.messages?.length || 0} messages</span>
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="flex gap-2">
                                                {conv.status === 'active' && (
                                                    <button
                                                        onClick={(e) => { e.stopPropagation(); handlePause(conv._id); }}
                                                        className="p-2 hover:bg-yellow-500/20 rounded text-yellow-400"
                                                        title="Pause"
                                                    >
                                                        <Pause size={16} />
                                                    </button>
                                                )}
                                                {conv.status === 'paused' && (
                                                    <button
                                                        onClick={(e) => { e.stopPropagation(); handleResume(conv._id); }}
                                                        className="p-2 hover:bg-green-500/20 rounded text-green-400"
                                                        title="Resume"
                                                    >
                                                        <Play size={16} />
                                                    </button>
                                                )}
                                                <button
                                                    onClick={(e) => { e.stopPropagation(); handleSwitchToManual(conv._id); }}
                                                    className="p-2 hover:bg-blue-500/20 rounded text-blue-400"
                                                    title="Switch to Manual"
                                                >
                                                    <Hand size={16} />
                                                </button>
                                            </div>
                                        </div>
                                    </motion.div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Conversation Detail */}
                    <div className="bg-white/10 backdrop-blur-lg rounded-xl border border-white/20 overflow-hidden">
                        <div className="p-4 border-b border-white/10">
                            <h2 className="font-semibold">Conversation Detail</h2>
                        </div>

                        {selectedConversation ? (
                            <div className="p-4">
                                <div className="flex items-center gap-3 mb-4">
                                    <span className="text-2xl">{getPlatformIcon(selectedConversation.contactType)}</span>
                                    <div>
                                        <p className="font-medium">{selectedConversation.contactIdentifier}</p>
                                        <p className="text-xs text-gray-400 capitalize">{selectedConversation.status.replace('_', ' ')}</p>
                                    </div>
                                </div>

                                <div className="space-y-3 max-h-[500px] overflow-y-auto">
                                    {selectedConversation.messages?.map((msg, i) => (
                                        <div
                                            key={i}
                                            className={`p-3 rounded-lg ${msg.role === 'client'
                                                ? 'bg-gray-700 ml-0 mr-8'
                                                : 'bg-green-600/20 ml-8 mr-0'
                                                }`}
                                        >
                                            <div className="flex items-center gap-2 mb-1">
                                                {msg.role === 'client' ? (
                                                    <User size={14} className="text-gray-400" />
                                                ) : (
                                                    <Bot size={14} className="text-green-400" />
                                                )}
                                                <span className="text-xs text-gray-400 capitalize">{msg.role}</span>
                                                <span className="text-xs text-gray-500">
                                                    {new Date(msg.sentAt).toLocaleTimeString()}
                                                </span>
                                            </div>
                                            <p className="text-sm">{msg.content}</p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ) : (
                            <div className="flex items-center justify-center h-[400px] text-gray-400">
                                <p>Select a conversation to view</p>
                            </div>
                        )}
                    </div>
                </div>
            </motion.div>
        </div>
    );
};

export default AIControl;
