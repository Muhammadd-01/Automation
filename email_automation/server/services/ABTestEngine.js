/**
 * A/B Test Engine Service
 * Manages A/B testing for templates
 */

const ABTest = require('../models/ABTest');
const TemplatePerformance = require('../models/TemplatePerformance');

class ABTestEngine {
    /**
     * Create a new A/B test
     */
    static async createTest(data) {
        const { name, service, platform, templateAId, templateBId } = data;

        // Check if there's already an active test for this service/platform
        const existingTest = await ABTest.findActiveTest(service, platform);
        if (existingTest) {
            throw new Error(`Active A/B test already exists for ${service} on ${platform}`);
        }

        // Determine template model
        let templateModel;
        switch (platform) {
            case 'whatsapp': templateModel = 'WhatsAppTemplate'; break;
            case 'instagram': templateModel = 'InstagramTemplate'; break;
            case 'email': templateModel = 'Campaign'; break;
        }

        const test = await ABTest.create({
            name,
            service,
            platform,
            templateA: templateAId,
            templateB: templateBId,
            templateModel
        });

        return test;
    }

    /**
     * Get variant for a contact (50/50 split)
     */
    static async assignVariant(service, platform) {
        const test = await ABTest.findActiveTest(service, platform);

        if (!test) {
            return { hasTest: false, variant: null, templateId: null };
        }

        const variant = test.assignVariant();
        const templateId = test.getTemplateForVariant(variant);

        return {
            hasTest: true,
            variant,
            templateId,
            testId: test._id
        };
    }

    /**
     * Record a send for a variant
     */
    static async recordSend(testId, variant) {
        const test = await ABTest.findById(testId);
        if (!test) return null;

        return test.recordSend(variant);
    }

    /**
     * Record a reply for a variant
     */
    static async recordReply(testId, variant) {
        const test = await ABTest.findById(testId);
        if (!test) return null;

        await test.recordReply(variant);

        // Check if test should complete
        if (test.status === 'completed') {
            await this.handleTestCompletion(test);
        }

        return test;
    }

    /**
     * Handle test completion - promote winner, demote loser
     */
    static async handleTestCompletion(test) {
        // Update template performances
        const winnerPerf = await TemplatePerformance.getOrCreate(
            test.winner,
            test.templateModel
        );
        winnerPerf.rank = 'best';
        await winnerPerf.save();

        // Demote loser
        const loserId = test.winnerVariant === 'A' ? test.templateB : test.templateA;
        const loserPerf = await TemplatePerformance.getOrCreate(
            loserId,
            test.templateModel
        );
        loserPerf.rank = 'medium';
        await loserPerf.save();

        console.log(`[A/B Test] ${test.name} completed. Winner: Variant ${test.winnerVariant}`);
    }

    /**
     * Manually complete a test
     */
    static async completeTest(testId) {
        const test = await ABTest.findById(testId);
        if (!test) throw new Error('Test not found');

        await test.evaluateResults();

        if (test.status === 'completed') {
            await this.handleTestCompletion(test);
        }

        return test;
    }

    /**
     * Cancel a test
     */
    static async cancelTest(testId) {
        const test = await ABTest.findById(testId);
        if (!test) throw new Error('Test not found');

        test.status = 'cancelled';
        return test.save();
    }

    /**
     * Get all tests
     */
    static async getAllTests(status = null) {
        const query = status ? { status } : {};
        return ABTest.find(query)
            .populate('templateA')
            .populate('templateB')
            .sort({ createdAt: -1 });
    }

    /**
     * Get test results
     */
    static async getTestResults(testId) {
        const test = await ABTest.findById(testId)
            .populate('templateA')
            .populate('templateB');

        if (!test) throw new Error('Test not found');

        return {
            test,
            comparison: {
                variantA: {
                    template: test.templateA,
                    metrics: test.metricsA,
                    isWinner: test.winnerVariant === 'A'
                },
                variantB: {
                    template: test.templateB,
                    metrics: test.metricsB,
                    isWinner: test.winnerVariant === 'B'
                }
            },
            analysis: test.analysis
        };
    }

    /**
     * Get dashboard summary
     */
    static async getDashboardSummary() {
        const allTests = await ABTest.find();

        return {
            total: allTests.length,
            running: allTests.filter(t => t.status === 'running').length,
            completed: allTests.filter(t => t.status === 'completed').length,
            pending: allTests.filter(t => t.status === 'pending').length,
            cancelled: allTests.filter(t => t.status === 'cancelled').length,
            averageImprovement: this.calculateAverageImprovement(allTests)
        };
    }

    /**
     * Calculate average improvement from completed tests
     */
    static calculateAverageImprovement(tests) {
        const completedTests = tests.filter(t => t.status === 'completed' && t.analysis.improvementPercent > 0);
        if (completedTests.length === 0) return 0;

        const totalImprovement = completedTests.reduce((sum, t) => sum + t.analysis.improvementPercent, 0);
        return totalImprovement / completedTests.length;
    }
}

module.exports = ABTestEngine;
