import React, { useState } from 'react';
import { PricingTier, User } from '../types';
import { PRICING_TIERS, redirectToCheckout } from '../lib/stripeService';
import {
    Dialog,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    Card,
    CardHeader,
    CardContent,
    CardFooter,
    Button,
    Badge
} from './UIComponents';
import {
    Sparkles,
    Check,
    Zap,
    Crown,
    Loader2,
    AlertCircle
} from 'lucide-react';

interface PricingModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    user: User;
}

export default function PricingModal({ open, onOpenChange, user }: PricingModalProps) {
    const [loading, setLoading] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    const handlePurchase = async (tier: PricingTier) => {
        setLoading(tier.id);
        setError(null);

        try {
            await redirectToCheckout(tier, user.id);
        } catch (err: any) {
            console.error('Purchase error:', err);
            setError(err.message || 'Failed to start checkout. Please try again.');
            setLoading(null);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <div className="max-w-6xl mx-auto">
                {/* Header */}
                <div className="text-center mb-8">
                    <div className="inline-flex items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 p-3 shadow-lg shadow-indigo-500/20 mb-4">
                        <Sparkles className="h-8 w-8 text-white" />
                    </div>
                    <DialogHeader>
                        <DialogTitle className="text-3xl mb-2">Unlock Infinite Creation</DialogTitle>
                        <DialogDescription className="text-base text-gray-400">
                            Choose the perfect plan to bring your worlds to life
                        </DialogDescription>
                    </DialogHeader>
                </div>

                {/* Error Message */}
                {error && (
                    <div className="mb-6 p-4 rounded-lg bg-red-500/10 border border-red-500/30 flex items-start gap-3">
                        <AlertCircle className="h-5 w-5 text-red-500 flex-shrink-0 mt-0.5" />
                        <div>
                            <p className="text-sm text-red-400 font-medium">Payment Error</p>
                            <p className="text-xs text-red-300 mt-1">{error}</p>
                        </div>
                    </div>
                )}

                {/* Pricing Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {PRICING_TIERS.map((tier) => {
                        const isLoading = loading === tier.id;
                        const isUnlimited = tier.credits === 'unlimited';

                        return (
                            <Card
                                key={tier.id}
                                className={`relative overflow-hidden transition-all duration-300 ${tier.popular
                                        ? 'border-indigo-500/50 bg-indigo-500/5 scale-105 shadow-xl shadow-indigo-500/10'
                                        : 'border-white/10 bg-black/40 hover:border-white/20'
                                    }`}
                            >
                                {/* Popular Badge */}
                                {tier.popular && (
                                    <div className="absolute top-0 right-0">
                                        <div className="bg-gradient-to-r from-indigo-500 to-purple-600 text-white text-xs font-bold px-3 py-1 rounded-bl-lg">
                                            MOST POPULAR
                                        </div>
                                    </div>
                                )}

                                <CardHeader className="pb-4">
                                    <div className="flex items-center justify-between mb-2">
                                        <h3 className="text-xl font-bold text-white">{tier.name}</h3>
                                        {isUnlimited && <Crown className="h-5 w-5 text-yellow-400" />}
                                    </div>

                                    <div className="flex items-baseline gap-1">
                                        <span className="text-4xl font-extrabold text-white">${tier.price}</span>
                                        {tier.type === 'subscription' && (
                                            <span className="text-gray-400 text-sm">/month</span>
                                        )}
                                    </div>

                                    <div className="mt-2">
                                        {isUnlimited ? (
                                            <Badge variant="secondary" className="bg-yellow-500/20 text-yellow-400 border-yellow-500/30">
                                                <Zap className="h-3 w-3 mr-1" />
                                                Unlimited Tokens
                                            </Badge>
                                        ) : (
                                            <Badge variant="outline" className="border-indigo-500/30 text-indigo-400">
                                                {tier.credits} Tokens
                                            </Badge>
                                        )}
                                    </div>
                                </CardHeader>

                                <CardContent className="pb-6">
                                    <ul className="space-y-3">
                                        {tier.features.map((feature, idx) => (
                                            <li key={idx} className="flex items-start gap-2 text-sm">
                                                <Check className="h-4 w-4 text-green-400 flex-shrink-0 mt-0.5" />
                                                <span className="text-gray-300">{feature}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </CardContent>

                                <CardFooter>
                                    <Button
                                        onClick={() => handlePurchase(tier)}
                                        disabled={isLoading || !!loading}
                                        className={`w-full ${tier.popular
                                                ? 'bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white border-none shadow-lg shadow-indigo-500/20'
                                                : 'bg-white/10 hover:bg-white/20 text-white border-white/20'
                                            }`}
                                        size="lg"
                                    >
                                        {isLoading ? (
                                            <>
                                                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                                Processing...
                                            </>
                                        ) : (
                                            <>
                                                {tier.type === 'subscription' ? 'Subscribe Now' : 'Purchase Now'}
                                            </>
                                        )}
                                    </Button>
                                </CardFooter>
                            </Card>
                        );
                    })}
                </div>

                {/* Footer Note */}
                <div className="mt-8 text-center">
                    <p className="text-xs text-gray-500">
                        Secure payment powered by Stripe • Cancel subscriptions anytime • No hidden fees
                    </p>
                </div>
            </div>
        </Dialog>
    );
}
