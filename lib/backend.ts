import { createClient } from '@supabase/supabase-js';
import { User, SubscriptionTier } from '../types';

// =====================================================
// SUPABASE CLIENT
// =====================================================
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// =====================================================
// POSTHOG ANALYTICS (Optional)
// =====================================================
export const posthog = {
    capture: (eventName: string, properties?: any) => {
        // If you want to integrate PostHog, add the SDK here
        console.log(`[Analytics] ${eventName}`, properties);
    }
};

// =====================================================
// HELPER FUNCTIONS
// =====================================================

/**
 * Get current user with profile data
 */
export async function getCurrentUser(): Promise<User | null> {
    const { data: { user: authUser }, error } = await supabase.auth.getUser();

    if (error || !authUser) {
        return null;
    }

    // Fetch user profile from public.users table
    const { data: profile, error: profileError } = await supabase
        .from('users')
        .select('*')
        .eq('id', authUser.id)
        .single();

    if (profileError || !profile) {
        return null;
    }

    return {
        id: profile.id,
        email: profile.email,
        credits: profile.credits,
        subscription_tier: profile.subscription_tier as SubscriptionTier,
        stripe_customer_id: profile.stripe_customer_id,
        stripe_subscription_id: profile.stripe_subscription_id,
        subscription_status: profile.subscription_status,
        created_at: profile.created_at,
        updated_at: profile.updated_at
    };
}

/**
 * Update user credits
 */
export async function updateUserCredits(userId: string, newCredits: number): Promise<User | null> {
    const { data, error } = await supabase
        .from('users')
        .update({ credits: newCredits })
        .eq('id', userId)
        .select()
        .single();

    if (error || !data) {
        console.error('Error updating credits:', error);
        return null;
    }

    return {
        id: data.id,
        email: data.email,
        credits: data.credits,
        subscription_tier: data.subscription_tier as SubscriptionTier,
        stripe_customer_id: data.stripe_customer_id,
        stripe_subscription_id: data.stripe_subscription_id,
        subscription_status: data.subscription_status,
        created_at: data.created_at,
        updated_at: data.updated_at
    };
}

/**
 * Deduct credits from user (with validation)
 */
export async function deductCredits(userId: string, amount: number = 1): Promise<boolean> {
    const { data, error } = await supabase.rpc('deduct_credits', {
        p_user_id: userId,
        p_credits: amount
    });

    if (error) {
        console.error('Error deducting credits:', error);
        return false;
    }

    return data === true;
}

/**
 * Add credits to user
 */
export async function addCredits(userId: string, amount: number): Promise<void> {
    const { error } = await supabase.rpc('add_credits', {
        p_user_id: userId,
        p_credits: amount
    });

    if (error) {
        console.error('Error adding credits:', error);
        throw error;
    }
}

/**
 * Check if user has unlimited subscription
 */
export function hasUnlimitedAccess(user: User): boolean {
    return user.subscription_tier === SubscriptionTier.UNLIMITED &&
        user.subscription_status === 'active';
}
