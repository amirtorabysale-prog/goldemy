export type NodeType = 'LESSON' | 'QUIZ' | 'DEMO_TRADE' | 'AI_REVIEW';

export type NodeStatus = 'LOCKED' | 'AVAILABLE' | 'COMPLETED';

export interface LearningNode {
  id: string;
  moduleId: string;
  title: string;
  persianTitle: string;
  description: string;
  persianDescription: string;
  type: NodeType;
  xpReward: number;
  durationMinutes: number;
  // Position on the winding path
  gridX: number; // e.g. -1 for left, 0 for center, 1 for right
  orderIndex: number;
  // Content based on node type
  content?: {
    lectureText?: string;
    videoUrl?: string;
    quizQuestions?: {
      question: string;
      options: string[];
      correctIndex: number;
      explanation: string;
    }[];
    demoTradeSpec?: {
      targetSymbol: string;
      direction: 'BUY' | 'SELL';
      entryZone: string;
      targetPips: number;
    };
    aiReviewPrompt?: string;
  };
}

export interface LearningModule {
  id: string;
  title: string;
  persianTitle: string;
  description: string;
  persianDescription: string;
  orderIndex: number;
}

export interface UserNodeProgress {
  nodeId: string;
  status: NodeStatus;
  score?: number; // e.g. percentage correct on quiz
  completedAt?: string;
}

export interface XpRecord {
  id: string;
  amount: number;
  source: string;
  timestamp: string;
}
