import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Check, Crown, Star, Zap, Loader2 } from "lucide-react";
import { useAuth } from "@/lib/auth";

const plans = [
  {
    name: "Free",
    price: "£0",
    period: "forever",
    description: "Perfect for casual punters",
    features: [
      "Track up to 5 horses",
      "Basic betting statistics",
      "Standard race cards",
      "Community leagues",
    ],
    limitations: [
      "Limited historical data",
      "Basic analytics only",
    ],
    current: true,
    cta: "Current Plan",
    icon: Star,
    priceId: null, // No Stripe price ID for free plan
  },
  {
    name: "Pro",
    price: "£9.99",
    period: "month",
    description: "For serious racing enthusiasts",
    features: [
      "Unlimited horse tracking",
      "Advanced analytics & insights",
      "Historical performance data",
      "Premium race cards with trainer notes",
      "Private leagues",
      "Export betting history",
      "Priority customer support",
    ],
    popular: true,
    cta: "Upgrade to Pro",
    icon: Crown,
    priceId: "price_pro_monthly", // Replace with your actual Stripe price ID
  },
  {
    name: "Elite",
    price: "£19.99",
    period: "month",
    description: "Professional-grade racing tools",
    features: [
      "Everything in Pro",
      "AI-powered betting insights",
      "Custom alert notifications",
      "Professional analytics dashboard",
      "API access for data export",
      "1-on-1 strategy consultations",
      "Early access to new features",
    ],
    cta: "Go Elite",
    icon: Zap,
    priceId: "price_elite_monthly", // Replace with your actual Stripe price ID
  },
];

