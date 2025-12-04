import Stripe from 'stripe';
import { createClient } from '@supabase/supabase-js';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '', {
    apiVersion: '2024-11-20.acacia',
});

// Use service role key for admin operations
const supabase = createClient(
    process.env.VITE_SUPABASE_URL || '',
    process.env.SUPABASE_SERVICE_ROLE_KEY || ''
);

const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET || '';

/**
 * Stripe Webhook Handler
 * Processes payment events and updates user credits
 */
export default async function handler(req: any, res: any) {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    const sig = req.headers['stripe-signature'];

    let event: Stripe.Event;

    try {
        // Verify webhook signature
        event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
    } catch (err: any) {
        console.error('Webhook signature verification failed:', err.message);
        return res.status(400).json({ error: `Webhook Error: ${err.message}` });
    }

    // Handle the event
    try {
        switch (event.type) {
            case 'checkout.session.completed':
                await handleCheckoutCompleted(event.data.object as Stripe.Checkout.Session);
                break;

            case 'invoice.paid':
                await handleInvoicePaid(event.data.object as Stripe.Invoice);
                break;

            case 'customer.subscription.created':
                await handleSubscriptionCreated(event.data.object as Stripe.Subscription);
                break;

            case 'customer.subscription.deleted':
                await handleSubscriptionDeleted(event.data.object as Stripe.Subscription);
                break;

            case 'customer.subscription.updated':
                await handleSubscriptionUpdated(event.data.object as Stripe.Subscription);
                break;

            default:
                console.log(`Unhandled event type: ${event.type}`);
        }

        return res.status(200).json({ received: true });
    } catch (error: any) {
        console.error('Webhook processing error:', error);
        return res.status(500).json({ error: error.message });
    }
}

/**
 * Handle successful checkout session
 */
async function handleCheckoutCompleted(session: Stripe.Checkout.Session) {
    const userId = session.metadata?.user_id;
    const tier = session.metadata?.tier;

    if (!userId || !tier) {
        console.error('Missing metadata in checkout session');
        return;
    }

    // Determine credits based on tier
    const creditsMap: Record<string, number> = {
        'STARTER': 10,
        'PRO': 50,
    };

    const isSubscription = session.mode === 'subscription';
    const credits = creditsMap[tier];

    if (isSubscription) {
        // Handle unlimited subscription
        await supabase
            .from('users')
            .update({
                subscription_tier: tier,
                subscription_status: 'active',
                stripe_subscription_id: session.subscription as string,
            })
            .eq('id', userId);
    } else if (credits) {
        // Add credits for one-time purchase
        await supabase.rpc('add_credits', {
            p_user_id: userId,
            p_credits: credits,
        });

        await supabase
            .from('users')
            .update({ subscription_tier: tier })
            .eq('id', userId);
    }

    // Log payment transaction
    await supabase.from('payments').insert({
        user_id: userId,
        stripe_payment_id: session.payment_intent as string || session.id,
        stripe_session_id: session.id,
        amount: session.amount_total || 0,
        credits_purchased: credits || null,
        payment_type: isSubscription ? 'subscription' : 'one_time',
        tier: tier,
        status: 'completed',
        metadata: {
            session_id: session.id,
            customer_email: session.customer_email,
        },
    });

    console.log(`✅ Payment completed for user ${userId}, tier: ${tier}`);
}

/**
 * Handle recurring invoice payment
 */
async function handleInvoicePaid(invoice: Stripe.Invoice) {
    const subscriptionId = invoice.subscription as string;

    if (!subscriptionId) return;

    const subscription = await stripe.subscriptions.retrieve(subscriptionId);
    const userId = subscription.metadata?.user_id;

    if (!userId) {
        console.error('No user_id in subscription metadata');
        return;
    }

    // Ensure subscription status is active
    await supabase
        .from('users')
        .update({
            subscription_status: 'active',
            subscription_tier: 'UNLIMITED',
        })
        .eq('id', userId);

    console.log(`✅ Subscription payment processed for user ${userId}`);
}

/**
 * Handle new subscription creation
 */
async function handleSubscriptionCreated(subscription: Stripe.Subscription) {
    const userId = subscription.metadata?.user_id;

    if (!userId) return;

    await supabase
        .from('users')
        .update({
            stripe_subscription_id: subscription.id,
            subscription_tier: 'UNLIMITED',
            subscription_status: subscription.status,
        })
        .eq('id', userId);

    console.log(`✅ Subscription created for user ${userId}`);
}

/**
 * Handle subscription cancellation
 */
async function handleSubscriptionDeleted(subscription: Stripe.Subscription) {
    const userId = subscription.metadata?.user_id;

    if (!userId) return;

    await supabase
        .from('users')
        .update({
            subscription_tier: 'FREE',
            subscription_status: 'canceled',
        })
        .eq('id', userId);

    console.log(`✅ Subscription canceled for user ${userId}`);
}

/**
 * Handle subscription updates
 */
async function handleSubscriptionUpdated(subscription: Stripe.Subscription) {
    const userId = subscription.metadata?.user_id;

    if (!userId) return;

    await supabase
        .from('users')
        .update({
            subscription_status: subscription.status,
        })
        .eq('id', userId);

    console.log(`✅ Subscription updated for user ${userId}, status: ${subscription.status}`);
}
