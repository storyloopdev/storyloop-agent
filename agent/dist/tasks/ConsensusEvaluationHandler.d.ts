import type { TaskHandler, TaskContext } from '../runtime/TaskExecutor';
import type { AgentTask } from '../api/BackendApiClient';
/**
 * Handler for consensus evaluation tasks
 * Calculates voting consensus and sends results to backend
 */
export declare class ConsensusEvaluationHandler implements TaskHandler {
    execute(task: AgentTask, context: TaskContext): Promise<Record<string, any>>;
    /**
     * Fetch candidate from backend
     */
    private fetchCandidate;
    /**
     * Fetch votes for a candidate from backend
     */
    private fetchVotes;
    /**
     * Submit consensus result to backend
     */
    private submitConsensusResult;
}
//# sourceMappingURL=ConsensusEvaluationHandler.d.ts.map