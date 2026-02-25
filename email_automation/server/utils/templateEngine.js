const replacePlaceholders = (text, data = {}) => {
    if (!text) return '';

    // Extract core fields with fallbacks
    // We normalize data to ensure we have strings even if null/undefined passed
    const name = String(data.name || data.username || 'there');
    const bNameRaw = data.businessName || data.company || '';
    const businessName = (String(bNameRaw).toLowerCase() === 'nothing') ? '' : String(bNameRaw);

    const category = String(data.category || 'general');
    const service = category.replace(/_/g, ' ') || 'our services';

    let processedText = text;

    // 1. Handle conditional {businessName} prefix removal
    // If businessName is empty, remove the preceding connector (for, at, etc.)
    if (!businessName || businessName.trim() === '') {
        // Matches: " for {businessName}", " at {{ business name }}", etc.
        const prefixRegex = /\s+(for|at|with|near|regarding|about|of|to)\s+\{+[^{}]*bus[^{}]*\}+/gi;
        processedText = processedText.replace(prefixRegex, '');
    }

    // 2. Universal Placeholder Resolver
    // Matches {anything}, {{ anything }}, {anything } etc.
    const universalRegex = /\{+([^{}]+)\}+/g;

    processedText = processedText.replace(universalRegex, (match, key) => {
        const cleanKey = key.trim().toLowerCase();

        // Priority fuzzy matching for core fields
        if (cleanKey.includes('name') && !cleanKey.includes('bus')) return name;
        if (cleanKey.includes('bus')) return businessName;
        if (cleanKey.includes('cat')) return category;
        if (cleanKey.includes('serv')) return service;

        // Dynamic lookup for any other fields in the data object
        for (const [dataKey, val] of Object.entries(data)) {
            if (dataKey.toLowerCase() === cleanKey) return String(val || '');
        }

        // SAFETY FALLBACK: If the placeholder specifically mentions "business", "company", or "name"
        // and we haven't found a value, return an empty string instead of the literal {placeholder}
        // This prevents technical leaks to customers.
        if (cleanKey.includes('bus') || cleanKey.includes('comp') || cleanKey.includes('name')) {
            return '';
        }

        return match; // Keep other unknowns
    });

    return processedText;
};

module.exports = {
    replacePlaceholders
};
