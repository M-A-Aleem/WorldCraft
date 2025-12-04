export enum AppState {
  IDLE = 'IDLE',
  GENERATING = 'GENERATING',
  READY_TO_ENTER = 'READY_TO_ENTER',
  IN_WORLD = 'IN_WORLD',
  ERROR = 'ERROR'
}

export enum MediaType {
  VIDEO = 'video',
  IMAGE = 'image'
}

export enum SubscriptionTier {
  FREE = 'FREE',
  STARTER = 'STARTER',
  PRO = 'PRO',
  UNLIMITED = 'UNLIMITED'
}

export type ThemeType = 'NATURE' | 'CITY' | 'DESERT' | 'ALIEN' | 'SNOW';

export interface User {
  id: string;
  email: string;
  credits: number;
  subscription_tier: SubscriptionTier;
  stripe_customer_id?: string;
  stripe_subscription_id?: string;
  subscription_status?: 'active' | 'canceled' | 'past_due' | 'trialing';
  created_at?: string;
  updated_at?: string;
}

export interface PricingTier {
  id: string;
  name: string;
  price: number;
  credits: number | 'unlimited';
  priceId: string;
  type: 'one_time' | 'subscription';
  features: string[];
  popular?: boolean;
}

export interface PaymentTransaction {
  id: string;
  user_id: string;
  stripe_payment_id: string;
  amount: number;
  credits_purchased?: number;
  payment_type: 'one_time' | 'subscription';
  tier: SubscriptionTier;
  status: 'pending' | 'completed' | 'failed' | 'refunded';
  created_at: string;
}

export interface WorldAnalysis {
  theme: ThemeType;
  groundColor: string;
  fogColor: string;
  lightColor: string; // For emissive materials (neon, bioluminescence)
  skyColor: string; // For clouds
  density: 'HIGH' | 'MEDIUM' | 'LOW';
}

export interface GeneratedContent {
  url: string;
  type: MediaType;
  prompt: string;
  analysis: WorldAnalysis;
}

export interface WorldData {
  content: GeneratedContent;
}