export default function Subscriptions() {
  const { user } = useAuth();
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleUpgrade = async (planName: string, priceId: string | null) => {
    if (!priceId) return; // Free plan or no price ID

    setSelectedPlan(planName);
    setLoading(true);

    try {
      // Call your API to create Stripe checkout session
      const response = await fetch('/api/create-checkout-session', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}` // Your auth token
        },
        body: JSON.stringify({ 
          priceId,
          planName,
          userId: user?.id 
        })
      });

      if (!response.ok) {
        throw new Error('Failed to create checkout session');
      }

      const { sessionId } = await response.json();

      // Redirect to Stripe Checkout
      // Note: In a real implementation, you'd import Stripe here
      // const stripe = await loadStripe(process.env.REACT_APP_STRIPE_PUBLIC_KEY);
      // const { error } = await stripe.redirectToCheckout({ sessionId });

      // For now, we'll just redirect to a payment URL
      window.location.href = `/payment?session=${sessionId}&plan=${planName}`;

    } catch (error) {
      console.error('Error creating checkout session:', error);
      alert('Sorry, there was an error processing your request. Please try again.');
    } finally {
      setLoading(false);
      setSelectedPlan(null);
    }
  };

  const handleManageBilling = () => {
    // Redirect to Stripe customer portal
    window.open('/api/customer-portal', '_blank');
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 pb-20">
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 dark:text-gray-100 mb-4">
            Upgrade Your Racing Game
          </h1>
          <p className="text-xl text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">
            Unlock advanced analytics, unlimited tracking, and professional insights to maximize your betting success
          </p>

          {/* Current subscription status */}
          {user?.isPremium && (
            <div className="mt-6 p-4 bg-green-50 dark:bg-green-900/20 rounded-lg inline-block">
              <p className="text-green-700 dark:text-green-300 font-medium">
                ✅ You have an active premium subscription
              </p>
              <Button 
                onClick={handleManageBilling}
                variant="outline" 
                size="sm" 
                className="mt-2"
              >
                Manage Billing
              </Button>
            </div>
          )}
        </div>

        {/* Pricing Cards */}
        <div className="grid md:grid-cols-3 gap-8 mb-12">
          {plans.map((plan) => {
            const Icon = plan.icon;
            const isCurrentUserPlan = plan.current || (user?.subscriptionType === plan.name.toLowerCase());
            const isUpgrading = selectedPlan === plan.name && loading;

            return (
              <Card
                key={plan.name}
                className={`relative ${
                  plan.popular
                    ? "border-2 border-racing-blue shadow-xl scale-105"
                    : "border border-gray-200 dark:border-gray-700"
                } ${isCurrentUserPlan ? "bg-gray-50 dark:bg-gray-800" : "bg-white dark:bg-gray-800"}`}
              >
                {plan.popular && (
                  <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                    <Badge className="bg-racing-blue text-white px-4 py-1">
                      Most Popular
                    </Badge>
                  </div>
                )}

                <CardHeader className="text-center pb-4">
                  <div className="mx-auto w-12 h-12 bg-racing-blue/10 rounded-full flex items-center justify-center mb-4">
                    <Icon className="h-6 w-6 text-racing-blue" />
                  </div>

                  <CardTitle className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                    {plan.name}
                  </CardTitle>

                  <div className="flex items-baseline justify-center gap-1">
                    <span className="text-4xl font-bold text-gray-900 dark:text-gray-100">
                      {plan.price}
                    </span>
                    {plan.period !== "forever" && (
                      <span className="text-gray-500 dark:text-gray-400">
                        /{plan.period}
                      </span>
                    )}
                  </div>

                  <CardDescription className="text-gray-600 dark:text-gray-400">
                    {plan.description}
                  </CardDescription>
                </CardHeader>

                <CardContent className="space-y-4">
                  <ul className="space-y-3">
                    {plan.features.map((feature, index) => (
                      <li key={index} className="flex items-start gap-3">
                        <Check className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                        <span className="text-gray-700 dark:text-gray-300 text-sm">
                          {feature}
                        </span>
                      </li>
                    ))}
                  </ul>

                  {plan.limitations && (
                    <div className="pt-4 border-t border-gray-200 dark:border-gray-600">
                      <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">
                        Limitations:
                      </p>
                      <ul className="space-y-1">
                        {plan.limitations.map((limitation, index) => (
                          <li key={index} className="text-xs text-gray-500 dark:text-gray-400">
                            • {limitation}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <Button
                    onClick={() => handleUpgrade(plan.name, plan.priceId)}
                    disabled={isCurrentUserPlan || loading}
                    className={`w-full mt-6 ${
                      plan.popular
                        ? "bg-racing-blue hover:bg-racing-blue/90"
                        : isCurrentUserPlan
                        ? "bg-gray-300 text-gray-500 cursor-not-allowed"
                        : "bg-gray-800 hover:bg-gray-700 text-white"
                    }`}
                  >
                    {isUpgrading ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Processing...
                      </>
                    ) : isCurrentUserPlan ? (
                      "Current Plan"
                    ) : (
                      plan.cta
                    )}
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Features Comparison */}
        <Card className="bg-white dark:bg-gray-800">
          <CardHeader>
            <CardTitle className="text-center text-2xl font-bold text-gray-900 dark:text-gray-100">
              Why Upgrade?
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-3 gap-8 text-center">
              <div>
                <div className="w-16 h-16 bg-blue-100 dark:bg-blue-900/20 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Star className="h-8 w-8 text-blue-600" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">
                  Advanced Analytics
                </h3>
                <p className="text-gray-600 dark:text-gray-400">
                  Get detailed insights into your betting patterns, success rates, and profitability trends
                </p>
              </div>

              <div>
                <div className="w-16 h-16 bg-green-100 dark:bg-green-900/20 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Crown className="h-8 w-8 text-green-600" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">
                  Unlimited Tracking
                </h3>
                <p className="text-gray-600 dark:text-gray-400">
                  Track as many horses as you want with detailed notes and performance history
                </p>
              </div>

              <div>
                <div className="w-16 h-16 bg-purple-100 dark:bg-purple-900/20 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Zap className="h-8 w-8 text-purple-600" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">
                  Professional Tools
                </h3>
                <p className="text-gray-600 dark:text-gray-400">
                  Access professional-grade tools used by serious punters and racing professionals
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Security Notice */}
        <div className="mt-8 text-center">
          <p className="text-sm text-gray-500 dark:text-gray-400">
            🔒 Payments are securely processed by Stripe. Your payment information is never stored on our servers.
          </p>
        </div>
      </div>
    </div>
  );
}
