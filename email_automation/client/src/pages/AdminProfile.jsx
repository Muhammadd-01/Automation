import { useState, useEffect, useRef } from 'react';
import axios from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { User, Mail, Phone, Lock, Save, Camera, ArrowUpCircle } from 'lucide-react';
import { useToast } from '../context/ToastContext';

const AdminProfile = () => {
    const { user } = useAuth();
    const { addToast } = useToast();
    const fileInputRef = useRef(null);

    // Profile State
    const [profile, setProfile] = useState({
        name: '',
        email: '',
        phone: '',
        image: '',
        password: ''
    });
    const [selectedImage, setSelectedImage] = useState(null);
    const [previewImage, setPreviewImage] = useState('');
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        fetchProfile();
    }, [user]);

    const fetchProfile = async () => {
        try {
            const { data } = await axios.get('/auth/profile');
            setProfile({ ...data, password: '' });
        } catch (error) {
            console.error(error);
        }
    };

    const handleImageChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setSelectedImage(file);
            setPreviewImage(URL.createObjectURL(file));
        }
    };

    const handleProfileUpdate = async (e) => {
        e.preventDefault();
        setLoading(true);

        const formData = new FormData();
        formData.append('name', profile.name);
        formData.append('email', profile.email);
        formData.append('phone', profile.phone);
        if (profile.password) formData.append('password', profile.password);
        if (selectedImage) {
            formData.append('image', selectedImage);
        } else {
            formData.append('image', profile.image); // Keep existing URL request if no new file
        }

        try {
            const { data } = await axios.put('/auth/profile', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            addToast('Profile updated successfully', 'success');
            // Update local storage to update UI immediately
            localStorage.setItem('userInfo', JSON.stringify(data));
            localStorage.setItem('token', data.token);
            // Reload to refresh context
            window.location.reload();
        } catch (error) {
            addToast(error.response?.data?.message || 'Update failed', 'error');
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="space-y-8 animate-fade-in-up">
            {/* Profile Section */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-8">
                <div className="flex items-center gap-3 mb-6 border-b pb-4 border-slate-100">
                    <div className="bg-blue-100 p-2 rounded-lg text-blue-600">
                        <User size={24} />
                    </div>
                    <div>
                        <h3 className="text-xl font-bold text-slate-800">My Profile</h3>
                        <p className="text-slate-500 text-sm">Manage your account details and settings</p>
                    </div>
                </div>

                <form onSubmit={handleProfileUpdate} className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    {/* Left Column - Image */}
                    <div className="md:col-span-1 space-y-6">
                        <div className="flex flex-col items-center">
                            <div className="relative group w-48 h-48">
                                <div className="w-full h-full rounded-full overflow-hidden border-4 border-slate-100 shadow-xl ring-offset-2 ring-2 ring-blue-500/20">
                                    <img
                                        src={previewImage || profile.image || `https://ui-avatars.com/api/?name=${profile.name}&background=0D8ABC&color=fff`}
                                        alt="Profile"
                                        className="w-full h-full object-cover"
                                    />
                                </div>
                                <div
                                    onClick={() => fileInputRef.current.click()}
                                    className="absolute inset-0 bg-black/40 rounded-full opacity-0 group-hover:opacity-100 transition-all duration-300 flex flex-col items-center justify-center cursor-pointer backdrop-blur-sm"
                                >
                                    <Camera className="text-white mb-2" size={32} />
                                    <span className="text-white text-xs font-semibold uppercase tracking-wider">Change Photo</span>
                                </div>
                            </div>
                            <input
                                type="file"
                                ref={fileInputRef}
                                onChange={handleImageChange}
                                accept="image/*"
                                className="hidden"
                            />
                            <button
                                type="button"
                                onClick={() => fileInputRef.current.click()}
                                className="mt-6 text-blue-600 font-semibold text-sm flex items-center gap-2 hover:bg-blue-50 px-4 py-2 rounded-lg transition-colors"
                            >
                                <ArrowUpCircle size={16} /> Upload New Picture
                            </button>
                        </div>
                    </div>

                    {/* Right Column - Details */}
                    <div className="md:col-span-2 space-y-5">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            <div className="space-y-2">
                                <label className="text-sm font-semibold text-slate-600 flex items-center gap-2">
                                    <User size={16} /> Full Name
                                </label>
                                <input
                                    type="text"
                                    value={profile.name}
                                    onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                                    className="w-full border border-slate-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all"
                                />
                            </div>

                            <div className="space-y-2">
                                <label className="text-sm font-semibold text-slate-600 flex items-center gap-2">
                                    <Phone size={16} /> Phone Number
                                </label>
                                <input
                                    type="text"
                                    value={profile.phone}
                                    onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                                    className="w-full border border-slate-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all"
                                    placeholder="+1 234 567 890"
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-semibold text-slate-600 flex items-center gap-2">
                                <Lock size={16} /> New Password
                            </label>
                            <input
                                type="password"
                                value={profile.password}
                                onChange={(e) => setProfile({ ...profile, password: e.target.value })}
                                className="w-full border border-slate-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all"
                                placeholder="Leave blank to keep current"
                            />
                            <p className="text-xs text-slate-400">Only fill this if you want to change your password.</p>
                        </div>

                        <div className="pt-4">
                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full md:w-auto px-8 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold py-3.5 rounded-xl transition-all shadow-lg shadow-blue-500/20 flex items-center justify-center gap-2 active:scale-95"
                            >
                                <Save size={18} /> {loading ? 'Saving Changes...' : 'Save Profile Changes'}
                            </button>
                        </div>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default AdminProfile;
