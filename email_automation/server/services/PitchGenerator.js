const { spawn } = require("child_process");
const path = require("path");
const dotenv = require("dotenv");
const { replacePlaceholders } = require("../utils/templateEngine");
dotenv.config();

/**
 * Pitch Generator Service
 * Generates smart pitches for different services and platforms using local Python Engine
 */
class PitchGenerator {
    // Service types and their value propositions (Keep as reference/fallback)
    static SERVICES = {
        web_development: {
            name: 'Full-Stack Web Development',
            values: ['Custom, scalable solutions', 'Modern tech stack', 'Responsive design', 'Fast load times'],
            pain_points: ['Outdated website', 'Poor user experience', 'Not mobile-friendly', 'Slow performance']
        },
        software_development: {
            name: 'Software Development',
            values: ['Automation tools', 'Custom dashboards', 'API integrations', 'Scalable architecture'],
            pain_points: ['Manual processes', 'Inefficient workflows', 'Data silos', 'Legacy systems']
        },
        mobile_app: {
            name: 'Mobile App Development',
            values: ['iOS & Android', 'Smooth performance', 'Intuitive UI', 'Push notifications'],
            pain_points: ['No mobile presence', 'Competitor apps', 'Customer engagement', 'Accessibility']
        },
        graphic_design: {
            name: 'Graphic & Brand Design',
            values: ['Unique identity', 'Professional look', 'Consistent branding', 'Print & digital'],
            pain_points: ['Weak brand identity', 'Inconsistent visuals', 'DIY logos', 'Unprofessional look']
        },
        ui_ux: {
            name: 'UI/UX Design',
            values: ['User research', 'Conversion optimization', 'Intuitive flows', 'Accessibility'],
            pain_points: ['High bounce rates', 'Poor conversions', 'Confused users', 'Complex interfaces']
        },
        seo: {
            name: 'SEO Services',
            values: ['Higher rankings', 'Organic traffic', 'Keyword optimization', 'Local SEO'],
            pain_points: ['Not on Google', 'Low traffic', 'Competitors ranking higher', 'No leads']
        },
        digital_marketing: {
            name: 'Digital Marketing',
            values: ['Lead generation', 'Brand awareness', 'Social media growth', 'ROI tracking'],
            pain_points: ['No online presence', 'Wasted ad spend', 'Low engagement', 'No strategy']
        },
        video_editing: {
            name: 'Video Editing',
            values: ['Professional edits', 'Fast turnaround', 'Social media ready', 'Motion graphics'],
            pain_points: ['Raw footage', 'No video content', 'Amateur edits', 'No time']
        },
        shopify: {
            name: 'Shopify Store Development',
            values: ['High-converting design', 'Custom themes', 'Payment integration', 'Store automation'],
            pain_points: ['No e-commerce', 'Low sales', 'Poor UX', 'Manual processes']
        }
    };

    // Lead types
    static LEAD_TYPES = {
        cold: { tone: 'professional', approach: 'value-first', cta: 'soft' },
        warm: { tone: 'friendly', approach: 'solution-focused', cta: 'direct' },
        local: { tone: 'familiar', approach: 'relationship', cta: 'meeting' },
        international: { tone: 'professional', approach: 'credentials', cta: 'call' }
    };

    /**
     * Generate pitch for all platforms using local Python Engine
     */
    static async generatePitches(serviceType, leadType = 'cold', customData = {}) {
        const service = this.SERVICES[serviceType];
        if (!service) {
            throw new Error(`Unknown service type: ${serviceType}`);
        }

        const lead = this.LEAD_TYPES[leadType] || this.LEAD_TYPES.cold;

        try {
            const results = await this.generateWithPython(service, lead, customData);
            return { ...results, isAI: true, method: 'PythonLocal' };
        } catch (error) {
            console.error("Python Pitch Generation failed, falling back to basic templates:", error);
            return {
                email: this.generateEmailPitch(service, lead, customData),
                whatsapp: this.generateWhatsAppPitch(service, lead, customData),
                instagram: this.generateInstagramPitch(service, lead, customData),
                evaluation: this.evaluatePitches(service, lead),
                isAI: false
            };
        }
    }

