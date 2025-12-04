import { loadStripe, Stripe } from '@stripe/stripe-js';
import { PricingTier, SubscriptionTier } from '../types';

// =====================================================
// STRIPE CLIENT
// =====================================================
let stripePromise: Promise<Stripe | null>;

export const getStripe = () => {
    if (!stripePromise) {
        const publishableKey = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY;
        stripePromise = loadStripe(publishableKey);
    }
    return stripePromise;
};

// =====================================================
// PRICING TIERS CONFIGURATION
// =====================================================
export const PRICING_TIERS: PricingTier[] = [
    {
        id: 'starter',
        name: 'Starter Pack',
        price: 20,
        credits: 10,
        priceId: import.meta.env.VITE_STRIPE_PRICE_STARTER || '',
        type: 'one_time',
        features: [
            '10 World Generations',
            '4K Image Quality',
            'All Themes Available',
            'No Expiration'
        ]
    },
    {
        id: 'pro',
        name: 'Pro Pack',
        price: 80,
        credits: 50,
        priceId: import.meta.env.VITE_STRIPE_PRICE_PRO || '',
        type: 'one_time',
        popular: true,
        features: [
            '50 World Generations',
            '4K Image Quality',
            'Priority Veo Access',
            'Advanced Themes',
            'No Expiration'
        ]
    },
    {
        id: 'unlimited',
        name: 'Unlimited',
        price: 900,
        credits: 'unlimited',
        priceId: import.meta.env.VITE_STRIPE_PRICE_UNLIMITED || '',
        type: 'subscription',
        features: [
            'Unlimited Generations',
            '8K Ultra Quality',
            'Priority Processing',
            'Early Feature Access',
            'Premium Support',
            'Cancel Anytime'
        ]
    }
];

// =====================================================
// STRIPE CHECKOUT
// =====================================================

export interface CheckoutSessionResponse {
    sessionId?: string;
    url?: string;
    error?: string;
}

/**
 * Create a Stripe Checkout session
 */
export async function createCheckoutSession(
    priceId: string,
    userId: string,
    tier: SubscriptionTier
): Promise<CheckoutSessionResponse> {
    try {
        const response = await fetch('/api/checkout', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                priceId,
                userId,
                tier
            }),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to create checkout session');
        }

        const data = await response.json();
        return data;
    } catch (error: any) {
        console.error('Checkout error:', error);
        return { error: error.message };
    }
}

/**
 * Redirect to Stripe Checkout
 */
export async function redirectToCheckout(tier: PricingTier, userId: string): Promise<void> {
    const stripe = await getStripe();

    if (!stripe) {
        throw new Error('Stripe failed to load');
    }

    // Map tier ID to SubscriptionTier enum
    const tierMap: Record<string, SubscriptionTier> = {
        'starter': SubscriptionTier.STARTER,
        'pro': SubscriptionTier.PRO,
        'unlimited': SubscriptionTier.UNLIMITED
    };

    const subscriptionTier = tierMap[tier.id];

    const { sessionId, error } = await createCheckoutSession(
        tier.priceId,
        userId,
        subscriptionTier
    );

    if (error) {
        throw new Error(error);
    }

    if (!sessionId) {
        throw new Error('No session ID returned');
    }

    // Redirect to Stripe Checkout
    const { error: stripeError } = await stripe.redirectToCheckout({ sessionId });

    if (stripeError) {
        throw new Error(stripeError.message);
    }
}

/**
 * Get tier by ID
 */
export function getTierById(tierId: string): PricingTier | undefined {
    return PRICING_TIERS.find(tier => tier.id === tierId);
}

/**
 * Get tier by price ID
 */
export function getTierByPriceId(priceId: string): PricingTier | undefined {
    return PRICING_TIERS.find(tier => tier.priceId === priceId);
}
