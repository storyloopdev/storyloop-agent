"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ClaritySuggestionHandler = void 0;
const axios_1 = __importDefault(require("axios"));
const logger_1 = require("../utils/logger");
/**
 * Handler for clarity suggestion tasks
 * Uses Azure OpenAI to evaluate clarity and generate suggestions
 */
class ClaritySuggestionHandler {
    async execute(task, context) {
        logger_1.logger.info('Starting clarity suggestion', { taskId: task.id });
        const candidateId = task.payload.candidate_id;
        if (!candidateId) {
            throw new Error('candidate_id is required in payload');
        }
        // Get Azure OpenAI configuration
        const openAiConfig = this.getOpenAiConfig(context);
        if (!openAiConfig.endpoint || !openAiConfig.apiKey) {
            throw new Error('Azure OpenAI configuration is incomplete. Set AZURE_OPENAI_ENDPOINT and AZURE_OPENAI_API_KEY');
        }
        // Type assertion after validation
        const validatedConfig = openAiConfig;
        try {
            // 1. Fetch candidate from backend
            const candidate = await this.fetchCandidate(context, candidateId);
            logger_1.logger.info('Fetched candidate', { candidateId, title: candidate.title });
            // 2. Generate clarity evaluation using Azure OpenAI
            const report = await this.evaluateClarity(validatedConfig, candidate);
            logger_1.logger.info('Generated clarity report', {
                candidateId,
                clarityScore: report.clarity_score,
                issuesCount: report.issues.length,
            });
            // 3. Calculate hash of candidate content for change detection
            const hash = this.hashCandidate(candidate);
            // 4. Send report to backend for persistence
            await this.submitClarityReport(context, candidateId, report, hash);
            logger_1.logger.info('Clarity suggestion completed');
            return {
                candidate_id: candidateId,
                clarity_score: report.clarity_score,
                has_suggestions: !!report.suggested_improvements,
                success: true,
            };
        }
        catch (error) {
            logger_1.logger.error('Clarity suggestion failed', { error: error.message });
            throw error;
        }
    }
    /**
     * Get Azure OpenAI configuration
     * Prioritizes workspace config (from backend) over agent config (from .env)
     */
    getOpenAiConfig(context) {
        // Prefer workspace config from backend (supports admin portal changes)
        if (context.workspaceConfig) {
            return {
                endpoint: context.workspaceConfig.azure_openai_endpoint,
                apiKey: context.workspaceConfig.azure_openai_api_key,
                deployment: context.workspaceConfig.azure_openai_deployment || 'gpt-4',
                apiVersion: context.workspaceConfig.azure_openai_api_version || '2024-02-15-preview',
            };
        }
        // Fallback to agent config from .env (for backward compatibility)
        return {
            endpoint: context.config.azureOpenAiEndpoint,
            apiKey: context.config.azureOpenAiApiKey,
            deployment: context.config.azureOpenAiDeployment || 'gpt-4',
            apiVersion: context.config.azureOpenAiApiVersion || '2024-02-15-preview',
        };
    }
    /**
     * Fetch candidate from backend
     */
    async fetchCandidate(context, candidateId) {
        const response = await axios_1.default.get(`${context.config.apiUrl}/api/agent/candidates/${candidateId}`, {
            headers: {
                'Authorization': `Bearer ${context.config.apiKey}`,
            },
        });
        return response.data;
    }
    /**
     * Evaluate clarity using Azure OpenAI
     */
    async evaluateClarity(config, candidate) {
        const prompt = this.buildClarityPrompt(candidate);
        const url = `${config.endpoint}/openai/deployments/${config.deployment}/chat/completions?api-version=${config.apiVersion}`;
        const response = await axios_1.default.post(url, {
            messages: [
                {
                    role: 'system',
                    content: 'You are an expert at evaluating and improving work item clarity for software development teams.',
                },
                {
                    role: 'user',
                    content: prompt,
                },
            ],
            temperature: 0.3,
            max_tokens: 2000,
            response_format: { type: 'json_object' },
        }, {
            headers: {
                'api-key': config.apiKey,
                'Content-Type': 'application/json',
            },
        });
        const content = response.data.choices[0].message.content;
        const report = JSON.parse(content);
        return report;
    }
    /**
     * Build clarity evaluation prompt
     */
    buildClarityPrompt(candidate) {
        return `
Evaluate the clarity of this work item and provide suggestions for improvement.

**Work Item:**
- Title: ${candidate.title}
- Description: ${candidate.description || '(empty)'}
- Acceptance Criteria: ${candidate.acceptance_criteria || '(empty)'}

**Instructions:**
1. Assign a clarity score from 0-10 (10 = perfectly clear)
2. List specific clarity issues (vague language, missing details, ambiguity)
3. If score < 7, provide suggested improvements

**Response format (JSON):**
{
  "clarity_score": <number 0-10>,
  "issues": ["issue 1", "issue 2", ...],
  "suggested_improvements": {
    "title": "<improved title if needed>",
    "description": "<improved description if needed>",
    "acceptance_criteria": "<improved acceptance criteria if needed>"
  }
}

**Evaluation criteria:**
- Is the title concise and descriptive?
- Does the description explain WHAT and WHY clearly?
- Are acceptance criteria specific, measurable, and testable?
- Is there any vague or ambiguous language?
- Are there any missing details needed for implementation?

Respond ONLY with valid JSON.
`;
    }
    /**
     * Calculate hash of candidate content for change detection
     */
    hashCandidate(candidate) {
        const content = `${candidate.title}|${candidate.description}|${candidate.acceptance_criteria}`;
        // Simple hash function (in production, use crypto.createHash)
        let hash = 0;
        for (let i = 0; i < content.length; i++) {
            const char = content.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash; // Convert to 32bit integer
        }
        return hash.toString(16);
    }
    /**
     * Submit clarity report to backend
     */
    async submitClarityReport(context, candidateId, report, hash) {
        await axios_1.default.post(`${context.config.apiUrl}/api/agent/clarity/report`, {
            candidate_id: candidateId,
            report,
            hash,
            tokens_used: 0, // Would track actual token usage
        }, {
            headers: {
                'Authorization': `Bearer ${context.config.apiKey}`,
                'Content-Type': 'application/json',
            },
        });
    }
}
exports.ClaritySuggestionHandler = ClaritySuggestionHandler;
//# sourceMappingURL=ClaritySuggestionHandler.js.map