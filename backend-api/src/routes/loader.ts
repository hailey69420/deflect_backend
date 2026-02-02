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

// Get loader configuration - for C++ client
router.get('/config', authenticateToken, async (req: AuthenticatedRequest, res) => {
  try {
    const subscriptions = await prisma.subscription.findMany({
      where: { userId: req.user!.userId },
      include: {
        script: {
          include: {
            uploadedBy: { select: { username: true } }
          }
        }
      }
    });

    res.json({
      userId: req.user!.userId,
      username: req.user!.username,
      role: req.user!.role,
      apiVersion: '1.0.0',
      subscribedScripts: subscriptions.map(s => ({
        id: s.script.id,
        name: s.script.name,
        description: s.script.description,
        version: s.script.version,
        size: formatFileSize(s.script.size),
        uploadedBy: s.script.uploadedBy.username,
        downloadUrl: `/api/v1/scripts/${s.script.id}/download`,
        subscribedAt: s.createdAt
      }))
    });
  } catch (error) {
    console.error('Get loader config error:', error);
    res.status(500).json({ error: 'Failed to fetch loader configuration' });
  }
});

// Get loader SDK info
router.get('/sdk', authenticateToken, async (req: AuthenticatedRequest, res) => {
  try {
    res.json({
      version: '1.0.0',
      downloadUrl: '/sdk/deflect-loader-v1.0.0.zip',
      checksum: 'sha256:abc123...',
      releaseDate: '2024-01-15',
      changelog: [
        'Initial release',
        'Support for Lua 5.4',
        'Improved error handling'
      ],
      requirements: {
        minCppVersion: 'C++17',
        supportedPlatforms: ['Windows', 'Linux'],
        dependencies: ['libcurl', 'nlohmann-json']
      }
    });
  } catch (error) {
    console.error('Get SDK info error:', error);
    res.status(500).json({ error: 'Failed to fetch SDK info' });
  }
});

// Execute Lua code (for web-based testing)
router.post('/execute', authenticateToken, async (req: AuthenticatedRequest, res) => {
  try {
    const { code, scriptId } = req.body;

    if (!code) {
      return res.status(400).json({ error: 'Code is required' });
    }

    // If scriptId provided, verify user is subscribed
    if (scriptId) {
      const subscription = await prisma.subscription.findFirst({
        where: { userId: req.user!.userId, scriptId }
      });

      if (!subscription) {
        return res.status(403).json({ error: 'You must subscribe to execute this script' });
      }
    }

    // Note: Actual Lua execution would require a sandboxed environment
    // This is just a placeholder for the API structure
    res.json({
      success: true,
      message: 'Code execution is handled by the C++ loader',
      note: 'Use the C++ loader SDK for actual script execution'
    });
  } catch (error) {
    console.error('Execute error:', error);
    res.status(500).json({ error: 'Execution failed' });
  }
});

export default router;
