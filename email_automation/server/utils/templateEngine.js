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
    // Supports various formats with optional spaces: {businessName}, {{businessName}}, { business name }
    if (!businessName) {
        // We use a flexible regex to match common prefixes and any variation of the business name placeholder
        // \s+ matches one or more whitespace characters
        // \{+ matches one or more opening curly braces
        // \s* matches optional inner spaces
        // \}* matches one or more closing curly braces
        const prefixRegex = /\s+(for|at|with|near|regarding|about)\s+\{+[\s\w]*business[\s\w]*\}+/gi;
        processedText = processedText.replace(prefixRegex, '');
    }

    // 2. Standard replacements with flexible Regex
    // This handles {name}, {{name}}, { business_name }, { bussiness name }, etc.
    const placeholderMap = [
        { regex: /\{+[\s\w]*name[\s\w]*\}+/gi, value: name },
        { regex: /\{+[\s\w]*bus[iness\s\w]*\}+/gi, value: businessName },
        { regex: /\{+[\s\w]*category[\s\w]*\}+/gi, value: category },
        { regex: /\{+[\s\w]*service[\s\w]*\}+/gi, value: service }
    ];

    placeholderMap.forEach(item => {
        processedText = processedText.replace(item.regex, item.value);
    });

    return processedText;
};

module.exports = {
    replacePlaceholders
};
