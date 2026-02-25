import { useState, useEffect } from 'react';
import axios from '../api/axios';
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';
import { Trash2, Plus, Calendar, Tag } from 'lucide-react';

const Campaigns = () => {
    const [campaigns, setCampaigns] = useState([]);
    const [showForm, setShowForm] = useState(false);
    const [formData, setFormData] = useState({
        title: '',
        content: '',
        category: 'web_application',
        sequenceDay: 0
    });

    const fetchCampaigns = async () => {
        try {
            const { data } = await axios.get('/campaigns');
            setCampaigns(Array.isArray(data) ? data : []);
        } catch (error) {
            console.error('Error fetching campaigns:', error);
            setCampaigns([]);
        }
    };

    useEffect(() => {
        fetchCampaigns();
    }, []);

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            await axios.post('/campaigns', formData);
            setShowForm(false);
            setFormData({ title: '', content: '', category: 'web_application', sequenceDay: 0 });
            fetchCampaigns();
            alert('Campaign created successfully!');
        } catch (error) {
            alert('Error creating campaign');
        }
    };

    const handleDelete = async (id) => {
        if (confirm('Are you sure you want to delete this campaign?')) {
            await axios.delete(`/campaigns/${id}`);
            fetchCampaigns();
        }
    };

    const modules = {
        toolbar: [
            [{ 'header': [1, 2, false] }],
            ['bold', 'italic', 'underline', 'strike', 'blockquote'],
            [{ 'color': [] }, { 'background': [] }],
            [{ 'list': 'ordered' }, { 'list': 'bullet' }, { 'indent': '-1' }, { 'indent': '+1' }],
            ['link', 'image'],
            ['clean']
        ],
    };

    const categories = [
        { id: 'web_application', label: 'Web Application' },
        { id: 'mobile_application', label: 'Mobile Application' },
        { id: 'vector_art', label: 'Vector Art' },
        { id: 'seo_marketing', label: 'SEO Marketing' },
        { id: 'digital_marketing', label: 'Digital Marketing' },
        { id: 'content_writing', label: 'Content Writing' },
        { id: 'ecommerce', label: 'E-Commerce' },
        { id: 'ui_ux_design', label: 'UI/UX Design' },
    ];

    return (
        <div className="space-y-8">
            <div className="flex justify-between items-center bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                <div>
                    <h2 className="text-2xl font-bold text-slate-800">Email Campaigns</h2>
                    <p className="text-slate-500 mt-1">Manage templates and sequences</p>
                </div>
                <button
                    onClick={() => setShowForm(!showForm)}
                    className={`px-6 py-3 rounded-xl flex items-center gap-2 font-bold transition-all ${showForm
                        ? 'bg-red-50 text-red-600 hover:bg-red-100'
                        : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-lg shadow-indigo-500/30'
                        }`}
                >
                    {showForm ? 'Cancel Creation' : <><Plus size={20} /> New Campaign</>}
                </button>
            </div>

            {showForm && (
                <div className="bg-white p-8 rounded-2xl shadow-lg border border-slate-100 animate-fade-in-down">
                    <h3 className="text-xl font-bold text-slate-800 mb-6">Create New Campaign</h3>
                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="space-y-2">
                                <label className="text-sm font-semibold text-slate-600">Campaign Title</label>
                                <input
                                    type="text"
                                    className="w-full border border-slate-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all"
                                    placeholder="Welcome Email - Web Dev"
                                    value={formData.title}
                                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                                    required
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-semibold text-slate-600">Target Category</label>
                                <select
                                    className="w-full border border-slate-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all bg-white"
                                    value={formData.category}
                                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                                >
                                    {categories.map(cat => (
                                        <option key={cat.id} value={cat.id}>{cat.label}</option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <div className="p-4 bg-indigo-50 rounded-xl border border-indigo-100">
                            <label className="block text-sm font-bold text-indigo-900 mb-2">Sequence Timing</label>
                            <div className="flex items-center gap-4">
                                <div className="relative">
                                    <input
                                        type="number"
                                        min="0"
                                        className="w-24 border border-indigo-200 rounded-lg px-4 py-2 focus:ring-2 focus:ring-indigo-500/20 outline-none font-bold text-lg text-indigo-700"
                                        value={formData.sequenceDay}
                                        onChange={(e) => setFormData({ ...formData, sequenceDay: Number(e.target.value) })}
                                        required
                                    />
                                    <span className="absolute right-3 top-2.5 text-xs font-bold text-indigo-300">DAY</span>
                                </div>
                                <span className="text-indigo-600 text-sm font-medium">
                                    {formData.sequenceDay === 0 ? "(Sends Immediately on Signup)" : `(Sends ${formData.sequenceDay} days after signup)`}
                                </span>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-semibold text-slate-600">Email Content Template</label>
                            <div className="border rounded-xl overflow-hidden focus-within:ring-2 focus-within:ring-indigo-500/20 transition-all bg-white">
                                <ReactQuill
                                    theme="snow"
                                    value={formData.content}
                                    onChange={(value) => setFormData({ ...formData, content: value })}
                                    modules={modules}
                                    className="h-64 mb-12"
                                />
                            </div>
                        </div>

                        <div className="pt-4 flex justify-end">
                            <button type="submit" className="bg-green-600 text-white px-8 py-3 rounded-xl hover:bg-green-700 font-bold shadow-lg shadow-green-500/20 transition-all transform hover:scale-105">
                                Save Campaign Template
                            </button>
                        </div>
                    </form>
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {campaigns.map((campaign) => (
                    <div key={campaign._id} className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 hover:shadow-lg transition-all group relative overflow-hidden">
                        <div className="absolute top-0 left-0 w-1 h-full bg-gradient-to-b from-indigo-500 to-purple-500"></div>

                        <div className="flex justify-between items-start mb-4">
                            <span className="px-3 py-1 bg-slate-100 text-slate-600 text-xs font-bold rounded-full uppercase tracking-wider flex items-center gap-1">
                                <Tag size={12} />
                                {campaign.category.replace('_', ' ')}
                            </span>
                            <button
                                onClick={() => handleDelete(campaign._id)}
                                className="text-slate-300 hover:text-red-500 transition-colors bg-slate-50 p-2 rounded-full hover:bg-red-50"
                            >
                                <Trash2 size={18} />
                            </button>
                        </div>

                        <h3 className="text-lg font-bold text-slate-800 mb-2 line-clamp-2 leading-tight min-h-[3rem]">
                            {campaign.title}
                        </h3>

                        <div className="flex items-center gap-2 mt-4 text-sm text-slate-500 bg-slate-50 p-3 rounded-lg border border-slate-100">
                            <Calendar size={16} className="text-indigo-500" />
                            <span className="font-semibold text-slate-700">Sequence Day: {campaign.sequenceDay}</span>
                        </div>
                    </div>
                ))}
            </div>

            {campaigns.length === 0 && !showForm && (
                <div className="text-center py-20 bg-white rounded-2xl border border-dashed border-slate-300">
                    <p className="text-slate-400 font-medium">No campaigns found. Start creating!</p>
                </div>
            )}
        </div>
    );
};

export default Campaigns;
