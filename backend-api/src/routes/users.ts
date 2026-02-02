import { Router } from 'express';
import { z } from 'zod';
import { PrismaClient } from '@prisma/client';
import { authenticateToken, AuthenticatedRequest, requireRole } from '../middleware/auth';
import xss from 'xss';

const router = Router();
const prisma = new PrismaClient();

// Validation schema
const updateProfileSchema = z.object({
  bio: z.string().max(500).optional()
});

// Get current user profile
router.get('/me', authenticateToken, async (req: AuthenticatedRequest, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.userId },
      include: {
        scripts: true,
        subscriptions: true,
        _count: {
          select: {
            scripts: true,
            subscriptions: true
          }
        }
      }
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Calculate total downloads
    const totalDownloads = user.scripts.reduce((acc, s) => acc + s.downloadCount, 0);

    res.json({
      id: user.id,
      username: user.username,
      role: user.role,
      bio: user.bio,
      joinedAt: user.createdAt,
      scriptsCount: user._count.scripts,
      subscriptionsCount: user._count.subscriptions,
      totalDownloads
    });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
});

// Get user by ID
router.get('/:id', authenticateToken, async (req: AuthenticatedRequest, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.params.id },
      include: {
        scripts: {
          select: {
            id: true,
            name: true,
            downloadCount: true,
            size: true,
            version: true,
            createdAt: true
          }
        },
        _count: {
          select: {
            scripts: true,
            subscriptions: true
          }
        }
      }
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const totalDownloads = user.scripts.reduce((acc, s) => acc + s.downloadCount, 0);

    res.json({
      id: user.id,
      username: user.username,
      role: user.role,
      bio: user.bio,
      joinedAt: user.createdAt,
      scriptsCount: user._count.scripts,
      subscriptionsCount: user._count.subscriptions,
      totalDownloads,
      scripts: user.scripts.map(s => ({
        id: s.id,
        name: s.name,
        downloads: s.downloadCount,
        size: formatFileSize(s.size),
        version: s.version,
        createdAt: s.createdAt
      }))
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: 'Failed to fetch user' });
  }
});

// Update profile
router.put('/:id', authenticateToken, async (req: AuthenticatedRequest, res) => {
  try {
    // Check ownership
    if (req.user!.userId !== req.params.id && req.user!.role !== 'admin') {
      return res.status(403).json({ error: 'Not authorized' });
    }

    const { bio } = updateProfileSchema.parse(req.body);

    const user = await prisma.user.update({
      where: { id: req.params.id },
      data: {
        bio: bio ? xss(bio) : null
      },
      select: {
        id: true,
        username: true,
        role: true,
        bio: true,
        createdAt: true
      }
    });

    res.json({
      success: true,
      user
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors[0].message });
    }
    console.error('Update profile error:', error);
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

// Get all users (admin only)
router.get('/', authenticateToken, requireRole('admin'), async (req: AuthenticatedRequest, res) => {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        username: true,
        role: true,
        bio: true,
        createdAt: true,
        _count: {
          select: {
            scripts: true,
            subscriptions: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json({
      users: users.map(u => ({
        id: u.id,
        username: u.username,
        role: u.role,
        bio: u.bio,
        joinedAt: u.createdAt,
        scriptsCount: u._count.scripts,
        subscriptionsCount: u._count.subscriptions
      }))
    });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

// Helper: Format file size
function formatFileSize(bytes: number): string {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
}

export default router;
