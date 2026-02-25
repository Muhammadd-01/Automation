import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import {
    FlaskConical, Play, Pause, Trophy, TrendingUp,
    Plus, X, Check, BarChart3
} from 'lucide-react';
import toast from 'react-hot-toast';

const ABTesting = () => {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [tests, setTests] = useState([]);
    const [summary, setSummary] = useState(null);
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [templates, setTemplates] = useState([]);
    const [formData, setFormData] = useState({
        name: '',
        service: '',
        platform: 'whatsapp',
        templateAId: '',
        templateBId: ''
    });

    const API_URL = import.meta.env.VITE_API_URL ? `${import.meta.env.VITE_API_URL}/api` : 'http://localhost:5001/api';

    useEffect(() => {
        const token = localStorage.getItem('token');
        if (!token) {
            navigate('/login');
            return;
        }
        fetchTests();
        fetchSummary();
    }, []);

    const fetchTests = async () => {
        try {
            setLoading(true);
            const token = localStorage.getItem('token');
            const { data } = await axios.get(`${API_URL}/ab-tests`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setTests(data);
        } catch (error) {
            console.error('Error fetching tests:', error);
        } finally {
            setLoading(false);
        }
    };

    const fetchSummary = async () => {
        try {
            const token = localStorage.getItem('token');
            const { data } = await axios.get(`${API_URL}/ab-tests/summary`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setSummary(data);
        } catch (error) {
            console.error('Error fetching summary:', error);
        }
    };

    const fetchTemplates = async (platform) => {
        try {
            const token = localStorage.getItem('token');
            let endpoint;
            switch (platform) {
                case 'whatsapp': endpoint = '/whatsapp/templates'; break;
                case 'instagram': endpoint = '/instagram/templates'; break;
                case 'email': endpoint = '/campaigns'; break;
            }
            const { data } = await axios.get(`${API_URL}${endpoint}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setTemplates(data);
        } catch (error) {
            console.error('Error fetching templates:', error);
        }
    };

    const handlePlatformChange = (platform) => {
        setFormData({ ...formData, platform, templateAId: '', templateBId: '' });
        fetchTemplates(platform);
    };

    const handleCreateTest = async () => {
        try {
            const token = localStorage.getItem('token');
            await axios.post(`${API_URL}/ab-tests`, formData, {
                headers: { Authorization: `Bearer ${token}` }
            });
            toast.success('A/B Test created!');
            setShowCreateModal(false);
            setFormData({ name: '', service: '', platform: 'whatsapp', templateAId: '', templateBId: '' });
            fetchTests();
            fetchSummary();
        } catch (error) {
            toast.error(error.response?.data?.error || 'Failed to create test');
        }
    };

    const handleCompleteTest = async (testId) => {
        try {
            const token = localStorage.getItem('token');
            await axios.put(`${API_URL}/ab-tests/${testId}/complete`, {}, {
                headers: { Authorization: `Bearer ${token}` }
            });
            toast.success('Test completed!');
            fetchTests();
            fetchSummary();
        } catch (error) {
            toast.error('Failed to complete test');
        }
    };

    const handleCancelTest = async (testId) => {
        try {
            const token = localStorage.getItem('token');
            await axios.put(`${API_URL}/ab-tests/${testId}/cancel`, {}, {
                headers: { Authorization: `Bearer ${token}` }
            });
            toast.success('Test cancelled');
            fetchTests();
            fetchSummary();
        } catch (error) {
            toast.error('Failed to cancel test');
        }
    };

    const getStatusBadge = (status) => {
        const badges = {
            pending: 'bg-yellow-100 text-yellow-800',
            running: 'bg-blue-100 text-blue-800',
            completed: 'bg-green-100 text-green-800',
            cancelled: 'bg-gray-100 text-gray-800'
        };
        return badges[status] || badges.pending;
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-gray-900 text-white p-6">
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="max-w-7xl mx-auto"
            >
                {/* Header */}
                <div className="flex justify-between items-center mb-8">
                    <div>
                        <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
                            A/B Template Testing
                        </h1>
                        <p className="text-gray-400 mt-2">Test which templates perform best with real data</p>
                    </div>
                    <button
                        onClick={() => {
                            setShowCreateModal(true);
                            fetchTemplates('whatsapp');
                        }}
                        className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
                    >
                        <Plus size={18} />
                        Create A/B Test
                    </button>
                </div>

                {/* Summary Cards */}
                {summary && (
                    <div className="grid grid-cols-4 gap-6 mb-8">
                        <motion.div whileHover={{ scale: 1.02 }} className="bg-white/10 backdrop-blur-lg rounded-xl p-6 border border-white/20">
                            <FlaskConical className="text-blue-400 mb-2" size={28} />
                            <p className="text-3xl font-bold">{summary.total}</p>
                            <p className="text-gray-400">Total Tests</p>
                        </motion.div>
                        <motion.div whileHover={{ scale: 1.02 }} className="bg-white/10 backdrop-blur-lg rounded-xl p-6 border border-white/20">
                            <Play className="text-green-400 mb-2" size={28} />
                            <p className="text-3xl font-bold">{summary.running}</p>
                            <p className="text-gray-400">Running</p>
                        </motion.div>
                        <motion.div whileHover={{ scale: 1.02 }} className="bg-white/10 backdrop-blur-lg rounded-xl p-6 border border-white/20">
                            <Trophy className="text-yellow-400 mb-2" size={28} />
                            <p className="text-3xl font-bold">{summary.completed}</p>
                            <p className="text-gray-400">Completed</p>
                        </motion.div>
                        <motion.div whileHover={{ scale: 1.02 }} className="bg-white/10 backdrop-blur-lg rounded-xl p-6 border border-white/20">
                            <TrendingUp className="text-purple-400 mb-2" size={28} />
                            <p className="text-3xl font-bold">{summary.averageImprovement?.toFixed(1)}%</p>
                            <p className="text-gray-400">Avg. Improvement</p>
                        </motion.div>
                    </div>
                )}

                {/* Tests List */}
                <div className="bg-white/10 backdrop-blur-lg rounded-xl border border-white/20 overflow-hidden">
                    {loading ? (
                        <div className="flex items-center justify-center py-20">
                            <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-blue-500"></div>
                        </div>
                    ) : tests.length === 0 ? (
                        <div className="text-center py-20 text-gray-400">
                            <FlaskConical size={48} className="mx-auto mb-4 opacity-50" />
                            <p>No A/B tests yet. Create one to start optimizing!</p>
                        </div>
                    ) : (
                        <div className="divide-y divide-white/10">
                            {tests.map((test, index) => (
                                <motion.div
                                    key={test._id}
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: index * 0.05 }}
                                    className="p-6 hover:bg-white/5"
                                >
                                    <div className="flex justify-between items-start">
                                        <div>
                                            <div className="flex items-center gap-3 mb-2">
                                                <h3 className="text-lg font-semibold">{test.name}</h3>
                                                <span className={`px-2 py-1 rounded text-xs ${getStatusBadge(test.status)}`}>
                                                    {test.status}
                                                </span>
                                                <span className="px-2 py-1 bg-white/10 rounded text-xs capitalize">
                                                    {test.platform}
                                                </span>
                                            </div>
                                            <p className="text-gray-400 text-sm mb-4">{test.service}</p>

                                            <div className="grid grid-cols-2 gap-4">
                                                <div className={`p-4 rounded-lg border ${test.winnerVariant === 'A' ? 'border-green-500 bg-green-500/10' : 'border-white/20 bg-white/5'}`}>
                                                    <div className="flex items-center justify-between mb-2">
                                                        <span className="font-medium">Variant A</span>
                                                        {test.winnerVariant === 'A' && <Trophy className="text-green-400" size={18} />}
                                                    </div>
                                                    <p className="text-sm text-gray-400">{test.templateA?.title || 'Template A'}</p>
                                                    <div className="mt-2 text-xs">
                                                        <span>Sent: {test.metricsA.sentCount}</span>
                                                        <span className="mx-2">|</span>
                                                        <span>Replies: {test.metricsA.replyCount}</span>
                                                        <span className="mx-2">|</span>
                                                        <span className="text-green-400">{test.metricsA.replyRate.toFixed(1)}%</span>
                                                    </div>
                                                </div>
                                                <div className={`p-4 rounded-lg border ${test.winnerVariant === 'B' ? 'border-green-500 bg-green-500/10' : 'border-white/20 bg-white/5'}`}>
                                                    <div className="flex items-center justify-between mb-2">
                                                        <span className="font-medium">Variant B</span>
                                                        {test.winnerVariant === 'B' && <Trophy className="text-green-400" size={18} />}
                                                    </div>
                                                    <p className="text-sm text-gray-400">{test.templateB?.title || 'Template B'}</p>
                                                    <div className="mt-2 text-xs">
                                                        <span>Sent: {test.metricsB.sentCount}</span>
                                                        <span className="mx-2">|</span>
                                                        <span>Replies: {test.metricsB.replyCount}</span>
                                                        <span className="mx-2">|</span>
                                                        <span className="text-green-400">{test.metricsB.replyRate.toFixed(1)}%</span>
                                                    </div>
                                                </div>
                                            </div>

                                            {test.analysis?.recommendation && (
                                                <p className="mt-4 text-sm text-cyan-400">{test.analysis.recommendation}</p>
                                            )}
                                        </div>

                                        {test.status === 'running' && (
                                            <div className="flex gap-2">
                                                <button
                                                    onClick={() => handleCompleteTest(test._id)}
                                                    className="p-2 bg-green-500/20 hover:bg-green-500/30 rounded-lg text-green-400"
                                                    title="Complete Test"
                                                >
                                                    <Check size={18} />
                                                </button>
                                                <button
                                                    onClick={() => handleCancelTest(test._id)}
                                                    className="p-2 bg-red-500/20 hover:bg-red-500/30 rounded-lg text-red-400"
                                                    title="Cancel Test"
                                                >
                                                    <X size={18} />
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                </motion.div>
                            ))}
                        </div>
                    )}
                </div>
            </motion.div>

            {/* Create Modal */}
            {showCreateModal && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                    <motion.div
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="bg-gray-800 rounded-xl p-6 w-full max-w-md"
                    >
                        <h2 className="text-xl font-bold mb-4">Create A/B Test</h2>

                        <div className="space-y-4">
                            <input
                                type="text"
                                placeholder="Test Name"
                                value={formData.name}
                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                className="w-full p-3 bg-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                            <input
                                type="text"
                                placeholder="Service (e.g., web_development)"
                                value={formData.service}
                                onChange={(e) => setFormData({ ...formData, service: e.target.value })}
                                className="w-full p-3 bg-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                            <select
                                value={formData.platform}
                                onChange={(e) => handlePlatformChange(e.target.value)}
                                className="w-full p-3 bg-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                            >
                                <option value="whatsapp">WhatsApp</option>
                                <option value="instagram">Instagram</option>
                                <option value="email">Email</option>
                            </select>
                            <select
                                value={formData.templateAId}
                                onChange={(e) => setFormData({ ...formData, templateAId: e.target.value })}
                                className="w-full p-3 bg-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                            >
                                <option value="">Select Template A</option>
                                {templates.map(t => (
                                    <option key={t._id} value={t._id}>{t.title}</option>
                                ))}
                            </select>
                            <select
                                value={formData.templateBId}
                                onChange={(e) => setFormData({ ...formData, templateBId: e.target.value })}
                                className="w-full p-3 bg-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                            >
                                <option value="">Select Template B</option>
                                {templates.filter(t => t._id !== formData.templateAId).map(t => (
                                    <option key={t._id} value={t._id}>{t.title}</option>
                                ))}
                            </select>
                        </div>

                        <div className="flex gap-3 mt-6">
                            <button
                                onClick={() => setShowCreateModal(false)}
                                className="flex-1 p-3 bg-gray-600 hover:bg-gray-500 rounded-lg"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleCreateTest}
                                className="flex-1 p-3 bg-blue-600 hover:bg-blue-500 rounded-lg"
                            >
                                Create Test
                            </button>
                        </div>
                    </motion.div>
                </div>
            )}
        </div>
    );
};

export default ABTesting;
