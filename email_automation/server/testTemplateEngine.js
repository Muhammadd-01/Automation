const { replacePlaceholders } = require('./utils/templateEngine');

const testTemplates = [
    "Premium Shopify Store Development for {businessName}",
    "Hi {name}, how is {businessName}?",
    "Check out {service} at {{ businessName }}",
    "Missing prefix for {businessName}",
    "Multiple: {businessName} and {business name} and {bussiness name}"
];

const testData = [
    { name: "Muhammadd", businessName: "Nexovate", category: "shopify" },
    { name: "Ali", businessName: "", category: "web_dev" },
    { name: "John", category: "seo" } // Missing businessName
];

testData.forEach((data, i) => {
    console.log(`--- Test Case ${i + 1} (${data.businessName ? 'With' : 'Without'} Business Name) ---`);
    testTemplates.forEach(template => {
        console.log(`Input:  ${template}`);
        console.log(`Output: ${replacePlaceholders(template, data)}`);
        console.log('');
    });
});
