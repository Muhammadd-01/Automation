const { replacePlaceholders } = require('./utils/templateEngine');

const testCases = [
    {
        title: "Standard Case (All provided)",
        text: "Hi {name} from {businessName}! Check out our {service}.",
        data: { name: "Muhammad", businessName: "NexoVate", category: "web_development" }
    },
    {
        title: "Missing Business Name (Prefix removal)",
        text: "Premium Web Development for {businessName}",
        data: { name: "Muhammad", businessName: "" }
    },
    {
        title: "Business Name as 'nothing' (User specific case)",
        text: "Premium Store Development for {businessName}",
        data: { name: "Affan", businessName: "nothing" }
    },
    {
        title: "Typo in Placeholder",
        text: "Hello { bussiness Name }, welcome to {service}.",
        data: { businessName: "TechCorp", category: "seo" }
    },
    {
        title: "Double Braces",
        text: "Hey {{ name }}!",
        data: { name: "Affan" }
    }
];

console.log("=== STARTING TEMPLATE ENGINE TESTS ===\n");
testCases.forEach((tc, i) => {
    const result = replacePlaceholders(tc.text, tc.data);
    console.log(`${i + 1}. ${tc.title}`);
    console.log(`   IN : ${tc.text}`);
    console.log(`   OUT: ${result}`);
    console.log("");
});
