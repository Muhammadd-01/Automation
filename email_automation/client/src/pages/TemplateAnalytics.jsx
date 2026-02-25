import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import {
    BarChart3, TrendingUp, TrendingDown, Award, AlertTriangle,
    RefreshCw, Trash2, RotateCcw, MessagesSquare, Send, Mail
} from 'lucide-react';
import toast from 'react-hot-toast';

const TemplateAnalytics = () => {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('whatsapp');
    const [dashboardData, setDashboardData] = useState(null);
    const [templates, setTemplates] = useState([]);

    const API_URL = import.meta.env.VITE_API_URL ? `${import.meta.env.VITE_API_URL}/api` : 'http://localhost:5001/api';

    useEffect(() => {
        const token = localStorage.getItem('token');
        if (!token) {
            navigate('/login');
            return;
        }
        fetchDashboardData();
        fetchTemplates(activeTab);
    }, [activeTab]);

    const fetchDashboardData = async () => {
        try {
            const token = localStorage.getItem('token');
            const { data } = await axios.get(`${API_URL}/template-performance/dashboard`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setDashboardData(data);
        } catch (error) {
            console.error('Error fetching dashboard data:', error);
        }
    };

    const fetchTemplates = async (type) => {
        try {
            setLoading(true);
            const token = localStorage.getItem('token');
            const { data } = await axios.get(`${API_URL}/template-performance/templates/${type}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setTemplates(data);
        } catch (error) {
            console.error('Error fetching templates:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleRecalculate = async () => {
        try {
            const token = localStorage.getItem('token');
            await axios.post(`${API_URL}/template-performance/recalculate/${activeTab}`, {}, {
                headers: { Authorization: `Bearer ${token}` }
            });
            toast.success('Rankings recalculated!');
            fetchTemplates(activeTab);
        } catch (error) {
            toast.error('Failed to recalculate');
        }
    };

    const handleRetire = async (templateId, templateType) => {
        try {
            const token = localStorage.getItem('token');
            await axios.put(`${API_URL}/template-performance/retire/${templateId}`, { templateType }, {
                headers: { Authorization: `Bearer ${token}` }
            });
            toast.success('Template retired');
            fetchTemplates(activeTab);
        } catch (error) {
            toast.error('Failed to retire template');
        }
    };

    const handleRestore = async (templateId, templateType) => {
        try {
            const token = localStorage.getItem('token');
            await axios.put(`${API_URL}/template-performance/restore/${templateId}`, { templateType }, {
                headers: { Authorization: `Bearer ${token}` }
            });
            toast.success('Template restored');
            fetchTemplates(activeTab);
        } catch (error) {
            toast.error('Failed to restore template');
        }
    };

    const getRankBadge = (rank) => {
        const badges = {
            best: 'bg-green-100 text-green-800 border-green-300',
            medium: 'bg-blue-100 text-blue-800 border-blue-300',
            normal: 'bg-gray-100 text-gray-800 border-gray-300',
            retired: 'bg-red-100 text-red-800 border-red-300'
        };
        return badges[rank] || badges.normal;
    };

    const getTemplateType = () => {
        switch (activeTab) {
            case 'whatsapp': return 'WhatsAppTemplate';
            case 'instagram': return 'InstagramTemplate';
            case 'email': return 'Campaign';
            default: return 'WhatsAppTemplate';
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-900 via-purple-900 to-gray-900 text-white p-6">
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="max-w-7xl mx-auto"
            >
                {/* Header */}
                <div className="flex justify-between items-center mb-8">
                    <div>
                        <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
                            Template Performance Intelligence
                        </h1>
                        <p className="text-gray-400 mt-2">Track and optimize your templates based on real performance data</p>
                    </div>
                    <button
                        onClick={handleRecalculate}
                        className="flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 rounded-lg transition-colors"
                    >
                        <RefreshCw size={18} />
                        Recalculate Rankings
                    </button>
                </div>

                {/* Summary Cards */}
                {dashboardData && (
                    <div className="grid grid-cols-3 gap-6 mb-8">
                        <motion.div
                            whileHover={{ scale: 1.02 }}
                            className="bg-white/10 backdrop-blur-lg rounded-xl p-6 border border-white/20"
                        >
                            <div className="flex items-center gap-3 mb-4">
                                <MessagesSquare className="text-green-400" size={24} />
                                <h3 className="text-lg font-semibold">WhatsApp</h3>
                            </div>
                            <div className="grid grid-cols-4 gap-2 text-center">
                                <div>
                                    <p className="text-2xl font-bold text-green-400">{dashboardData.whatsapp.best}</p>
                                    <p className="text-xs text-gray-400">Best</p>
                                </div>
                                <div>
                                    <p className="text-2xl font-bold text-blue-400">{dashboardData.whatsapp.medium}</p>
                                    <p className="text-xs text-gray-400">Medium</p>
                                </div>
                                <div>
                                    <p className="text-2xl font-bold text-gray-400">{dashboardData.whatsapp.normal}</p>
                                    <p className="text-xs text-gray-400">Normal</p>
                                </div>
                                <div>
                                    <p className="text-2xl font-bold text-red-400">{dashboardData.whatsapp.retired}</p>
                                    <p className="text-xs text-gray-400">Retired</p>
                                </div>
                            </div>
                        </motion.div>

                        <motion.div
                            whileHover={{ scale: 1.02 }}
                            className="bg-white/10 backdrop-blur-lg rounded-xl p-6 border border-white/20"
                        >
                            <div className="flex items-center gap-3 mb-4">
                                <Send className="text-pink-400" size={24} />
                                <h3 className="text-lg font-semibold">Instagram</h3>
                            </div>
                            <div className="grid grid-cols-4 gap-2 text-center">
                                <div>
                                    <p className="text-2xl font-bold text-green-400">{dashboardData.instagram.best}</p>
                                    <p className="text-xs text-gray-400">Best</p>
                                </div>
                                <div>
                                    <p className="text-2xl font-bold text-blue-400">{dashboardData.instagram.medium}</p>
                                    <p className="text-xs text-gray-400">Medium</p>
                                </div>
                                <div>
                                    <p className="text-2xl font-bold text-gray-400">{dashboardData.instagram.normal}</p>
                                    <p className="text-xs text-gray-400">Normal</p>
                                </div>
                                <div>
                                    <p className="text-2xl font-bold text-red-400">{dashboardData.instagram.retired}</p>
                                    <p className="text-xs text-gray-400">Retired</p>
                                </div>
                            </div>
                        </motion.div>

                        <motion.div
                            whileHover={{ scale: 1.02 }}
                            className="bg-white/10 backdrop-blur-lg rounded-xl p-6 border border-white/20"
                        >
                            <div className="flex items-center gap-3 mb-4">
                                <Mail className="text-blue-400" size={24} />
                                <h3 className="text-lg font-semibold">Email</h3>
                            </div>
                            <div className="grid grid-cols-4 gap-2 text-center">
                                <div>
                                    <p className="text-2xl font-bold text-green-400">{dashboardData.email.best}</p>
                                    <p className="text-xs text-gray-400">Best</p>
                                </div>
                                <div>
                                    <p className="text-2xl font-bold text-blue-400">{dashboardData.email.medium}</p>
                                    <p className="text-xs text-gray-400">Medium</p>
                                </div>
                                <div>
                                    <p className="text-2xl font-bold text-gray-400">{dashboardData.email.normal}</p>
                                    <p className="text-xs text-gray-400">Normal</p>
                                </div>
                                <div>
                                    <p className="text-2xl font-bold text-red-400">{dashboardData.email.retired}</p>
                                    <p className="text-xs text-gray-400">Retired</p>
                                </div>
                            </div>
                        </motion.div>
                    </div>
                )}

                {/* Tabs */}
                <div className="flex gap-2 mb-6">
                    {['whatsapp', 'instagram', 'email'].map(tab => (
                        <button
                            key={tab}
                            onClick={() => setActiveTab(tab)}
                            className={`px-4 py-2 rounded-lg capitalize transition-colors ${activeTab === tab
                                ? 'bg-purple-600 text-white'
                                : 'bg-white/10 hover:bg-white/20'
                                }`}
                        >
                            {tab}
                        </button>
                    ))}
                </div>

                {/* Templates Table */}
                <div className="bg-white/10 backdrop-blur-lg rounded-xl border border-white/20 overflow-hidden">
                    {loading ? (
                        <div className="flex items-center justify-center py-20">
                            <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-purple-500"></div>
                        </div>
                    ) : templates.length === 0 ? (
                        <div className="text-center py-20 text-gray-400">
                            No templates found. Create some templates first.
                        </div>
                    ) : (
                        <table className="w-full">
                            <thead className="bg-white/5">
                                <tr>
                                    <th className="text-left p-4">Template</th>
                                    <th className="text-center p-4">Sent</th>
                                    <th className="text-center p-4">Replies</th>
                                    <th className="text-center p-4">Reply Rate</th>
                                    <th className="text-center p-4">Rank</th>
                                    <th className="text-center p-4">Score</th>
                                    <th className="text-center p-4">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {templates.map((item, index) => (
                                    <motion.tr
                                        key={item.template._id}
                                        initial={{ opacity: 0, y: 10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ delay: index * 0.05 }}
                                        className="border-t border-white/10 hover:bg-white/5"
                                    >
                                        <td className="p-4">
                                            <p className="font-medium">{item.template.title}</p>
                                            <p className="text-sm text-gray-400">{item.template.category}</p>
                                        </td>
                                        <td className="text-center p-4">{item.performance.sentCount || 0}</td>
                                        <td className="text-center p-4">{item.performance.replyCount || 0}</td>
                                        <td className="text-center p-4">
                                            <span className={item.performance.replyRate > 5 ? 'text-green-400' : 'text-gray-400'}>
                                                {(item.performance.replyRate || 0).toFixed(1)}%
                                            </span>
                                        </td>
                                        <td className="text-center p-4">
                                            <span className={`px-2 py-1 rounded-full text-xs border ${getRankBadge(item.performance.rank)}`}>
                                                {item.performance.rank || 'normal'}
                                            </span>
                                        </td>
                                        <td className="text-center p-4">
                                            <span className="font-mono">{(item.performance.rankScore || 0).toFixed(1)}</span>
                                        </td>
                                        <td className="text-center p-4">
                                            {item.performance.rank === 'retired' ? (
                                                <button
                                                    onClick={() => handleRestore(item.template._id, getTemplateType())}
                                                    className="p-2 hover:bg-green-500/20 rounded-lg text-green-400"
                                                    title="Restore"
                                                >
                                                    <RotateCcw size={18} />
                                                </button>
                                            ) : (
                                                <button
                                                    onClick={() => handleRetire(item.template._id, getTemplateType())}
                                                    className="p-2 hover:bg-red-500/20 rounded-lg text-red-400"
                                                    title="Retire"
                                                >
                                                    <Trash2 size={18} />
                                                </button>
                                            )}
                                        </td>
                                    </motion.tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>
            </motion.div>
        </div>
    );
};

export default TemplateAnalytics;
