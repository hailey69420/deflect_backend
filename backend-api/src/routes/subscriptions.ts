import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticateToken, AuthenticatedRequest } from '../middleware/auth';

const router = Router();
const prisma = new PrismaClient();

// Helper: Format file size
function formatFileSize(bytes: number): string {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
}

// Get user's subscriptions
router.get('/', authenticateToken, async (req: AuthenticatedRequest, res) => {
  try {
    const subscriptions = await prisma.subscription.findMany({
      where: { userId: req.user!.userId },
      include: {
        script: {
          include: {
            uploadedBy: { select: { username: true } }
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json({
      subscriptions: subscriptions.map(s => ({
        id: s.script.id,
        name: s.script.name,
        description: s.script.description,
        uploadedBy: s.script.uploadedBy.username,
        size: formatFileSize(s.script.size),
        version: s.script.version,
        subscribedAt: s.createdAt
      }))
    });
  } catch (error) {
    console.error('Get subscriptions error:', error);
    res.status(500).json({ error: 'Failed to fetch subscriptions' });
  }
});

// Subscribe to script
router.post('/:scriptId', authenticateToken, async (req: AuthenticatedRequest, res) => {
  try {
    const { scriptId } = req.params;

    // Check if script exists
    const script = await prisma.script.findUnique({
      where: { id: scriptId }
    });

    if (!script) {
      return res.status(404).json({ error: 'Script not found' });
    }

    // Check if already subscribed
    const existing = await prisma.subscription.findFirst({
      where: { userId: req.user!.userId, scriptId }
    });

    if (existing) {
      return res.status(400).json({ error: 'Already subscribed to this script' });
    }

    // Create subscription
    await prisma.subscription.create({
      data: {
        userId: req.user!.userId,
        scriptId
      }
    });

    // Log activity
    await prisma.activity.create({
      data: {
        type: 'subscribe',
        userId: req.user!.userId,
        scriptId
      }
    });

    res.json({ success: true, message: 'Subscribed successfully' });
  } catch (error) {
    console.error('Subscribe error:', error);
    res.status(500).json({ error: 'Failed to subscribe' });
  }
});

// Unsubscribe from script
router.delete('/:scriptId', authenticateToken, async (req: AuthenticatedRequest, res) => {
  try {
    const { scriptId } = req.params;

    // Delete subscription
    const deleted = await prisma.subscription.deleteMany({
      where: {
        userId: req.user!.userId,
        scriptId
      }
    });

    if (deleted.count === 0) {
      return res.status(404).json({ error: 'Subscription not found' });
    }

    // Log activity
    await prisma.activity.create({
      data: {
        type: 'unsubscribe',
        userId: req.user!.userId,
        scriptId
      }
    });

    res.json({ success: true, message: 'Unsubscribed successfully' });
  } catch (error) {
    console.error('Unsubscribe error:', error);
    res.status(500).json({ error: 'Failed to unsubscribe' });
  }
});

export default router;
