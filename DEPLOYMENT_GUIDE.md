# Deflect Cloud - Deployment & Database Integration Guide

## Table of Contents
1. [Project Structure](#project-structure)
2. [Backend API Setup](#backend-api-setup)
3. [Database Schema](#database-schema)
4. [Deployment Options](#deployment-options)
5. [Environment Configuration](#environment-configuration)
6. [Security Considerations](#security-considerations)

---

## Project Structure

Your project should have this structure:

```
deflect-cloud/
├── frontend/                 # React app (what we built)
│   ├── src/
│   ├── dist/                # Build output
│   └── package.json
├── backend/                  # Your API server
│   ├── src/
│   │   ├── routes/
│   │   ├── models/
│   │   ├── middleware/
│   │   └── index.ts
│   └── package.json
├── database/
│   └── schema.sql
└── docker-compose.yml       # Optional: for easy deployment
```

---

## Backend API Setup

### Option 1: Node.js + Express (Recommended)

```bash
mkdir backend && cd backend
npm init -y
npm install express cors helmet bcryptjs jsonwebtoken pg prisma @prisma/client
npm install -D typescript @types/express @types/node @types/bcryptjs @types/jsonwebtoken ts-node nodemon
```

### `backend/src/index.ts`

```typescript
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const app = express();
const prisma = new PrismaClient();
const PORT = process.env.PORT || 3001;
const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-key';

// Middleware
app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true
}));
app.use(express.json());

// Authentication Middleware
const authenticateToken = (req: any, res: any, next: any) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  
  if (!token) return res.sendStatus(401);
  
  jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
    if (err) return res.sendStatus(403);
    req.user = user;
    next();
  });
};

// ============ AUTH ROUTES ============

// Login
app.post('/api/v1/auth/login', async (req, res) => {
  const { username, password } = req.body;
  
  const user = await prisma.user.findUnique({ where: { username } });
  if (!user) return res.status(401).json({ error: 'Invalid credentials' });
  
  const validPassword = await bcrypt.compare(password, user.password);
  if (!validPassword) return res.status(401).json({ error: 'Invalid credentials' });
  
  const token = jwt.sign(
    { userId: user.id, username: user.username, role: user.role },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
  
  res.json({
    token,
    user: {
      id: user.id,
      username: user.username,
      role: user.role,
      bio: user.bio,
      joinedAt: user.createdAt
    }
  });
});

// Register
app.post('/api/v1/auth/register', async (req, res) => {
  const { username, password } = req.body;
  
  const existingUser = await prisma.user.findUnique({ where: { username } });
  if (existingUser) return res.status(400).json({ error: 'Username already exists' });
  
  const hashedPassword = await bcrypt.hash(password, 10);
  
  const user = await prisma.user.create({
    data: {
      username,
      password: hashedPassword,
      role: 'user'
    }
  });
  
  const token = jwt.sign(
    { userId: user.id, username: user.username, role: user.role },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
  
  res.json({
    token,
    user: {
      id: user.id,
      username: user.username,
      role: user.role,
      joinedAt: user.createdAt
    }
  });
});

// Verify Token
app.get('/api/v1/auth/verify', authenticateToken, (req: any, res) => {
  res.json({ user: req.user });
});

// ============ SCRIPTS ROUTES ============

// Get all scripts
app.get('/api/v1/scripts', authenticateToken, async (req: any, res) => {
  const scripts = await prisma.script.findMany({
    include: {
      uploadedBy: {
        select: { username: true }
      },
      subscribers: {
        where: { userId: req.user.userId },
        select: { id: true }
      }
    }
  });
  
  res.json({
    scripts: scripts.map(s => ({
      id: s.id,
      name: s.name,
      uploadedBy: s.uploadedBy.username,
      uploadedAt: s.createdAt,
      size: formatFileSize(s.size),
      subscribed: s.subscribers.length > 0,
      downloads: s.downloadCount,
      version: s.version
    }))
  });
});

// Get single script
app.get('/api/v1/scripts/:id', authenticateToken, async (req, res) => {
  const script = await prisma.script.findUnique({
    where: { id: req.params.id },
    include: { uploadedBy: { select: { username: true } } }
  });
  
  if (!script) return res.status(404).json({ error: 'Script not found' });
  
  res.json(script);
});

// Download script
app.get('/api/v1/scripts/:id/download', authenticateToken, async (req: any, res) => {
  const script = await prisma.script.findUnique({
    where: { id: req.params.id },
    include: { subscribers: { where: { userId: req.user.userId } } }
  });
  
  if (!script) return res.status(404).json({ error: 'Script not found' });
  if (script.subscribers.length === 0) {
    return res.status(403).json({ error: 'You must subscribe to download this script' });
  }
  
  // Increment download count
  await prisma.script.update({
    where: { id: req.params.id },
    data: { downloadCount: { increment: 1 } }
  });
  
  // Return script content (stored in file system or S3)
  res.setHeader('Content-Disposition', `attachment; filename="${script.name}"`);
  res.setHeader('Content-Type', 'text/plain');
  
  // Read and send file content
  const fs = require('fs');
  const path = require('path');
  const filePath = path.join(__dirname, '../uploads', script.filePath);
  
  if (fs.existsSync(filePath)) {
    fs.createReadStream(filePath).pipe(res);
  } else {
    res.status(404).json({ error: 'File not found on server' });
  }
});

// Upload script
app.post('/api/v1/scripts', authenticateToken, async (req: any, res) => {
  // In production, use multer for file uploads
  const { name, description, content } = req.body;
  
  const script = await prisma.script.create({
    data: {
      name,
      description,
      content,
      size: Buffer.byteLength(content, 'utf8'),
      version: '1.0.0',
      uploadedById: req.user.userId
    }
  });
  
  // Log activity
  await prisma.activity.create({
    data: {
      type: 'upload',
      userId: req.user.userId,
      scriptId: script.id
    }
  });
  
  res.json(script);
});

// Delete script
app.delete('/api/v1/scripts/:id', authenticateToken, async (req: any, res) => {
  const script = await prisma.script.findUnique({
    where: { id: req.params.id }
  });
  
  if (!script) return res.status(404).json({ error: 'Script not found' });
  if (script.uploadedById !== req.user.userId && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Not authorized' });
  }
  
  await prisma.script.delete({ where: { id: req.params.id } });
  res.json({ success: true });
});

// ============ SUBSCRIPTIONS ROUTES ============

// Subscribe to script
app.post('/api/v1/scripts/:id/subscribe', authenticateToken, async (req: any, res) => {
  const existing = await prisma.subscription.findFirst({
    where: { userId: req.user.userId, scriptId: req.params.id }
  });
  
  if (existing) return res.status(400).json({ error: 'Already subscribed' });
  
  await prisma.subscription.create({
    data: {
      userId: req.user.userId,
      scriptId: req.params.id
    }
  });
  
  // Log activity
  await prisma.activity.create({
    data: {
      type: 'subscribe',
      userId: req.user.userId,
      scriptId: req.params.id
    }
  });
  
  res.json({ success: true });
});

// Unsubscribe from script
app.delete('/api/v1/scripts/:id/subscribe', authenticateToken, async (req: any, res) => {
  await prisma.subscription.deleteMany({
    where: {
      userId: req.user.userId,
      scriptId: req.params.id
    }
  });
  
  // Log activity
  await prisma.activity.create({
    data: {
      type: 'unsubscribe',
      userId: req.user.userId,
      scriptId: req.params.id
    }
  });
  
  res.json({ success: true });
});

// Get user's subscriptions
app.get('/api/v1/subscriptions', authenticateToken, async (req: any, res) => {
  const subscriptions = await prisma.subscription.findMany({
    where: { userId: req.user.userId },
    include: {
      script: {
        include: { uploadedBy: { select: { username: true } } }
      }
    }
  });
  
  res.json({
    subscriptions: subscriptions.map(s => ({
      id: s.script.id,
      name: s.script.name,
      uploadedBy: s.script.uploadedBy.username,
      size: formatFileSize(s.script.size),
      subscribedAt: s.createdAt
    }))
  });
});

// ============ SHOUTBOX ROUTES ============

// Get messages
app.get('/api/v1/shoutbox', authenticateToken, async (req, res) => {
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
});

// Post message
app.post('/api/v1/shoutbox', authenticateToken, async (req: any, res) => {
  const { message } = req.body;
  
  if (!message || message.trim().length === 0) {
    return res.status(400).json({ error: 'Message cannot be empty' });
  }
  
  const msg = await prisma.shoutboxMessage.create({
    data: {
      message: message.trim(),
      userId: req.user.userId
    },
    include: {
      user: {
        select: { id: true, username: true, role: true }
      }
    }
  });
  
  res.json({
    id: msg.id,
    user: msg.user,
    message: msg.message,
    timestamp: 'Just now'
  });
});

// ============ ACTIVITY ROUTES ============

// Get recent activity
app.get('/api/v1/activity', authenticateToken, async (req, res) => {
  const activities = await prisma.activity.findMany({
    take: 20,
    orderBy: { createdAt: 'desc' },
    include: {
      user: { select: { id: true, username: true, role: true } },
      script: { select: { id: true, name: true } }
    }
  });
  
  res.json({
    activities: activities.map(a => ({
      id: a.id,
      type: a.type,
      user: a.user,
      script: a.script,
      timestamp: formatTimestamp(a.createdAt)
    }))
  });
});

// ============ USER PROFILE ROUTES ============

// Get user profile
app.get('/api/v1/users/:id', authenticateToken, async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.params.id },
    include: {
      scripts: true,
      subscriptions: true
    }
  });
  
  if (!user) return res.status(404).json({ error: 'User not found' });
  
  res.json({
    id: user.id,
    username: user.username,
    role: user.role,
    bio: user.bio,
    joinedAt: user.createdAt,
    scriptsCount: user.scripts.length,
    subscriptionsCount: user.subscriptions.length
  });
});

// Update profile
app.put('/api/v1/users/:id', authenticateToken, async (req: any, res) => {
  if (req.user.userId !== req.params.id && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Not authorized' });
  }
  
  const { bio } = req.body;
  
  const user = await prisma.user.update({
    where: { id: req.params.id },
    data: { bio }
  });
  
  res.json({ success: true, user });
});

// ============ C++ LOADER API ============

// Get loader config
app.get('/api/v1/loader/config', authenticateToken, async (req: any, res) => {
  const subscriptions = await prisma.subscription.findMany({
    where: { userId: req.user.userId },
    include: { script: true }
  });
  
  res.json({
    userId: req.user.userId,
    username: req.user.username,
    subscribedScripts: subscriptions.map(s => ({
      id: s.script.id,
      name: s.script.name,
      version: s.script.version,
      downloadUrl: `/api/v1/scripts/${s.script.id}/download`
    }))
  });
});

// Helper functions
function formatFileSize(bytes: number): string {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
}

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

// Start server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
```

---

## Database Schema

### `backend/prisma/schema.prisma`

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model User {
  id            String    @id @default(uuid())
  username      String    @unique
  password      String
  role          String    @default("user") // user, admin, developer
  bio           String?
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt

  // Relations
  scripts       Script[]
  subscriptions Subscription[]
  shoutboxMessages ShoutboxMessage[]
  activities    Activity[]
}

model Script {
  id            String    @id @default(uuid())
  name          String
  description   String?
  content       String?   // Store content directly or use filePath
  filePath      String?   // Path to stored file
  size          Int       @default(0)
  version       String    @default("1.0.0")
  downloadCount Int       @default(0)
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt

  // Relations
  uploadedById  String
  uploadedBy    User      @relation(fields: [uploadedById], references: [id])
  subscribers   Subscription[]
  activities    Activity[]
}

model Subscription {
  id        String   @id @default(uuid())
  createdAt DateTime @default(now())

  // Relations
  userId    String
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  scriptId  String
  script    Script   @relation(fields: [scriptId], references: [id], onDelete: Cascade)

  @@unique([userId, scriptId])
}

model ShoutboxMessage {
  id        String   @id @default(uuid())
  message   String
  createdAt DateTime @default(now())

  // Relations
  userId    String
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
}

model Activity {
  id        String   @id @default(uuid())
  type      String   // upload, subscribe, unsubscribe, update
  createdAt DateTime @default(now())

  // Relations
  userId    String
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  scriptId  String?
  script    Script?   @relation(fields: [scriptId], references: [id], onDelete: SetNull)
}
```

### Initialize Database

```bash
cd backend
npx prisma init
npx prisma migrate dev --name init
npx prisma generate
```

---

## Deployment Options

### Option 1: VPS (DigitalOcean, Linode, Vultr)

```bash
# 1. Build frontend
cd frontend
npm run build

# 2. Copy build to server
scp -r dist/* root@your-server:/var/www/deflect-cloud/

# 3. On server, install Node.js and PM2
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs
npm install -g pm2

# 4. Clone backend and install
git clone your-repo.git /opt/deflect-cloud-backend
cd /opt/deflect-cloud-backend
npm install
npm run build

# 5. Create PM2 config (ecosystem.config.js)
cat > ecosystem.config.js << 'EOF'
module.exports = {
  apps: [{
    name: 'deflect-api',
    script: './dist/index.js',
    instances: 1,
    autorestart: true,
    watch: false,
    max_memory_restart: '1G',
    env: {
      NODE_ENV: 'production',
      PORT: 3001,
      DATABASE_URL: 'postgresql://user:pass@localhost:5432/deflect',
      JWT_SECRET: 'your-super-secret-key-change-this',
      FRONTEND_URL: 'https://your-domain.com'
    }
  }]
};
EOF

# 6. Start with PM2
pm2 start ecosystem.config.js
pm2 save
pm2 startup

# 7. Setup Nginx
sudo apt install nginx
sudo nano /etc/nginx/sites-available/deflect-cloud
```

### Nginx Configuration

```nginx
server {
    listen 80;
    server_name your-domain.com;
    
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name your-domain.com;

    ssl_certificate /path/to/cert.pem;
    ssl_certificate_key /path/to/key.pem;

    # Frontend
    location / {
        root /var/www/deflect-cloud;
        try_files $uri $uri/ /index.html;
    }

    # API
    location /api/ {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

### Option 2: Docker Deployment

```yaml
# docker-compose.yml
version: '3.8'

services:
  postgres:
    image: postgres:15-alpine
    environment:
      POSTGRES_USER: deflect
      POSTGRES_PASSWORD: your-password
      POSTGRES_DB: deflect
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - "5432:5432"

  backend:
    build: ./backend
    environment:
      DATABASE_URL: postgresql://deflect:your-password@postgres:5432/deflect
      JWT_SECRET: your-super-secret-key
      FRONTEND_URL: http://localhost
      PORT: 3001
    ports:
      - "3001:3001"
    depends_on:
      - postgres

  frontend:
    build: ./frontend
    ports:
      - "80:80"
    depends_on:
      - backend

volumes:
  postgres_data:
```

```dockerfile
# backend/Dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npx prisma generate
RUN npm run build
EXPOSE 3001
CMD ["node", "dist/index.js"]
```

```dockerfile
# frontend/Dockerfile
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

### Option 3: Cloud Platforms

#### Railway / Render / Fly.io (Easiest)

1. Push code to GitHub
2. Connect repository to platform
3. Set environment variables
4. Deploy automatically

#### AWS (EC2 + RDS)

```bash
# 1. Create RDS PostgreSQL instance
# 2. Launch EC2 instance (Ubuntu 22.04)
# 3. Setup security groups
# 4. Deploy using same steps as VPS
```

---

## Environment Configuration

### `.env` (Backend)

```env
# Database
DATABASE_URL=postgresql://user:password@localhost:5432/deflect

# JWT
JWT_SECRET=your-super-secret-key-min-32-characters-long
JWT_EXPIRES_IN=7d

# Server
PORT=3001
NODE_ENV=production

# CORS
FRONTEND_URL=https://your-domain.com

# File Storage (optional - for S3)
AWS_ACCESS_KEY_ID=
AWS_SECRET_ACCESS_KEY=
AWS_S3_BUCKET=
AWS_REGION=
```

### Frontend API Config

Create `frontend/src/config/api.ts`:

```typescript
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

export const API_ENDPOINTS = {
  auth: {
    login: `${API_BASE_URL}/api/v1/auth/login`,
    register: `${API_BASE_URL}/api/v1/auth/register`,
    verify: `${API_BASE_URL}/api/v1/auth/verify`,
  },
  scripts: {
    list: `${API_BASE_URL}/api/v1/scripts`,
    get: (id: string) => `${API_BASE_URL}/api/v1/scripts/${id}`,
    download: (id: string) => `${API_BASE_URL}/api/v1/scripts/${id}/download`,
    subscribe: (id: string) => `${API_BASE_URL}/api/v1/scripts/${id}/subscribe`,
  },
  shoutbox: `${API_BASE_URL}/api/v1/shoutbox`,
  activity: `${API_BASE_URL}/api/v1/activity`,
  loader: `${API_BASE_URL}/api/v1/loader/config`,
};
```

---

## Security Considerations

### 1. HTTPS Only
```nginx
# Force HTTPS
add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
```

### 2. Rate Limiting
```typescript
import rateLimit from 'express-rate-limit';

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each IP to 100 requests per windowMs
});

app.use('/api/', limiter);
```

### 3. Input Validation
```typescript
import { z } from 'zod';

const loginSchema = z.object({
  username: z.string().min(3).max(20),
  password: z.string().min(8)
});
```

### 4. SQL Injection Protection
- Use Prisma ORM (already parameterized)
- Never use raw queries with user input

### 5. XSS Protection
```typescript
import xss from 'xss';

// Sanitize user input
const sanitizedMessage = xss(req.body.message);
```

### 6. File Upload Security
```typescript
import multer from 'multer';

const upload = multer({
  limits: { fileSize: 1024 * 1024 }, // 1MB max
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'text/plain' || file.originalname.endsWith('.lua')) {
      cb(null, true);
    } else {
      cb(new Error('Only .lua files allowed'));
    }
  }
});
```

---

## C++ Loader Integration

Your C++ application needs to:

```cpp
// deflect_loader.h
#pragma once
#include <string>
#include <vector>
#include <curl/curl.h>
#include <nlohmann/json.hpp>

class DeflectLoader {
private:
    std::string apiKey;
    std::string baseUrl = "https://your-domain.com/api/v1";
    
public:
    bool initialize(const std::string& key);
    bool authenticate();
    std::vector<ScriptInfo> getSubscribedScripts();
    std::string downloadScript(const std::string& scriptId);
    bool executeLua(const std::string& luaCode);
};
```

---

## Next Steps

1. **Set up your database** (PostgreSQL recommended)
2. **Deploy the backend API** to your server
3. **Update frontend API URLs** to point to your backend
4. **Build and deploy frontend** to your web server
5. **Configure SSL certificate** (Let's Encrypt is free)
6. **Test all endpoints** with a tool like Postman
7. **Set up monitoring** (PM2, UptimeRobot)

Need help with any specific part? Let me know!
