
import React, { useState } from 'react';
import { CreditCard, Users, CheckCircle2, ShieldCheck, Zap, ArrowRight, RefreshCw, Star, Trophy, Rocket } from 'lucide-react';
import { Staff, BillingConfig, SubscriptionTier } from '../types';
import { SpotlightCard, CountUp, BlurFade, ShinyButton } from './ReactBits';

interface SubscriptionManagerProps {
  staff: Staff[];
  billing?: BillingConfig;
  onUpdateBilling: (config: BillingConfig) => void;
}

const PRICING_PLANS = [
  {
    id: 'STARTER' as SubscriptionTier,
    name: 'Starter',
    icon: Rocket,
    pricePerSeat: 29,
    features: ['Up to 5 staff members', 'Basic clinical data', 'Standard billing', 'Email support'],
    color: 'bg-stone-50 text-stone-600',
    borderColor: 'border-stone-200'
  },
  {
    id: 'PROFESSIONAL' as SubscriptionTier,
    name: 'Professional',
    icon: Star,
    pricePerSeat: 49,
    features: ['Unlimited staff members', 'AI clinical narratives', 'Electronic Visit Verification', 'Priority support', 'Predictive denials'],
    color: 'bg-indigo-50 text-indigo-700',
    borderColor: 'border-indigo-200',
    recommended: true
  },
  {
    id: 'ENTERPRISE' as SubscriptionTier,
    name: 'Enterprise',
    icon: Trophy,
    pricePerSeat: 89,
    features: ['Advanced RCM automation', 'Custom clinical templates', 'API Access', 'Dedicated account manager', 'SLA guarantees'],
    color: 'bg-violet-50 text-violet-700',
    borderColor: 'border-violet-200'
  }
];

