/**
 * Central Template Engine Utility
 * Handles placeholder replacement for Email, WhatsApp, and Instagram templates.
 */

/**
 * Replaces placeholders in a given text string.
 * Supports: {name}, {businessName}, {category}, {service}
 * 
 * SPECIAL FEATURE: If {businessName} is empty, it removes common prefixes like " for ".
 * 
 * @param {string} text The template text to process
 * @param {object} data The object containing user/contact data
 * @returns {string} The processed text
 */
const replacePlaceholders = (text, data = {}) => {
    if (!text) return '';

    const name = data.name || data.username || 'there';
    const businessName = data.businessName || '';
    const category = data.category || 'general';
    const service = (data.category || '').replace(/_/g, ' ') || 'our services';

    let processedText = text;

    // 1. Handle conditional {businessName} prefix removal
    // Matches " for {businessName}", " at {businessName}", " with {businessName}"
    if (!businessName) {
        processedText = processedText.replace(/\s+(for|at|with|near)\s+({businessName}|{{businessName}}|{bussiness name}|{business name})/gi, '');
    }

    // 2. Standard replacements (handles multiple formats and global flag)
    const replacements = {
        '{name}': name,
        '{{name}}': name,
        '{businessName}': businessName,
        '{{businessName}}': businessName,
        '{business name}': businessName,
        '{bussiness name}': businessName,
        '{category}': category,
        '{service}': service
    };

    Object.keys(replacements).forEach(key => {
        const regex = new RegExp(key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
        processedText = processedText.replace(regex, replacements[key]);
    });

    return processedText;
};

module.exports = {
    replacePlaceholders
};
