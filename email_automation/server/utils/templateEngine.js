const replacePlaceholders = (text, data = {}) => {
    if (!text) return '';

    // ── STEP 0: Normalize ALL encoded brace variations to literal { } ──
    // This is the ROOT CAUSE fix: Rich text editors (React, etc.) often auto-encode
    // curly braces to HTML entities when saving templates to the database.
    let processedText = text
        // HTML entity encoded: &#123; → {  and &#125; → }
        .replace(/&#123;/g, '{').replace(/&#125;/g, '}')
        // HTML named entities: &lbrace; → {  and &rbrace; → }
        .replace(/&lbrace;/g, '{').replace(/&rbrace;/g, '}')
        // URL encoded: %7B → {  and %7D → }
        .replace(/%7B/gi, '{').replace(/%7D/gi, '}')
        // Unicode escaped: \u007B → {  and \u007D → }
        .replace(/\\u007[Bb]/g, '{').replace(/\\u007[Dd]/g, '}');

    // ── STEP 1: Extract core fields with fallbacks ──
    const name = String(data.name || data.username || 'there');
    const bNameRaw = data.businessName || data.company || '';
    const businessName = (String(bNameRaw).toLowerCase() === 'nothing') ? '' : String(bNameRaw);
    const category = String(data.category || 'general');
    const service = category.replace(/_/g, ' ') || 'our services';

    // ── STEP 2: Remove prefix + placeholder when businessName is empty ──
    if (!businessName || businessName.trim() === '') {
        // Matches: " for {businessName}", " at {{ business name }}", etc.
        const prefixRegex = /\s+(for|at|with|near|regarding|about|of|to)\s+\{+\s*[^{}]*bus[^{}]*\s*\}+/gi;
        processedText = processedText.replace(prefixRegex, '');
    }

    // ── STEP 3: Universal Placeholder Resolver ──
    // Matches {anything}, {{ anything }}, { anything }, etc.
    const universalRegex = /\{+\s*([^{}]+?)\s*\}+/g;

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

        // SAFETY FALLBACK: Return empty string for business/company/name placeholders
        // This prevents technical placeholder text from ever reaching customers.
        if (cleanKey.includes('bus') || cleanKey.includes('comp') || cleanKey.includes('name')) {
            return '';
        }

        return match; // Keep other unknowns
    });

    // ── STEP 4: Final cleanup ──
    // Remove any double spaces left after placeholder removal
    processedText = processedText.replace(/  +/g, ' ').trim();

    return processedText;
};

module.exports = {
    replacePlaceholders
};
