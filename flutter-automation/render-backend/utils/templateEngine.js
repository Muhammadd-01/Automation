const replacePlaceholders = (text, data = {}) => {
    if (!text) return '';

    // Extract core fields with fallbacks
    const name = String(data.name || data.username || 'there');
    const bNameRaw = data.businessName || data.company || '';
    const businessName = (String(bNameRaw).toLowerCase() === 'nothing') ? '' : String(bNameRaw);

    const category = String(data.category || 'general');
    const service = category.replace(/_/g, ' ') || 'our services';

    let processedText = text;

    // 1. Handle conditional {businessName} prefix removal
    if (!businessName || businessName.trim() === '') {
        const prefixRegex = /\s+(for|at|with|near|regarding|about|of|to)\s+\{+[^{}]*bus[^{}]*\}+/gi;
        processedText = processedText.replace(prefixRegex, '');
    }

    // 2. Universal Placeholder Resolver
    const universalRegex = /\{+([^{}]+)\}+/g;

    processedText = processedText.replace(universalRegex, (match, key) => {
        const cleanKey = key.trim().toLowerCase();

        // Priority fuzzy matching
        if (cleanKey.includes('name') && !cleanKey.includes('bus')) return name;
        if (cleanKey.includes('bus')) return businessName;
        if (cleanKey.includes('cat')) return category;
        if (cleanKey.includes('serv')) return service;

        // Dynamic lookup
        for (const [dataKey, val] of Object.entries(data)) {
            if (dataKey.toLowerCase() === cleanKey) return String(val || '');
        }

        // SAFETY FALLBACK
        if (cleanKey.includes('bus') || cleanKey.includes('comp') || cleanKey.includes('name')) {
            return '';
        }

        return match;
    });

    return processedText;
};

module.exports = {
    replacePlaceholders
};
