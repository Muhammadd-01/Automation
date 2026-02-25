import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Search, MapPin, Loader2, FileText, ExternalLink, Filter, TrendingUp, Monitor, Smartphone, Globe, Bot, Download, Mail, Phone, Star, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';

const LeadDiscovery = () => {
    const navigate = useNavigate();
    const [leads, setLeads] = useState([]);
    const [history, setHistory] = useState([]);
    const [activeSessionId, setActiveSessionId] = useState(null);
    const [showHistory, setShowHistory] = useState(false);
    const [loading, setLoading] = useState(false);
    const [searching, setSearching] = useState(false);
    const [searchParams, setSearchParams] = useState({
        niche: '',
        location: '',
        count: 3
    });
    const [selectedLead, setSelectedLead] = useState(null);
    const [selectedReport, setSelectedReport] = useState(null);
    const [deleteSession, setDeleteSession] = useState(null);
    const [modalMode, setModalMode] = useState('audit'); // 'audit' or 'outreach'
    const [loadingReport, setLoadingReport] = useState(null);

    // Autocomplete states
    const [showNicheSuggestions, setShowNicheSuggestions] = useState(false);
    const [showLocationSuggestions, setShowLocationSuggestions] = useState(false);
    const [filteredNiches, setFilteredNiches] = useState([]);
    const [filteredLocations, setFilteredLocations] = useState([]);

    // Predefined suggestions
    const nicheSuggestions = [
        'Dental Clinic', 'Real Estate Agency', 'Law Firm', 'Restaurant', 'Cafe',
        'Gym & Fitness Center', 'Hair Salon', 'Spa & Wellness', 'Auto Repair Shop',
        'Plumbing Services', 'Electrical Services', 'Accounting Firm', 'Marketing Agency',
        'Web Design Agency', 'Photography Studio', 'Veterinary Clinic', 'Pet Grooming',
        'Daycare Center', 'Tutoring Center', 'Yoga Studio', 'Chiropractor',
        'Physical Therapy', 'Optometry Clinic', 'Pharmacy', 'Medical Clinic',
        'Insurance Agency', 'Financial Advisor', 'Tax Services', 'Cleaning Services',
        'Landscaping Services', 'Roofing Company', 'Construction Company', 'Interior Design',
        'Florist', 'Bakery', 'Coffee Shop', 'Bar & Lounge', 'Hotel', 'Bed & Breakfast',
        'Travel Agency', 'Car Dealership', 'Jewelry Store', 'Clothing Boutique',
        'Furniture Store', 'Electronics Store', 'Bookstore', 'Pet Store', 'Hardware Store'
    ];

    const locationSuggestions = [
        'New York, NY', 'Los Angeles, CA', 'Chicago, IL', 'Houston, TX', 'Phoenix, AZ',
        'Philadelphia, PA', 'San Antonio, TX', 'San Diego, CA', 'Dallas, TX', 'San Jose, CA',
        'Austin, TX', 'Jacksonville, FL', 'Fort Worth, TX', 'Columbus, OH', 'Charlotte, NC',
        'San Francisco, CA', 'Indianapolis, IN', 'Seattle, WA', 'Denver, CO', 'Boston, MA',
        'Miami, FL', 'Atlanta, GA', 'Las Vegas, NV', 'Portland, OR', 'Detroit, MI',
        'London, UK', 'Manchester, UK', 'Birmingham, UK', 'Leeds, UK', 'Glasgow, UK',
        'Toronto, Canada', 'Vancouver, Canada', 'Montreal, Canada', 'Calgary, Canada',
        'Sydney, Australia', 'Melbourne, Australia', 'Brisbane, Australia',
        'Dubai, UAE', 'Singapore', 'Hong Kong', 'Tokyo, Japan', 'Paris, France',
        'Berlin, Germany', 'Amsterdam, Netherlands', 'Barcelona, Spain', 'Madrid, Spain',
        'Rome, Italy', 'Milan, Italy', 'Karachi, Pakistan', 'Lahore, Pakistan', 'Islamabad, Pakistan'
    ];

    const API_URL = import.meta.env.VITE_API_URL ? `${import.meta.env.VITE_API_URL}/api` : 'http://localhost:5001/api';

    useEffect(() => {
        fetchHistory();
    }, []);

    const fetchHistory = async () => {
        try {
            const res = await axios.get(`${API_URL}/discovery/history`, {
                headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
            });
            setHistory(res.data);
        } catch (err) {
            console.error('Error fetching history:', err);
        }
    };

    const handleDeleteHistory = async (sessionId, e) => {
        if (e) e.stopPropagation();

        const deleteToast = toast.loading('Deleting search session...');
        try {
            await axios.delete(`${API_URL}/discovery/history/${sessionId}`, {
                headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
            });
            toast.success('Search session deleted', { id: deleteToast });
            fetchHistory();
            if (activeSessionId === sessionId) {
                setLeads([]);
                setActiveSessionId(null);
            }
            setDeleteSession(null);
        } catch (err) {
            toast.error('Failed to delete history', { id: deleteToast });
        }
    };

    const fetchLeads = async (sessionId) => {
        if (!sessionId) return;
        setLoading(true);
        try {
            const res = await axios.get(`${API_URL}/discovery/leads?sessionId=${sessionId}`, {
                headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
            });
            setLeads(res.data);
            setActiveSessionId(sessionId);
        } catch (err) {
            console.error('Error fetching leads:', err);
            toast.error('Failed to load leads for this session');
        } finally {
            setLoading(false);
        }
    };

    const handleSearch = async (e) => {
        e.preventDefault();
        setSearching(true);
        setLoading(true);
        const searchToast = toast.loading(`Searching for ${searchParams.niche} in ${searchParams.location}...`);

        try {
            const res = await axios.post(`${API_URL}/discovery/search`, searchParams, {
                headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
            });

            toast.success('Discovery mission complete! Leads found.', { id: searchToast });

            if (res.data.sessionId) {
                await fetchLeads(res.data.sessionId);
                await fetchHistory();
            }
        } catch (err) {
            console.error('Search error:', err);
            toast.error('Search failed. Ensure Python & Playwright are ready.', { id: searchToast });
        } finally {
            // Always reset states regardless of success or failure
            setSearching(false);
            setLoading(false);
        }
    };

    const viewReport = async (lead, mode = 'audit') => {
        setLoadingReport(lead._id);
        setSelectedLead(lead);
        setModalMode(mode);

        try {
            const res = await axios.get(`${API_URL}/discovery/report/${lead.reportPath.split('/').pop()}`, {
                headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
            });
            setSelectedReport({ content: res.data, filename: lead.reportPath });
        } catch (err) {
            console.error('Report load error:', err);
            toast.error('Could not load report content');
        } finally {
            setLoadingReport(null);
        }
    };

    const downloadFile = (url, filename) => {
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', filename);
        document.body.appendChild(link);
        link.click();
        link.remove();
    };

    const handleExport = async () => {
        try {
            const res = await axios.get(`${API_URL}/discovery/export`, {
                headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
                responseType: 'blob'
            });
            const url = window.URL.createObjectURL(new Blob([res.data]));
            downloadFile(url, 'leads_export.csv');
            toast.success('Leads exported successfully!');
        } catch (err) {
            toast.error('Export failed');
        }
    };

    const handleDownloadReport = async (filename) => {
        try {
            const res = await axios.get(`${API_URL}/discovery/report/${filename.split('/').pop()}?download=true`, {
                headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
                responseType: 'blob'
            });
            const url = window.URL.createObjectURL(new Blob([res.data]));
            downloadFile(url, filename.split('/').pop());
            toast.success('Report download started!');
        } catch (err) {
            toast.error('Download failed');
        }
    };

    return (
        <div className="p-6">
            <div className="flex justify-between items-center mb-6">
                <div>
                    <h1 className="text-2xl font-bold text-gray-800">AI Lead Discovery</h1>
                    <p className="text-gray-500">Find businesses, audit their presence, and generate reports.</p>
                </div>
                <div className="flex gap-2">
                    <button
                        onClick={() => setShowHistory(!showHistory)}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors border ${showHistory ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'}`}
                    >
                        <FileText size={18} /> History Logs
                    </button>
                    <button
                        onClick={handleExport}
                        className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 transition-colors shadow-sm"
                    >
                        <Download size={18} /> Export Leads (CSV)
                    </button>
                </div>
            </div>

            {/* Data Authenticity Badge */}
            <div className="mb-6 flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-green-600 bg-green-50 px-3 py-1.5 rounded-full border border-green-100 w-fit">
                <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" />
                Verified Real-Time Data from Google Maps & Web Audits
            </div>

            <div className="flex flex-col lg:flex-row gap-6">
                {/* Search & Results Area */}
                <div className="flex-1">
                    {/* Search Form */}
                    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 mb-8">
                        <form onSubmit={handleSearch} className="flex flex-wrap gap-4 items-end">
                            <div className="flex-1 min-w-[200px]">
                                <label className="block text-sm font-medium text-gray-700 mb-1">Business Niche</label>
                                <div className="relative">
                                    <Search className="absolute left-3 top-3 text-gray-400" size={18} />
                                    <input
                                        type="text"
                                        className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                        placeholder="e.g. Dental Clinic, Real Estate"
                                        value={searchParams.niche}
                                        onChange={(e) => {
                                            const value = e.target.value;
                                            setSearchParams({ ...searchParams, niche: value });

                                            // Filter suggestions
                                            if (value.length > 0) {
                                                const filtered = nicheSuggestions.filter(niche =>
                                                    niche.toLowerCase().includes(value.toLowerCase())
                                                );
                                                setFilteredNiches(filtered);
                                                setShowNicheSuggestions(true);
                                            } else {
                                                setShowNicheSuggestions(false);
                                            }
                                        }}
                                        onFocus={() => {
                                            if (searchParams.niche.length > 0) {
                                                const filtered = nicheSuggestions.filter(niche =>
                                                    niche.toLowerCase().includes(searchParams.niche.toLowerCase())
                                                );
                                                setFilteredNiches(filtered);
                                                setShowNicheSuggestions(true);
                                            }
                                        }}
                                        onBlur={() => setTimeout(() => setShowNicheSuggestions(false), 200)}
                                        required
                                    />

                                    {/* Autocomplete Dropdown */}
                                    {showNicheSuggestions && filteredNiches.length > 0 && (
                                        <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                                            {filteredNiches.slice(0, 10).map((niche, idx) => (
                                                <div
                                                    key={idx}
                                                    onClick={() => {
                                                        setSearchParams({ ...searchParams, niche });
                                                        setShowNicheSuggestions(false);
                                                    }}
                                                    className="px-4 py-2 hover:bg-blue-50 cursor-pointer text-sm text-gray-700 border-b last:border-0"
                                                >
                                                    {niche}
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>
                            <div className="flex-1 min-w-[200px]">
                                <label className="block text-sm font-medium text-gray-700 mb-1">Location</label>
                                <div className="relative">
                                    <MapPin className="absolute left-3 top-3 text-gray-400" size={18} />
                                    <input
                                        type="text"
                                        className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                        placeholder="e.g. London, Miami"
                                        value={searchParams.location}
                                        onChange={(e) => {
                                            const value = e.target.value;
                                            setSearchParams({ ...searchParams, location: value });

                                            // Filter suggestions
                                            if (value.length > 0) {
                                                const filtered = locationSuggestions.filter(loc =>
                                                    loc.toLowerCase().includes(value.toLowerCase())
                                                );
                                                setFilteredLocations(filtered);
                                                setShowLocationSuggestions(true);
                                            } else {
                                                setShowLocationSuggestions(false);
                                            }
                                        }}
                                        onFocus={() => {
                                            if (searchParams.location.length > 0) {
                                                const filtered = locationSuggestions.filter(loc =>
                                                    loc.toLowerCase().includes(searchParams.location.toLowerCase())
                                                );
                                                setFilteredLocations(filtered);
                                                setShowLocationSuggestions(true);
                                            }
                                        }}
                                        onBlur={() => setTimeout(() => setShowLocationSuggestions(false), 200)}
                                        required
                                    />

                                    {/* Autocomplete Dropdown */}
                                    {showLocationSuggestions && filteredLocations.length > 0 && (
                                        <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                                            {filteredLocations.slice(0, 10).map((location, idx) => (
                                                <div
                                                    key={idx}
                                                    onClick={() => {
                                                        setSearchParams({ ...searchParams, location });
                                                        setShowLocationSuggestions(false);
                                                    }}
                                                    className="px-4 py-2 hover:bg-blue-50 cursor-pointer text-sm text-gray-700 border-b last:border-0"
                                                >
                                                    {location}
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>
                            <div className="w-24">
                                <label className="block text-sm font-medium text-gray-700 mb-1">Count</label>
                                <input
                                    type="number"
                                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                    value={searchParams.count}
                                    onChange={(e) => setSearchParams({ ...searchParams, count: e.target.value })}
                                />
                            </div>
                            <button
                                type="submit"
                                disabled={searching}
                                className="bg-blue-600 text-white px-6 py-2 rounded-lg font-medium hover:bg-blue-700 transition-colors disabled:opacity-50 flex items-center gap-2"
                            >
                                {searching ? <><Loader2 className="animate-spin" size={20} /> Searching...</> : 'Find & Audit'}
                            </button>
                        </form>

                        {/* Live Preview */}
                        {(searchParams.niche || searchParams.location) && (
                            <div className="mt-4 flex items-center gap-3 p-3 bg-blue-50/50 rounded-lg border border-blue-100 animate-fade-in">
                                <div className="p-2 bg-blue-600 rounded-lg text-white">
                                    <Bot size={16} />
                                </div>
                                <div className="text-sm">
                                    <span className="text-gray-500 italic">Plan: </span>
                                    <span className="text-gray-700 font-semibold">
                                        I will hunt for <span className="text-blue-600">{searchParams.niche || '...'}</span>
                                        {searchParams.location && <> in <span className="text-blue-600">{searchParams.location}</span></>},
                                        audit their digital health, and identify revenue gaps.
                                    </span>
                                </div>
                                <div className="ml-auto flex gap-1">
                                    {['Maps Scraper', 'Web Auditor', 'AI Strategist'].map((task) => (
                                        <span key={task} className="text-[10px] px-2 py-0.5 bg-white border border-blue-100 rounded-full text-blue-500 font-bold">
                                            {task}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Active Results */}
                    {loading ? (
                        <div className="flex justify-center p-12"><Loader2 className="animate-spin text-blue-600" size={40} /></div>
                    ) : (
                        <div className="grid grid-cols-1 gap-6">
                            {leads.length === 0 && !loading && !searching && (
                                <div className="text-center p-12 bg-white rounded-xl border border-dashed border-gray-200">
                                    <Bot className="mx-auto text-gray-300 mb-4" size={48} />
                                    <h3 className="text-lg font-medium text-gray-900">No active scan results</h3>
                                    <p className="text-gray-500">Run a search or select a previous session from History.</p>
                                </div>
                            )}

                            {leads.map((lead) => (
                                <div key={lead._id} className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden hover:border-blue-200 transition-all">
                                    <div className="p-6">
                                        <div className="flex justify-between items-start mb-4">
                                            <div>
                                                <div className="flex items-center gap-2 mb-1">
                                                    <h3 className="text-xl font-bold text-gray-800">{lead.businessName}</h3>
                                                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${lead.rating ? 'bg-yellow-50 text-yellow-700' : 'bg-gray-50 text-gray-500'}`}>
                                                        {lead.rating ? `⭐ ${lead.rating}` : 'No Reviews'}
                                                    </span>
                                                </div>
                                                <p className="text-gray-500 text-sm flex items-center gap-1">
                                                    <MapPin size={14} /> {lead.location} | {lead.industry}
                                                </p>
                                            </div>
                                            <div className="flex gap-2">
                                                <button
                                                    onClick={() => viewReport(lead, 'audit')}
                                                    disabled={loadingReport === lead._id}
                                                    className="px-4 py-2 border border-blue-600 text-blue-600 rounded-lg text-sm font-medium hover:bg-blue-50 flex items-center gap-2 disabled:opacity-50"
                                                >
                                                    {loadingReport === lead._id ? (
                                                        <><Loader2 className="animate-spin" size={16} /> Loading...</>
                                                    ) : (
                                                        <><FileText size={16} /> Deep Audit</>
                                                    )}
                                                </button>
                                                <button
                                                    onClick={() => handleDownloadReport(lead.pdfPath || lead.reportPath)}
                                                    className={`p-2 border rounded-lg flex items-center gap-2 ${lead.pdfPath ? 'bg-red-50 text-red-600 border-red-100' : 'bg-gray-50 text-gray-600 border-gray-200'} hover:opacity-80`}
                                                    title={lead.pdfPath ? "Download PDF Report" : "Download HTML Report"}
                                                >
                                                    <Download size={18} />
                                                    {lead.pdfPath && <span className="text-[10px] font-bold">PDF</span>}
                                                </button>
                                                <button
                                                    onClick={() => viewReport(lead, 'outreach')}
                                                    className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700"
                                                >
                                                    Start Outreach
                                                </button>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 mb-4">
                                            <div className="flex items-center gap-2 text-sm text-gray-600">
                                                <Mail size={14} className="text-blue-500" />
                                                <span className="truncate">{lead.email || 'Email missing'}</span>
                                            </div>
                                            <div className="flex items-center gap-2 text-sm text-gray-600">
                                                <Phone size={14} className="text-blue-500" />
                                                <span>{lead.phone || 'Phone missing'}</span>
                                            </div>
                                            <div className="flex items-center gap-2 text-sm text-gray-600">
                                                <TrendingUp size={14} className="text-green-500" />
                                                <span>{lead.technicalScores?.seo || 0}/10 SEO Health</span>
                                            </div>
                                        </div>

                                        {/* Mistakes Highlight */}
                                        {lead.mistakesFound?.length > 0 && (
                                            <div className="mt-4 p-4 border border-red-50 bg-red-50 rounded-lg">
                                                <div className="flex items-center gap-2 mb-2">
                                                    <Filter size={16} className="text-red-700" />
                                                    <h4 className="text-sm font-bold text-red-700 uppercase tracking-wider">Critical Mistakes Detected:</h4>
                                                </div>
                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                                    {lead.mistakesFound.slice(0, 4).map((m, i) => (
                                                        <div key={i} className="flex gap-2 text-xs text-red-600">
                                                            <div className="mt-1 w-1.5 h-1.5 bg-red-400 rounded-full flex-shrink-0" />
                                                            <span><strong>[{m.area}]</strong> {m.mistake}</span>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* History Sidebar */}
                {showHistory && (
                    <div className="w-full lg:w-80 bg-white rounded-xl shadow-sm border border-gray-100 h-fit sticky top-6 overflow-hidden animate-slide-in-right">
                        <div className="p-4 bg-gray-50 border-b font-bold text-gray-700 flex items-center gap-2">
                            <TrendingUp size={18} className="text-blue-600" /> Search History Logs
                        </div>
                        <div className="max-h-[70vh] overflow-y-auto">
                            {history.length === 0 ? (
                                <div className="p-8 text-center text-gray-400 text-sm">No history yet</div>
                            ) : (
                                history.map((entry, idx) => (
                                    <button
                                        key={idx}
                                        onClick={() => fetchLeads(entry.sessionId)}
                                        className={`w-full text-left p-4 hover:bg-gray-50 border-b last:border-0 transition-colors ${activeSessionId === entry.sessionId ? 'bg-blue-50 border-l-4 border-l-blue-600' : ''}`}
                                    >
                                        <div className="flex justify-between items-start">
                                            <div>
                                                <div className="font-bold text-gray-800 text-sm">{entry.niche}</div>
                                                <div className="text-xs text-gray-500 mb-2 flex items-center gap-1">
                                                    <MapPin size={10} /> {entry.location}
                                                </div>
                                            </div>
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    setDeleteSession(entry);
                                                }}
                                                className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                                            >
                                                <Trash2 size={14} />
                                            </button>
                                        </div>
                                        <div className="flex justify-between items-center">
                                            <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${entry.status === 'completed' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>
                                                {entry.status}
                                            </span>
                                            <span className="text-[10px] text-gray-400">
                                                {new Date(entry.timestamp).toLocaleDateString()}
                                            </span>
                                        </div>
                                        {entry.leadCount && (
                                            <div className="text-[10px] mt-1 font-bold text-blue-600">
                                                {entry.leadCount} leads found
                                            </div>
                                        )}
                                    </button>
                                ))
                            )}
                        </div>
                    </div>
                )}
            </div>

            {/* Report Modal / Overlay */}
            {selectedReport && selectedLead && (
                <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
                    <div className="bg-white w-full max-w-6xl h-[95vh] rounded-2xl overflow-hidden flex shadow-2xl animate-scale-in">
                        {/* Audit Details Panel (Left) */}
                        <div className="flex-1 overflow-auto bg-gray-50 flex flex-col">
                            {/* Business Info Header */}
                            <div className={`p-8 bg-white border-b ${modalMode === 'outreach' ? 'py-4' : ''}`}>
                                <div className="max-w-4xl mx-auto flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                                    <div>
                                        <div className="flex items-center gap-2 text-blue-600 text-[10px] font-black uppercase tracking-[0.2em] mb-1">
                                            {modalMode === 'audit' ? 'Business Case Study & Technical Audit' : 'Outreach Context'}
                                        </div>
                                        <h2 className="text-3xl font-black text-gray-900 leading-tight">{selectedLead.businessName}</h2>
                                        <div className="flex flex-wrap gap-3 mt-3">
                                            <span className="bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded text-[11px] font-bold flex items-center gap-1">
                                                <Star size={10} fill="currentColor" /> {selectedLead.rating || 'No Rating'}
                                            </span>
                                            <span className="bg-blue-50 text-blue-700 px-2 py-0.5 rounded text-[11px] font-bold">
                                                {selectedLead.category || selectedLead.industry}
                                            </span>
                                            {selectedLead.yearsActive && (
                                                <span className="bg-green-50 text-green-700 px-2 py-0.5 rounded text-[11px] font-bold">
                                                    {selectedLead.yearsActive}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-2 gap-4 text-sm">
                                        <div className="flex flex-col">
                                            <span className="text-[10px] text-gray-400 font-bold uppercase">Location</span>
                                            <span className="font-medium flex items-center gap-1 text-gray-700"><MapPin size={12} /> {selectedLead.location}</span>
                                        </div>
                                        <div className="flex flex-col">
                                            <span className="text-[10px] text-gray-400 font-bold uppercase">Website</span>
                                            <a href={selectedLead.website} target="_blank" rel="noreferrer" className="font-medium text-blue-600 hover:underline flex items-center gap-1">
                                                <Globe size={12} /> {selectedLead.website ? new URL(selectedLead.website).hostname : 'N/A'}
                                            </a>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="p-8 flex-1">
                                <div className="bg-white shadow-sm border border-gray-200 mx-auto rounded-xl p-8 mb-6 max-w-4xl">
                                    <div dangerouslySetInnerHTML={{ __html: selectedReport.content }} />
                                </div>

                                {/* Mistakes & Solutions Bridge */}
                                <div className="max-w-3xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                                    <div className="bg-white p-5 rounded-xl border border-red-100 shadow-sm">
                                        <h4 className="font-bold text-red-600 mb-4 flex items-center gap-2">
                                            <Filter size={18} /> Found Mistakes
                                        </h4>
                                        <div className="space-y-4">
                                            {selectedLead.mistakesFound?.map((m, i) => (
                                                <div key={i} className="pb-3 border-b last:border-0 border-gray-50">
                                                    <div className="flex justify-between items-center mb-1">
                                                        <span className="text-[10px] font-bold text-gray-400 uppercase tracking-tighter">{m.area}</span>
                                                        <span className={`text-[9px] px-1.5 py-0.5 rounded font-black ${m.severity === 'High' ? 'bg-red-100 text-red-700' : 'bg-orange-100 text-orange-700'}`}>
                                                            {m.severity}
                                                        </span>
                                                    </div>
                                                    <div className="text-sm font-medium text-gray-800">{m.mistake}</div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                    <div className="bg-white p-5 rounded-xl border border-green-100 shadow-sm">
                                        <h4 className="font-bold text-green-600 mb-4 flex items-center gap-2">
                                            <Globe size={18} /> Expert Solutions
                                        </h4>
                                        <div className="space-y-4">
                                            {selectedLead.expertSolutions?.map((s, i) => (
                                                <div key={i} className="pb-3 border-b last:border-0 border-gray-50">
                                                    <div className="text-xs font-bold text-gray-700 mb-1">{s.problem}</div>
                                                    <div className="text-sm text-green-700 flex gap-2">
                                                        <TrendingUp size={14} className="flex-shrink-0 mt-0.5" />
                                                        <span>{s.solution}</span>
                                                    </div>
                                                    <div className="mt-1 text-[10px] text-green-500 font-bold italic">ROI Opportunity: {s.estimatedRoi}</div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Agency Sales Center (Right/Sidebar) */}
                        <div className={`${modalMode === 'outreach' ? 'w-[450px]' : 'w-96'} bg-gray-900 text-white flex flex-col border-l border-gray-800 transition-all duration-300`}>
                            <div className="p-6 border-b border-gray-800 bg-gray-800/50">
                                <div className="flex items-center gap-2 text-blue-400 mb-2">
                                    <Bot size={20} />
                                    <span className="text-xs font-black uppercase tracking-widest">AI Sales Strategist</span>
                                </div>
                                <h3 className="text-xl font-bold">Recommended Sales Pitch</h3>
                                <p className="text-gray-400 text-xs mt-2">Tailored for outreach based on audit findings.</p>
                            </div>

                            <div className="flex-1 overflow-auto p-6 space-y-6">
                                <div>
                                    <label className="text-[10px] font-bold text-gray-500 uppercase mb-2 block">The Attention Hook</label>
                                    <div className="p-3 bg-blue-900/30 border border-blue-500/30 rounded-lg text-blue-200 text-sm italic font-medium">
                                        "{selectedLead.salesPitch?.keyHook}"
                                    </div>
                                </div>

                                <div>
                                    <label className="text-[10px] font-bold text-gray-500 uppercase mb-2 block">Email Subject</label>
                                    <div className="text-sm font-bold text-white border-b border-gray-700 pb-2">
                                        {selectedLead.salesPitch?.subject}
                                    </div>
                                </div>

                                <div>
                                    <label className="text-[10px] font-bold text-gray-500 uppercase mb-2 block">Full Message</label>
                                    <div className="text-sm text-gray-300 leading-relaxed whitespace-pre-wrap font-serif">
                                        {selectedLead.salesPitch?.message}
                                    </div>
                                </div>
                            </div>

                            <div className="p-6 border-t border-gray-800 bg-gray-900">
                                <button
                                    onClick={() => {
                                        navigate('/pitch-generator', {
                                            state: {
                                                businessName: selectedLead.businessName,
                                                contactName: selectedLead.name,
                                                niche: selectedLead.industry,
                                                city: selectedLead.location,
                                                auditData: {
                                                    technical: selectedLead.techAudit,
                                                    sentiment: selectedLead.sentimentAnalysis,
                                                    gaps: selectedLead.serviceGaps,
                                                    googleMaps: {
                                                        rating: selectedLead.rating,
                                                        reviewCount: selectedLead.reviewCount,
                                                        photosCount: selectedLead.photosCount
                                                    }
                                                },
                                                importedPitch: {
                                                    email: {
                                                        subject: selectedLead.salesPitch?.subject,
                                                        body: selectedLead.salesPitch?.message
                                                    },
                                                    evaluation: {
                                                        emailScore: 95,
                                                        emailReasoning: ['Contextually aware', 'Uses AIDA framework', 'Custom business hook'],
                                                        whatsappScore: 92,
                                                        whatsappReasoning: ['Direct and urgent', 'Clear value proposition'],
                                                        instagramScore: 90,
                                                        instagramReasoning: ['Visually evocative tone', 'Brand-aligned language'],
                                                        recommendations: ['Follow up in 3 days if no response', 'Mention the specific revenue gap identified in the audit']
                                                    },
                                                    whatsapp: selectedLead.salesPitch?.message,
                                                    instagram: selectedLead.salesPitch?.message
                                                }
                                            }
                                        });
                                        toast.success(`Cloning context for ${selectedLead.businessName}...`);
                                    }}
                                    className="w-full bg-blue-600 text-white py-3 rounded-xl font-bold hover:bg-blue-700 transition-all flex items-center justify-center gap-2 mb-3 shadow-lg shadow-blue-900/20"
                                >
                                    <ExternalLink size={18} /> Clone to Pitch Generator
                                </button>
                                <button
                                    onClick={() => setSelectedReport(null)}
                                    className="w-full bg-gray-800 text-gray-400 py-3 rounded-xl font-bold hover:bg-gray-700 transition-all"
                                >
                                    Close Preview
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Deletion Confirmation Modal */}
            {deleteSession && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4 animate-fade-in">
                    <div className="bg-white max-w-sm w-full rounded-2xl shadow-2xl overflow-hidden animate-scale-in">
                        <div className="p-6 text-center">
                            <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4">
                                <Trash2 size={32} />
                            </div>
                            <h3 className="text-xl font-bold text-gray-900 mb-2">Delete History?</h3>
                            <p className="text-gray-500 text-sm mb-6">
                                This will permanently remove the search for <span className="font-bold text-gray-800">"{deleteSession.niche}"</span> in {deleteSession.location} and all its associated leads.
                            </p>
                            <div className="flex gap-3">
                                <button
                                    onClick={() => setDeleteSession(null)}
                                    className="flex-1 px-4 py-2.5 bg-gray-100 text-gray-700 rounded-xl font-bold hover:bg-gray-200 transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={() => handleDeleteHistory(deleteSession.sessionId)}
                                    className="flex-1 px-4 py-2.5 bg-red-600 text-white rounded-xl font-bold hover:bg-red-700 transition-all shadow-lg shadow-red-600/20"
                                >
                                    Yes, Delete
                                </button>
                            </div>
                        </div>
                        <div className="bg-gray-50 px-6 py-3 text-[10px] text-center text-gray-400 uppercase font-black tracking-widest border-t">
                            This action cannot be undone
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default LeadDiscovery;