    /**
     * Internal Python Generation Logic (100% FREE & NO LIMITS)
     */
    static async generateWithPython(service, lead, data) {
        return new Promise((resolve, reject) => {
            const pythonPath = "python"; // Assume python is in PATH
            const scriptPath = path.join(__dirname, "..", "discovery", "auditor", "pitch_engine.py");

            // Prepare payload
            const payload = {
                ...data,
                industry: data.industry || service.name,
                serviceName: service.name,
                leadType: lead
            };

            const pyProcess = spawn(pythonPath, [scriptPath]);

            let output = "";
            let errorOutput = "";

            pyProcess.stdin.write(JSON.stringify(payload));
            pyProcess.stdin.end();

            pyProcess.stdout.on("data", (data) => {
                output += data.toString();
            });

            pyProcess.stderr.on("data", (data) => {
                errorOutput += data.toString();
            });

            pyProcess.on("close", (code) => {
                if (code !== 0) {
                    console.error(`Python script exited with code ${code}. Error: ${errorOutput}`);
                    reject(new Error(errorOutput || "Python script failed"));
                    return;
                }

                try {
                    const parsed = JSON.parse(output.trim());
                    if (parsed.error) {
                        reject(new Error(parsed.error));
                    } else {
                        resolve(parsed);
                    }
                } catch (e) {
                    reject(new Error("Failed to parse Python output: " + output));
                }
            });
        });
    }

    /**
     * Fallback: Generate email pitch
     */
    static generateEmailPitch(service, lead, data) {
        const { businessName = 'your business', name = '' } = data;
        const greeting = name ? `Hi ${name}` : 'Hello';

        const pitchTemplate = `${greeting},\n\nI noticed {businessName} and thought you might benefit from professional {service}.\n\n**What we offer:**\n${service.values.map(v => `• ${v}`).join('\n')}\n\nMany businesses face challenges like ${service.pain_points.slice(0, 2).join(' and ')}. We've helped similar companies overcome these and achieve real results.\n\nWould you be open to a quick 15-minute call this week to discuss?\n\nBest regards,\nNexoVate Digital\nnexovatedigital.co@gmail.com`;

        const subjectTemplate = `{service} for {businessName}`;

        return {
            subject: replacePlaceholders(subjectTemplate, { ...data, category: service.name }),
            body: replacePlaceholders(pitchTemplate, { ...data, category: service.name })
        };
    }

    /**
     * Fallback: Generate WhatsApp pitch
     */
    static generateWhatsAppPitch(service, lead, data) {
        const { name = '' } = data;
        const greeting = name ? `Hi ${name}!` : 'Hi there!';

        const template = `${greeting} 👋\n\nI'm reaching out from NexoVate Digital. We specialize in *{service}* and help businesses like {businessName} with:\n${service.values.slice(0, 2).map(v => `✅ ${v}`).join('\n')}\n\nOpen to a quick chat?\n\nBest, NexoVate Digital`;

        return replacePlaceholders(template, { ...data, category: service.name });
    }

    /**
     * Fallback: Generate Instagram pitch
     */
    static generateInstagramPitch(service, lead, data) {
        const template = `Hey {name}! 👋\n\nLove your page! We're a digital agency specializing in {service}.\n\nThought we might be able to help you with ${service.values[0].toLowerCase()}.\n\nOpen to connecting?\n\n- NexoVate Digital 🚀`;

        return replacePlaceholders(template, { ...data, category: service.name });
    }

    /**
     * Fallback: Evaluation
     */
    static evaluatePitches(service, lead) {
        return {
            emailScore: 85,
            emailReasoning: ['✓ Clear value proposition', '✓ Addresses pain points'],
            whatsappScore: 80,
            whatsappReasoning: ['✓ Short and scannable'],
            instagramScore: 75,
            instagramReasoning: ['✓ Concise'],
            recommendations: ['Personalize further with specific research']
        };
    }

    static getServices() {
        return Object.entries(this.SERVICES).map(([key, value]) => ({
            id: key,
            name: value.name,
            values: value.values,
            painPoints: value.pain_points
        }));
    }

    static getLeadTypes() {
        return Object.entries(this.LEAD_TYPES).map(([key, value]) => ({
            id: key,
            ...value
        }));
    }
}

module.exports = PitchGenerator;
