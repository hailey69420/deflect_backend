import { Router } from 'express';
import { z } from 'zod';
import { PrismaClient } from '@prisma/client';
import { authenticateToken, AuthenticatedRequest } from '../middleware/auth';
import xss from 'xss';

const router = Router();
const prisma = new PrismaClient();

// Validation schema
const createScriptSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  content: z.string().max(100000),
  version: z.string().max(20).default('1.0.0')
});

// Helper: Format file size
function formatFileSize(bytes: number): string {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
}

// Get all scripts
router.get('/', authenticateToken, async (req: AuthenticatedRequest, res) => {
  try {
    const scripts = await prisma.script.findMany({
      include: {
        uploadedBy: {
          select: { username: true }
        },
        subscribers: {
          where: { userId: req.user!.userId },
          select: { id: true }
        },
        _count: {
          select: { subscribers: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json({
      scripts: scripts.map(s => ({
        id: s.id,
        name: s.name,
        description: s.description,
        uploadedBy: s.uploadedBy.username,
        uploadedAt: s.createdAt,
        size: formatFileSize(s.size),
        subscribed: s.subscribers.length > 0,
        downloads: s.downloadCount,
        version: s.version,
        subscriberCount: s._count.subscribers
      }))
    });
  } catch (error) {
    console.error('Get scripts error:', error);
    res.status(500).json({ error: 'Failed to fetch scripts' });
  }
});

// Get single script
router.get('/:id', authenticateToken, async (req: AuthenticatedRequest, res) => {
  try {
    const script = await prisma.script.findUnique({
      where: { id: req.params.id },
      include: {
        uploadedBy: { select: { username: true } },
        subscribers: {
          where: { userId: req.user!.userId },
          select: { id: true }
        },
        _count: { select: { subscribers: true } }
      }
    });

    if (!script) {
      return res.status(404).json({ error: 'Script not found' });
    }

    res.json({
      id: script.id,
      name: script.name,
      description: script.description,
      uploadedBy: script.uploadedBy.username,
      uploadedAt: script.createdAt,
      size: formatFileSize(script.size),
      subscribed: script.subscribers.length > 0,
      downloads: script.downloadCount,
      version: script.version,
      subscriberCount: script._count.subscribers
    });
  } catch (error) {
    console.error('Get script error:', error);
    res.status(500).json({ error: 'Failed to fetch script' });
  }
});

// Create script
router.post('/', authenticateToken, async (req: AuthenticatedRequest, res) => {
  try {
    const { name, description, content, version } = createScriptSchema.parse(req.body);

    // Sanitize inputs
    const sanitizedName = xss(name);
    const sanitizedDescription = description ? xss(description) : null;

    // Calculate size
    const size = Buffer.byteLength(content, 'utf8');

    // Create script
    const script = await prisma.script.create({
      data: {
        name: sanitizedName,
        description: sanitizedDescription,
        content,
        size,
        version: version || '1.0.0',
        uploadedById: req.user!.userId
      },
      include: {
        uploadedBy: { select: { username: true } }
      }
    });

    // Log activity
    await prisma.activity.create({
      data: {
        type: 'upload',
        userId: req.user!.userId,
        scriptId: script.id
      }
    });

    res.status(201).json({
      id: script.id,
      name: script.name,
      description: script.description,
      uploadedBy: script.uploadedBy.username,
      uploadedAt: script.createdAt,
      size: formatFileSize(script.size),
      subscribed: false,
      downloads: 0,
      version: script.version
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors[0].message });
    }
    console.error('Create script error:', error);
    res.status(500).json({ error: 'Failed to create script' });
  }
});

// Download script
router.get('/:id/download', authenticateToken, async (req: AuthenticatedRequest, res) => {
  try {
    const script = await prisma.script.findUnique({
      where: { id: req.params.id },
      include: {
        subscribers: { where: { userId: req.user!.userId } }
      }
    });

    if (!script) {
      return res.status(404).json({ error: 'Script not found' });
    }

    // Check if user is subscribed or is the owner
    const isOwner = script.uploadedById === req.user!.userId;
    const isSubscribed = script.subscribers.length > 0;

    if (!isOwner && !isSubscribed) {
      return res.status(403).json({ error: 'You must subscribe to download this script' });
    }

    // Increment download count
    await prisma.script.update({
      where: { id: req.params.id },
      data: { downloadCount: { increment: 1 } }
    });

    // Return script content
    res.setHeader('Content-Disposition', `attachment; filename="${script.name}"`);
    res.setHeader('Content-Type', 'text/plain');
    res.send(script.content);
  } catch (error) {
    console.error('Download script error:', error);
    res.status(500).json({ error: 'Failed to download script' });
  }
});

// Update script
router.put('/:id', authenticateToken, async (req: AuthenticatedRequest, res) => {
  try {
    const script = await prisma.script.findUnique({
      where: { id: req.params.id }
    });

    if (!script) {
      return res.status(404).json({ error: 'Script not found' });
    }

    // Check ownership
    if (script.uploadedById !== req.user!.userId && req.user!.role !== 'admin') {
      return res.status(403).json({ error: 'Not authorized to update this script' });
    }

    const { name, description, content, version } = createScriptSchema.partial().parse(req.body);

    const updateData: any = {};
    if (name) updateData.name = xss(name);
    if (description !== undefined) updateData.description = description ? xss(description) : null;
    if (content) {
      updateData.content = content;
      updateData.size = Buffer.byteLength(content, 'utf8');
    }
    if (version) updateData.version = version;

    const updated = await prisma.script.update({
      where: { id: req.params.id },
      data: updateData,
      include: {
        uploadedBy: { select: { username: true } },
        subscribers: { where: { userId: req.user!.userId }, select: { id: true } }
      }
    });

    // Log activity
    await prisma.activity.create({
      data: {
        type: 'update',
        userId: req.user!.userId,
        scriptId: script.id
      }
    });

    res.json({
      id: updated.id,
      name: updated.name,
      description: updated.description,
      uploadedBy: updated.uploadedBy.username,
      uploadedAt: updated.createdAt,
      size: formatFileSize(updated.size),
      subscribed: updated.subscribers.length > 0,
      downloads: updated.downloadCount,
      version: updated.version
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors[0].message });
    }
    console.error('Update script error:', error);
    res.status(500).json({ error: 'Failed to update script' });
  }
});

// Delete script
router.delete('/:id', authenticateToken, async (req: AuthenticatedRequest, res) => {
  try {
    const script = await prisma.script.findUnique({
      where: { id: req.params.id }
    });

    if (!script) {
      return res.status(404).json({ error: 'Script not found' });
    }

    // Check ownership
    if (script.uploadedById !== req.user!.userId && req.user!.role !== 'admin') {
      return res.status(403).json({ error: 'Not authorized to delete this script' });
    }

    await prisma.script.delete({ where: { id: req.params.id } });

    res.json({ success: true });
  } catch (error) {
    console.error('Delete script error:', error);
    res.status(500).json({ error: 'Failed to delete script' });
  }
});

export default router;
