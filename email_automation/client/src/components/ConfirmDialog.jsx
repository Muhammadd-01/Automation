import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, CheckCircle, Info, X } from 'lucide-react';

const ConfirmDialog = ({ isOpen, onClose, onConfirm, title, message, type = 'warning' }) => {
    const icons = {
        warning: <AlertTriangle className="text-amber-500" size={48} />,
        danger: <AlertTriangle className="text-red-500" size={48} />,
        info: <Info className="text-blue-500" size={48} />,
        success: <CheckCircle className="text-green-500" size={48} />
    };

    // Explicit class mappings for Tailwind (dynamic classes don't work)
    const headerBgClasses = {
        warning: 'bg-gradient-to-r from-amber-50 to-amber-100/50 border-b border-amber-200/30',
        danger: 'bg-gradient-to-r from-red-50 to-red-100/50 border-b border-red-200/30',
        info: 'bg-gradient-to-r from-blue-50 to-blue-100/50 border-b border-blue-200/30',
        success: 'bg-gradient-to-r from-green-50 to-green-100/50 border-b border-green-200/30'
    };

    const buttonClasses = {
        warning: 'bg-amber-600 hover:bg-amber-700 shadow-amber-500/20',
        danger: 'bg-red-600 hover:bg-red-700 shadow-red-500/20',
        info: 'bg-blue-600 hover:bg-blue-700 shadow-blue-500/20',
        success: 'bg-green-600 hover:bg-green-700 shadow-green-500/20'
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <>
                    {/* Backdrop */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
                    >
                        {/* Dialog */}
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0, y: 20 }}
                            animate={{ scale: 1, opacity: 1, y: 0 }}
                            exit={{ scale: 0.9, opacity: 0, y: 20 }}
                            onClick={(e) => e.stopPropagation()}
                            className="bg-white/95 backdrop-blur-xl rounded-2xl shadow-2xl max-w-md w-full border border-slate-200/50 overflow-hidden"
                        >
                            {/* Header with gradient */}
                            <div className={`${headerBgClasses[type]} p-6`}>
                                <div className="flex items-start gap-4">
                                    <div className={`bg-white/80 p-3 rounded-xl shadow-sm`}>
                                        {icons[type]}
                                    </div>
                                    <div className="flex-1">
                                        <h3 className="text-xl font-bold text-slate-800 mb-1">{title}</h3>
                                        <p className="text-slate-600 text-sm leading-relaxed">{message}</p>
                                    </div>
                                    <button
                                        onClick={onClose}
                                        className="text-slate-400 hover:text-slate-600 transition-colors p-1 hover:bg-white/50 rounded-lg"
                                    >
                                        <X size={20} />
                                    </button>
                                </div>
                            </div>

                            {/* Actions */}
                            <div className="p-6 flex gap-3 justify-end bg-slate-50/50">
                                <button
                                    onClick={onClose}
                                    className="px-6 py-2.5 rounded-xl font-semibold text-slate-600 hover:bg-slate-200/50 transition-all border border-slate-200"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={() => {
                                        onConfirm();
                                        onClose();
                                    }}
                                    className={`px-6 py-2.5 rounded-xl font-semibold text-white ${buttonClasses[type]} transition-all shadow-lg active:scale-95`}
                                >
                                    Confirm
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                </>
            )}
        </AnimatePresence>
    );
};

export default ConfirmDialog;
