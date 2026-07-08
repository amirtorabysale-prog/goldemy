import { Router } from 'express';
import { AiMentorService } from '../services/aiMentor.js';
import { MemoryEngine } from '../services/MemoryEngine.js';
import { authMiddleware, optionalAuth } from '../middleware/auth.js';
import { aiLimiter } from '../middleware/rateLimiter.js';

const router = Router();

router.post('/ai-mentor', aiLimiter, optionalAuth, async (req, res) => {
  try {
    const { reflection, chatHistory } = req.body;

    if (!reflection || typeof reflection !== 'string') {
      return res.status(400).json({ error: 'متن پیام الزامی است.' });
    }

    let userId = req.user?.userId || 'demo_user';
    let userDNA = {
      level: 'در حال یادگیری', daysActive: 1, totalTrades: 0, winRate: 0,
      psychology: { greedLevel: 50, fearLevel: 50, dominantTrait: 'neutral' },
      lastChatSummary: null,
    };

    if (req.user) {
      try {
        userDNA = await MemoryEngine.getUserDNA(userId);
      } catch (err) {
        console.error('Error fetching DNA:', err.message);
      }
    }

    const aiResult = await AiMentorService.getResponse({
      userId, userMessage: reflection, userDNA, chatHistory: chatHistory || [],
    });

    const uiResponse = aiResult.uiResponse || aiResult;
    const dnaUpdate = aiResult.dnaUpdate || null;

    if (req.user) {
      MemoryEngine.saveMessage(userId, 'user', reflection).catch(e => console.error('Save msg error:', e));
      const mentorText = uiResponse.shortAnswer || '';
      MemoryEngine.saveMessage(userId, 'mentor', mentorText, {
        psychMetrics: uiResponse.psychMetrics || null,
      }).catch(e => console.error('Save msg error:', e));

      if (dnaUpdate) {
        MemoryEngine.updateUserDNA(userId, dnaUpdate).catch(e => console.error('DNA update error:', e));
      }
    }

    res.json(uiResponse);
  } catch (err) {
    console.error('Error in AI Mentor:', err);
    res.status(500).json({ error: 'خطا در ارتباط با مربی هوشمند.' });
  }
});

export default router;