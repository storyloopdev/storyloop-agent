"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ConsensusEvaluationHandler = void 0;
const axios_1 = __importDefault(require("axios"));
const logger_1 = require("../utils/logger");
/**
 * Handler for consensus evaluation tasks
 * Calculates voting consensus and sends results to backend
 */
class ConsensusEvaluationHandler {
    async execute(task, context) {
        logger_1.logger.info('Starting consensus evaluation', { taskId: task.id });
        const candidateId = task.payload.candidate_id;
        if (!candidateId) {
            throw new Error('candidate_id is required in payload');
        }
        try {
            // 1. Fetch candidate and votes from backend
            const [candidate, votes] = await Promise.all([
                this.fetchCandidate(context, candidateId),
                this.fetchVotes(context, candidateId),
            ]);
            logger_1.logger.info('Fetched candidate and votes', {
                candidateId,
                voteCount: votes.length,
            });
            // 2. Calculate consensus
            const yesVotes = votes.filter(v => v.resolution === 'YES');
            const noVotes = votes.filter(v => v.resolution === 'NO');
            // Consensus threshold (configurable, default 3)
            const approvalThreshold = 3;
            const consensusReached = yesVotes.length >= approvalThreshold;
            logger_1.logger.info('Calculated consensus', {
                candidateId,
                yesVotes: yesVotes.length,
                noVotes: noVotes.length,
                consensusReached,
            });
            // 3. Send result to backend for persistence
            await this.submitConsensusResult(context, {
                candidateId,
                consensusReached,
                approvalCount: yesVotes.length,
                yesVoters: yesVotes.map(v => v.reviewer_id),
                noVoters: noVotes.map(v => v.reviewer_id),
            });
            logger_1.logger.info('Consensus evaluation completed');
            return {
                candidate_id: candidateId,
                consensus_reached: consensusReached,
                approval_count: yesVotes.length,
                success: true,
            };
        }
        catch (error) {
            logger_1.logger.error('Consensus evaluation failed', { error: error.message });
            throw error;
        }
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
     * Fetch votes for a candidate from backend
     */
    async fetchVotes(context, candidateId) {
        const response = await axios_1.default.get(`${context.config.apiUrl}/api/agent/candidates/${candidateId}/votes`, {
            headers: {
                'Authorization': `Bearer ${context.config.apiKey}`,
            },
        });
        return response.data.votes || [];
    }
    /**
     * Submit consensus result to backend
     */
    async submitConsensusResult(context, result) {
        await axios_1.default.post(`${context.config.apiUrl}/api/agent/consensus/result`, {
            candidate_id: result.candidateId,
            consensus_reached: result.consensusReached,
            approval_count: result.approvalCount,
            yes_voters: result.yesVoters,
            no_voters: result.noVoters,
        }, {
            headers: {
                'Authorization': `Bearer ${context.config.apiKey}`,
                'Content-Type': 'application/json',
            },
        });
    }
}
exports.ConsensusEvaluationHandler = ConsensusEvaluationHandler;
//# sourceMappingURL=ConsensusEvaluationHandler.js.map