const SubscriptionManager: React.FC<SubscriptionManagerProps> = ({ staff, billing, onUpdateBilling }) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [selectedTier, setSelectedTier] = useState<SubscriptionTier>(billing?.tier || 'PROFESSIONAL');
  
  const currentSeats = staff.length;
  const currentPlan = PRICING_PLANS.find(p => p.id === selectedTier) || PRICING_PLANS[1];
  const monthlyTotal = currentSeats * currentPlan.pricePerSeat;

  const handleCheckout = () => {
    setIsProcessing(true);
    // Simulate payment gateway delay
    setTimeout(() => {
      const newConfig: BillingConfig = {
        tier: selectedTier,
        status: 'ACTIVE',
        seats: currentSeats,
        nextBillingDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        autoRenew: true
      };
      onUpdateBilling(newConfig);
      setIsProcessing(false);
      alert(`Success! Your ${selectedTier} plan for ${currentSeats} seats has been activated.`);
    }, 2000);
  };

  return (
    <div className="space-y-8 max-w-5xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
      <header className="text-center space-y-2">
        <h2 className="text-3xl font-bold text-stone-900">Subscription & Billing</h2>
        <p className="text-stone-500">Transparent seat-based pricing for ABA clinics of all sizes.</p>
      </header>

      {/* Current Usage Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <SpotlightCard className="bg-white p-6 rounded-2xl border border-stone-200 shadow-sm">
          <span className="text-xs font-bold text-stone-400 uppercase tracking-wider">Active Seats</span>
          <div className="flex items-end space-x-2 mt-1">
            <span className="text-3xl font-bold text-stone-800"><CountUp to={currentSeats} /></span>
            <span className="text-sm text-stone-500 mb-1">Staff Members</span>
          </div>
        </SpotlightCard>
        
        <SpotlightCard className="bg-white p-6 rounded-2xl border border-stone-200 shadow-sm">
          <span className="text-xs font-bold text-stone-400 uppercase tracking-wider">Current Tier</span>
          <div className="flex items-center space-x-2 mt-1">
            <span className={`px-2.5 py-1 rounded-lg text-xs font-bold uppercase ${currentPlan.color}`}>
              {currentPlan.name}
            </span>
          </div>
        </SpotlightCard>

        <SpotlightCard className="bg-indigo-600 p-6 rounded-2xl border border-indigo-700 shadow-lg text-white">
          <span className="text-xs font-bold text-indigo-200 uppercase tracking-wider">Monthly Total</span>
          <div className="flex items-end space-x-2 mt-1">
            <span className="text-3xl font-bold font-mono">$<CountUp to={monthlyTotal} /></span>
            <span className="text-sm text-indigo-200 mb-1">USD / Month</span>
          </div>
        </SpotlightCard>
      </div>

      {/* Plan Selection */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {PRICING_PLANS.map((plan) => (
          <div 
            key={plan.id}
            onClick={() => setSelectedTier(plan.id)}
            className={`relative flex flex-col p-6 rounded-3xl border-2 transition-all cursor-pointer hover:shadow-xl
              ${selectedTier === plan.id ? 'border-indigo-600 bg-white scale-[1.02] shadow-lg ring-4 ring-indigo-50' : 'border-stone-100 bg-stone-50/50 hover:border-stone-300'}
            `}
          >
            {plan.recommended && (
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-indigo-600 text-white text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-widest shadow-md">
                Recommended
              </div>
            )}

            <div className="mb-6 flex items-center justify-between">
              <div className={`p-2 rounded-xl border border-black/5 ${plan.color}`}>
                <plan.icon size={20} />
              </div>
              <div className="text-right">
                <span className="text-2xl font-black text-stone-900">${plan.pricePerSeat}</span>
                <span className="text-[10px] block text-stone-400 font-bold">/ SEAT / MO</span>
              </div>
            </div>

            <h4 className="text-lg font-bold text-stone-900 mb-2">{plan.name}</h4>
            
            <ul className="space-y-3 flex-1 mb-8">
              {plan.features.map((feature, i) => (
                <li key={i} className="flex items-start text-xs text-stone-600 leading-tight">
                  <CheckCircle2 size={14} className="mr-2 text-emerald-500 shrink-0 mt-0.5" />
                  {feature}
                </li>
              ))}
            </ul>

            <button 
              className={`w-full py-3 rounded-xl text-xs font-bold transition-all
                ${selectedTier === plan.id ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-100' : 'bg-white border-2 border-stone-200 text-stone-600 hover:border-stone-400'}
              `}
            >
              {selectedTier === plan.id ? 'Selected Plan' : 'Choose ' + plan.name}
            </button>
          </div>
        ))}
      </div>

      {/* Checkout Card */}
      <div className="bg-stone-900 rounded-3xl p-8 text-white flex flex-col md:flex-row items-center justify-between border border-stone-800 shadow-2xl relative overflow-hidden group">
        <div className="absolute inset-0 bg-gradient-to-r from-indigo-900/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-700"></div>
        
        <div className="relative z-10 mb-6 md:mb-0">
          <h3 className="text-2xl font-bold flex items-center">
            <ShieldCheck size={24} className="mr-3 text-indigo-400" />
            Complete Subscription
          </h3>
          <p className="text-stone-400 text-sm mt-1 max-w-sm">
            Unlock all clinical features for your team. You'll be billed for <strong>{currentSeats} active staff seats</strong> at the {currentPlan.name} rate.
          </p>
        </div>

        <div className="flex items-center space-x-6 relative z-10 w-full md:w-auto">
          <div className="text-right hidden sm:block">
            <span className="text-xs font-bold text-stone-500 uppercase block">Total Due</span>
            <span className="text-3xl font-black">${monthlyTotal}</span>
          </div>
          
          <button 
            onClick={handleCheckout}
            disabled={isProcessing}
            className="flex-1 md:flex-none bg-indigo-500 hover:bg-indigo-400 text-white px-10 py-4 rounded-2xl font-black transition-all active:scale-95 disabled:opacity-50 flex items-center justify-center min-w-[200px] shadow-lg shadow-indigo-500/20"
          >
            {isProcessing ? (
              <><RefreshCw size={20} className="animate-spin mr-3" /> Processing...</>
            ) : (
              <><CreditCard size={20} className="mr-3" /> Pay Now <ArrowRight size={18} className="ml-3 opacity-50" /></>
            )}
          </button>
        </div>
      </div>

      <div className="flex items-center justify-center space-x-8 text-stone-400 text-xs font-bold uppercase tracking-widest pb-10">
        <span className="flex items-center"><Zap size={14} className="mr-2" /> HIPAA Compliant</span>
        <span className="flex items-center"><Zap size={14} className="mr-2" /> Secure SSL</span>
        <span className="flex items-center"><Zap size={14} className="mr-2" /> PCI Protected</span>
      </div>
    </div>
  );
};

export default SubscriptionManager;
