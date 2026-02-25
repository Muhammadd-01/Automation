import { useState, useEffect } from 'react';
import axios from '../api/axios';
import { Edit2, Save, X, MessageCircle, Eye, EyeOff, Trash2 } from 'lucide-react';
import { useToast } from '../context/ToastContext';
import ConfirmDialog from '../components/ConfirmDialog';

const WhatsAppTemplates = () => {
    const [templates, setTemplates] = useState([]);
    const [editingId, setEditingId] = useState(null);
    const [editForm, setEditForm] = useState({});
    const [loading, setLoading] = useState(false);
    const [confirmDialog, setConfirmDialog] = useState({
        isOpen: false,
        data: null,
        title: '',
        message: '',
        type: 'info'
    });
    const { addToast } = useToast();

    useEffect(() => {
        fetchTemplates();
    }, []);

    const fetchTemplates = async () => {
        try {
            const { data } = await axios.get('/whatsapp/templates');
            setTemplates(Array.isArray(data) ? data : []);
        } catch (error) {
            addToast('Failed to load templates', 'error');
        }
    };

    const startEdit = (template) => {
        setEditingId(template._id);
        setEditForm({
            title: template.title,
            content: template.content,
            category: template.category,
            sequenceDay: template.sequenceDay,
            active: template.active
        });
    };

    const cancelEdit = () => {
        setEditingId(null);
        setEditForm({});
    };

    const saveEdit = async (id) => {
        setLoading(true);
        try {
            await axios.put(`/whatsapp/templates/${id}`, editForm);
            addToast('Template updated successfully!', 'success');
            setEditingId(null);
            fetchTemplates();
        } catch (error) {
            addToast('Failed to update template', 'error');
        } finally {
            setLoading(false);
        }
    };

    const deleteTemplate = async () => {
        if (!confirmDialog.data) return;

        try {
            await axios.delete(`/whatsapp/templates/${confirmDialog.data}`);
            addToast('Template deleted successfully', 'success');
            fetchTemplates();
            setConfirmDialog({ ...confirmDialog, isOpen: false });
        } catch (error) {
            addToast('Failed to delete template', 'error');
        }
    };

    const confirmDelete = (id) => {
        setConfirmDialog({
            isOpen: true,
            data: id,
            title: 'Delete Template?',
            message: 'Are you sure you want to delete this template? This cannot be undone.',
            type: 'danger',
            action: 'delete'
        });
    };

    const toggleActive = async () => {
        if (!confirmDialog.data) return;
        const { id, currentStatus } = confirmDialog.data;

        try {
            await axios.put(`/whatsapp/templates/${id}`, { active: !currentStatus });
            addToast(`Template ${!currentStatus ? 'activated' : 'deactivated'}`, 'success');
            fetchTemplates();
            setConfirmDialog({ isOpen: false, data: null });
        } catch (error) {
            addToast('Failed to update status', 'error');
        }
    };

    const confirmToggle = (id, currentStatus) => {
        setConfirmDialog({
            isOpen: true,
            data: { id, currentStatus },
            title: currentStatus ? 'Deactivate Template?' : 'Activate Template?',
            message: `Are you sure you want to ${currentStatus ? 'deactivate' : 'activate'} this template?`,
            type: currentStatus ? 'warning' : 'info',
            action: 'toggle'
        });
    };

    const handleCreate = async () => {
        setLoading(true);
        try {
            await axios.post('/whatsapp/templates', editForm);
            addToast('New template created successfully!', 'success');
            setEditingId(null);
            setEditForm({});
            fetchTemplates();
        } catch (error) {
            addToast('Failed to create template', 'error');
        } finally {
            setLoading(false);
        }
    };

    const startCreate = () => {
        setEditingId('new');
        setEditForm({
            title: '',
            content: 'Hi {name}, ...',
            category: 'general',
            sequenceDay: 0,
            active: true
        });
    };

    return (
        <div className="space-y-6 animate-fade-in-up">
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
                    <div className="flex items-center gap-3">
                        <div className="bg-green-100 p-3 rounded-xl">
                            <MessageCircle className="text-green-600" size={28} />
                        </div>
                        <div>
                            <h2 className="text-2xl font-bold text-slate-800">WhatsApp Templates</h2>
                            <p className="text-slate-500 text-sm">Manage automated WhatsApp messages</p>
                        </div>
                    </div>
                    <button
                        onClick={startCreate}
                        className="bg-green-600 text-white px-5 py-2.5 rounded-xl font-semibold shadow-lg shadow-green-500/20 hover:bg-green-700 transition-all active:scale-95 flex items-center gap-2"
                    >
                        <Edit2 size={18} /> Create New Template
                    </button>
                </div>

                <div className="space-y-4">
                    {editingId === 'new' && (
                        <div className="border-2 border-green-500 rounded-xl p-5 shadow-md bg-green-50/20">
                            <h3 className="font-bold text-lg mb-4 text-green-800">Create New Template</h3>
                            <div className="space-y-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-semibold text-slate-600 mb-2">Title</label>
                                        <input
                                            type="text"
                                            value={editForm.title}
                                            onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                                            className="w-full border border-slate-200 rounded-lg px-4 py-2 focus:ring-2 focus:ring-green-500/20 outline-none"
                                            placeholder="Template Name"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-semibold text-slate-600 mb-2">Category (Service ID)</label>
                                        <input
                                            type="text"
                                            value={editForm.category}
                                            onChange={(e) => setEditForm({ ...editForm, category: e.target.value.toLowerCase().replace(/\s+/g, '_') })}
                                            className="w-full border border-slate-200 rounded-lg px-4 py-2 focus:ring-2 focus:ring-green-500/20 outline-none lowercase"
                                            placeholder="e.g. video_editing"
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-semibold text-slate-600 mb-2">Sequence Day</label>
                                        <input
                                            type="number"
                                            value={editForm.sequenceDay}
                                            onChange={(e) => setEditForm({ ...editForm, sequenceDay: parseInt(e.target.value) })}
                                            className="w-full border border-slate-200 rounded-lg px-4 py-2 focus:ring-2 focus:ring-green-500/20 outline-none"
                                            min="0"
                                        />
                                        <p className="text-xs text-slate-400 mt-1">0 = Send Immediately upon adding contact.</p>
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-semibold text-slate-600 mb-2">
                                        Message Content
                                        <span className="text-xs text-slate-400 ml-2">Use {'{name}'}, {'{businessName}'}, {'{service}'}</span>
                                    </label>
                                    <textarea
                                        value={editForm.content}
                                        onChange={(e) => setEditForm({ ...editForm, content: e.target.value })}
                                        rows={6}
                                        className="w-full border border-slate-200 rounded-lg px-4 py-3 focus:ring-2 focus:ring-green-500/20 outline-none font-mono text-sm"
                                        placeholder="Hello {name}, ..."
                                    />
                                </div>

                                <div className="flex gap-3 justify-end">
                                    <button
                                        onClick={cancelEdit}
                                        className="px-6 py-2 rounded-lg font-semibold text-slate-600 hover:bg-slate-100 transition-all border border-slate-200"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        onClick={handleCreate}
                                        disabled={loading}
                                        className="px-6 py-2 rounded-lg font-semibold text-white bg-green-600 hover:bg-green-700 transition-all shadow-lg shadow-green-500/20"
                                    >
                                        {loading ? 'Creating...' : 'Create Template'}
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}

                    {templates.map((template) => {
                        const isEditing = editingId === template._id;

                        return (
                            <div key={template._id} className="border border-slate-200 rounded-xl p-5 hover:shadow-md transition-all">
                                {isEditing ? (
                                    <div className="space-y-4">
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <div>
                                                <label className="block text-sm font-semibold text-slate-600 mb-2">Title</label>
                                                <input
                                                    type="text"
                                                    value={editForm.title}
                                                    onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                                                    className="w-full border border-slate-200 rounded-lg px-4 py-2 focus:ring-2 focus:ring-green-500/20 outline-none"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-sm font-semibold text-slate-600 mb-2">Category</label>
                                                <input
                                                    type="text"
                                                    value={editForm.category}
                                                    onChange={(e) => setEditForm({ ...editForm, category: e.target.value })}
                                                    className="w-full border border-slate-200 rounded-lg px-4 py-2 focus:ring-2 focus:ring-green-500/20 outline-none capitalize"
                                                    readOnly
                                                />
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <div>
                                                <label className="block text-sm font-semibold text-slate-600 mb-2">Sequence Day</label>
                                                <input
                                                    type="number"
                                                    value={editForm.sequenceDay}
                                                    onChange={(e) => setEditForm({ ...editForm, sequenceDay: parseInt(e.target.value) })}
                                                    className="w-full border border-slate-200 rounded-lg px-4 py-2 focus:ring-2 focus:ring-green-500/20 outline-none"
                                                />
                                            </div>
                                        </div>

                                        <div>
                                            <label className="block text-sm font-semibold text-slate-600 mb-2">Message Content</label>
                                            <textarea
                                                value={editForm.content}
                                                onChange={(e) => setEditForm({ ...editForm, content: e.target.value })}
                                                rows={6}
                                                className="w-full border border-slate-200 rounded-lg px-4 py-3 focus:ring-2 focus:ring-green-500/20 outline-none font-mono text-sm"
                                            />
                                        </div>

                                        <div className="flex gap-3 justify-end">
                                            <button
                                                onClick={cancelEdit}
                                                className="px-6 py-2 rounded-lg font-semibold text-slate-600 hover:bg-slate-100 transition-all border border-slate-200"
                                            >
                                                <X size={18} className="inline mr-2" />
                                                Cancel
                                            </button>
                                            <button
                                                onClick={() => saveEdit(template._id)}
                                                disabled={loading}
                                                className="px-6 py-2 rounded-lg font-semibold text-white bg-green-600 hover:bg-green-700 transition-all shadow-lg shadow-green-500/20"
                                            >
                                                <Save size={18} className="inline mr-2" />
                                                {loading ? 'Saving...' : 'Save Changes'}
                                            </button>
                                        </div>
                                    </div>
                                ) : (
                                    <div>
                                        <div className="flex justify-between items-start mb-3">
                                            <div className="flex-1">
                                                <h3 className="text-lg font-bold text-slate-800 mb-1">{template.title}</h3>
                                                <div className="flex gap-2 items-center">
                                                    <span className="text-xs bg-green-100 text-green-700 px-3 py-1 rounded-full font-semibold capitalize">
                                                        {template.category.replace(/_/g, ' ')}
                                                    </span>
                                                    <span className="text-xs bg-slate-100 text-slate-600 px-3 py-1 rounded-full font-semibold">
                                                        Day {template.sequenceDay}
                                                    </span>
                                                    <span className={`text-xs px-3 py-1 rounded-full font-semibold ${template.active ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-600'}`}>
                                                        {template.active ? 'Active' : 'Inactive'}
                                                    </span>
                                                </div>
                                            </div>
                                            <div className="flex gap-2">
                                                <button
                                                    onClick={() => confirmDelete(template._id)}
                                                    className="p-2 bg-red-50 hover:bg-red-100 text-red-500 rounded-lg transition-all"
                                                    title="Delete Template"
                                                >
                                                    <Trash2 size={18} />
                                                </button>
                                                <button
                                                    onClick={() => confirmToggle(template._id, template.active)}
                                                    className={`p-2 rounded-lg transition-all ${template.active ? 'bg-green-100 hover:bg-green-200 text-green-600' : 'bg-slate-100 hover:bg-slate-200 text-slate-400'}`}
                                                    title={template.active ? 'Deactivate' : 'Activate'}
                                                >
                                                    {template.active ? <Eye size={18} /> : <EyeOff size={18} />}
                                                </button>
                                                <button
                                                    onClick={() => startEdit(template)}
                                                    className="p-2 bg-green-100 hover:bg-green-200 text-green-600 rounded-lg transition-all"
                                                >
                                                    <Edit2 size={18} />
                                                </button>
                                            </div>
                                        </div>
                                        <div className="bg-slate-50 p-4 rounded-lg border border-slate-100 mt-3">
                                            <p className="text-xs text-slate-500 mb-2 font-semibold">Preview:</p>
                                            <p className="text-sm text-slate-600 whitespace-pre-wrap">
                                                {template.content.length > 200 ? template.content.substring(0, 200) + '...' : template.content}
                                            </p>
                                        </div>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>

            <ConfirmDialog
                isOpen={confirmDialog.isOpen}
                onClose={() => setConfirmDialog({ ...confirmDialog, isOpen: false })}
                onConfirm={confirmDialog.action === 'delete' ? deleteTemplate : toggleActive}
                title={confirmDialog.title}
                message={confirmDialog.message}
                type={confirmDialog.type}
            />
        </div>
    );
};

export default WhatsAppTemplates;
