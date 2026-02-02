export interface Script {
  id: string;
  name: string;
  description?: string;
  uploadedBy: string;
  uploadedAt: string;
  size: string;
  subscribed: boolean;
  downloads?: number;
  version?: string;
}

export interface User {
  id: string;
  username: string;
  avatar?: string;
  role: 'user' | 'admin' | 'developer';
  joinedAt: string;
  scriptsCount: number;
  subscriptionsCount: number;
  bio?: string;
}

export interface ShoutboxMessage {
  id: string;
  user: User;
  message: string;
  timestamp: string;
}

export interface ActivityItem {
  id: string;
  type: 'upload' | 'subscribe' | 'unsubscribe' | 'update';
  user: User;
  script?: Script;
  timestamp: string;
}

export interface APIDocumentation {
  id: string;
  title: string;
  description: string;
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  endpoint?: string;
  code?: string;
}
