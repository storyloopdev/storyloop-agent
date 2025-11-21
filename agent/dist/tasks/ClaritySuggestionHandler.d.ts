import type { TaskHandler, TaskContext } from '../runtime/TaskExecutor';
import type { AgentTask } from '../api/BackendApiClient';
/**
 * Handler for clarity suggestion tasks
 * Uses Azure OpenAI to evaluate clarity and generate suggestions
 */
export declare class ClaritySuggestionHandler implements TaskHandler {
    execute(task: AgentTask, context: TaskContext): Promise<Record<string, any>>;
    /**
     * Get Azure OpenAI configuration
     * Prioritizes workspace config (from backend) over agent config (from .env)
     */
    private getOpenAiConfig;
    /**
     * Fetch candidate from backend
     */
    private fetchCandidate;
    /**
     * Evaluate clarity using Azure OpenAI
     */
    private evaluateClarity;
    /**
     * Build clarity evaluation prompt
     */
    private buildClarityPrompt;
    /**
     * Calculate hash of candidate content for change detection
     */
    private hashCandidate;
    /**
     * Submit clarity report to backend
     */
    private submitClarityReport;
}
//# sourceMappingURL=ClaritySuggestionHandler.d.ts.map