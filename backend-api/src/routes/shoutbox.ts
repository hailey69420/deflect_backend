import { Router } from 'express';
import { z } from 'zod';
import { PrismaClient } from '@prisma/client';
import { authenticateToken, AuthenticatedRequest } from '../middleware/auth';
import xss from 'xss';

const router = Router();
const prisma = new PrismaClient();

// Validation schema
const messageSchema = z.object({
  message: z.string().min(1).max(500)
});

// Helper: Format timestamp
function formatTimestamp(date: Date): string {
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
  if (hours < 24) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
  if (days < 7) return `${days} day${days > 1 ? 's' : ''} ago`;
  return date.toLocaleDateString();
}

// Get recent messages
router.get('/', authenticateToken, async (req: AuthenticatedRequest, res) => {
  try {
    const messages = await prisma.shoutboxMessage.findMany({
      take: 50,
      orderBy: { createdAt: 'desc' },
      include: {
        user: {
          select: { id: true, username: true, role: true }
        }
      }
    });

    res.json({
      messages: messages.map(m => ({
        id: m.id,
        user: m.user,
        message: m.message,
        timestamp: formatTimestamp(m.createdAt)
      }))
    });
  } catch (error) {
    console.error('Get messages error:', error);
    res.status(500).json({ error: 'Failed to fetch messages' });
  }
});

// Post message
router.post('/', authenticateToken, async (req: AuthenticatedRequest, res) => {
  try {
    const { message } = messageSchema.parse(req.body);

    // Sanitize message
    const sanitizedMessage = xss(message.trim());

    const msg = await prisma.shoutboxMessage.create({
      data: {
        message: sanitizedMessage,
        userId: req.user!.userId
      },
      include: {
        user: {
          select: { id: true, username: true, role: true }
        }
      }
    });

    res.status(201).json({
      id: msg.id,
      user: msg.user,
      message: msg.message,
      timestamp: 'Just now'
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors[0].message });
    }
    console.error('Post message error:', error);
    res.status(500).json({ error: 'Failed to post message' });
  }
});

// Delete message (own messages or admin)
router.delete('/:id', authenticateToken, async (req: AuthenticatedRequest, res) => {
  try {
    const message = await prisma.shoutboxMessage.findUnique({
      where: { id: req.params.id }
    });

    if (!message) {
      return res.status(404).json({ error: 'Message not found' });
    }

    // Check ownership or admin
    if (message.userId !== req.user!.userId && req.user!.role !== 'admin') {
      return res.status(403).json({ error: 'Not authorized to delete this message' });
    }

    await prisma.shoutboxMessage.delete({
      where: { id: req.params.id }
    });

    res.json({ success: true });
  } catch (error) {
    console.error('Delete message error:', error);
    res.status(500).json({ error: 'Failed to delete message' });
  }
});

export default router;
