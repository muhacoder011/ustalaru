export type UserRole = 'customer' | 'master' | 'admin';
export type UserStatus = 'active' | 'blocked';
export type MasterStatus = 'pending' | 'active' | 'blocked';
export type OrderStatus = 'new' | 'in_progress' | 'completed' | 'rejected';

export interface User {
  id: string;
  firstName: string;
  lastName: string;
  phone: string;
  password?: string;
  role: UserRole;
  status: UserStatus;
  createdAt: string;
}

export interface MasterProfile {
  userId: string;
  category: string;
  experience: number; // in years
  region: string;
  district: string;
  bio: string;
  about: string;
  rating: number;
  status: MasterStatus;
  jobsCount: number;
  portfolio: string[]; // Base64 or local image paths
}

export interface Order {
  id: string;
  customerId: string;
  customerName: string;
  description: string;
  address: string;
  image?: string; // Image payload
  status: OrderStatus;
  category: string;
  masterId?: string; // Appointed master
  masterName?: string; // Appointed master's full name (first + last)
  completionRequested: boolean; // Initiated by master, pending Admin approval
  createdAt: string;
  bookingDate?: string; // Requested booking date for direct orders (qaysi kunga)
  directInvite?: boolean; // Flag to identify a direct specific hire request
  rescheduledDate?: string; // Postponement/rescheduled date value
  isFormalized?: boolean; // Flag indicating if a chat channel order has been formalized
}

export interface ChatMessage {
  id: string;
  orderId: string;
  senderId: string;
  receiverId: string;
  message: string;
  image?: string; // base64 payload if sent image
  timestamp: string;
  read: boolean;
}

export interface MasterWithUser {
  user: User;
  master: MasterProfile;
}

export interface DashboardStats {
  totalUsers: number;
  totalMasters: number;
  activeOrders: number;
  completedOrders: number;
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  imageUrl?: string;
  active: boolean;
  createdAt: string;
}

