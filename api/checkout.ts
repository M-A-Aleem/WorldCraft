import Stripe from 'stripe';
import { supabase } from '../lib/backend';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '', {
    apiVersion: '2024-11-20.acacia',
});

interface CheckoutRequest {
    priceId: string;
    userId: string;
    tier: string;
}

/**
 * Create Stripe Checkout Session
 * This is a serverless function endpoint
 */
export default async function handler(req: any, res: any) {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    try {
        const { priceId, userId, tier }: CheckoutRequest = req.body;

        if (!priceId || !userId || !tier) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        // Get user from Supabase
        const { data: user, error: userError } = await supabase
            .from('users')
            .select('email, stripe_customer_id')
            .eq('id', userId)
            .single();

        if (userError || !user) {
            return res.status(404).json({ error: 'User not found' });
        }

        // Create or retrieve Stripe customer
        let customerId = user.stripe_customer_id;

        if (!customerId) {
            const customer = await stripe.customers.create({
                email: user.email,
                metadata: {
                    supabase_user_id: userId,
                },
            });
            customerId = customer.id;

            // Update user with Stripe customer ID
            await supabase
                .from('users')
                .update({ stripe_customer_id: customerId })
                .eq('id', userId);
        }

        // Determine if this is a subscription or one-time payment
        const price = await stripe.prices.retrieve(priceId);
        const isSubscription = price.type === 'recurring';

        // Create Checkout Session
        const appUrl = process.env.VITE_APP_URL || 'http://localhost:5173';

        const sessionParams: Stripe.Checkout.SessionCreateParams = {
            customer: customerId,
            line_items: [
                {
                    price: priceId,
                    quantity: 1,
                },
            ],
            mode: isSubscription ? 'subscription' : 'payment',
            success_url: `${appUrl}?success=true&session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${appUrl}?canceled=true`,
            metadata: {
                user_id: userId,
                tier: tier,
            },
        };

        const session = await stripe.checkout.sessions.create(sessionParams);

        return res.status(200).json({
            sessionId: session.id,
            url: session.url,
        });
    } catch (error: any) {
        console.error('Checkout error:', error);
        return res.status(500).json({ error: error.message });
    }
}
