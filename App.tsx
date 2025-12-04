import React, { useState, useEffect } from 'react';
import { generateWorldContent, generateCreativePrompt } from './services/geminiService';
import ThreeWorld from './components/ThreeWorld';
import { AppState, GeneratedContent, MediaType, User, SubscriptionTier } from './types';
import { supabase, posthog, getCurrentUser, deductCredits, hasUnlimitedAccess } from './lib/backend';
import PricingModal from './components/PricingModal';
import {
  Button,
  Input,
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
  Dialog,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  Badge
} from './components/UIComponents';
import {
  Zap,
  ArrowRight,
  Box,
  Film,
  AlertCircle,
  Image as ImageIcon,
  Wand2,
  Sparkles,
  LogOut,
  CreditCard,
  Lock,
  Loader2,
  Menu
} from 'lucide-react';

export default function Page() {
  // --- STATE ---
  const [user, setUser] = useState<User | null>(null);
  const [appState, setAppState] = useState<AppState>(AppState.IDLE);
  const [content, setContent] = useState<GeneratedContent | null>(null);
  const [prompt, setPrompt] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [showPayment, setShowPayment] = useState(false);
  const [loadingStage, setLoadingStage] = useState('');

  // --- EFFECTS ---

  // 1. Auth Check (Supabase)
  useEffect(() => {
    checkSession();
  }, []);

  const checkSession = async () => {
    const user = await getCurrentUser();
    if (user) {
      setUser(user);
      posthog.capture('session_start', { userId: user.id });
    }
    setIsAuthLoading(false);
  };

  // --- HANDLERS ---

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsAuthLoading(true);
    const email = (e.target as any).email.value;

    const { error } = await supabase.auth.signInWithOtp({ email });

    if (!error) {
      alert('Check your email for the login link!');
      posthog.capture('login_attempt', { email });
    } else {
      alert('Error: ' + error.message);
    }
    setIsAuthLoading(false);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setAppState(AppState.IDLE);
    posthog.capture('logout');
  };

  // Payment is now handled by PricingModal component
  // This function is no longer needed but kept for reference

  const handleGenerate = async () => {
    if (!prompt.trim() || !user) return;

    // Check if user has unlimited access or credits
    const unlimited = hasUnlimitedAccess(user);

    if (!unlimited && user.credits <= 0) {
      setShowPayment(true);
      posthog.capture('paywall_hit');
      return;
    }

    setAppState(AppState.GENERATING);
    setLoadingStage('Initializing Generative Engine...');
    posthog.capture('generate_attempt', { prompt });

    try {
      // 1. Deduct Credit (only if not unlimited)
      if (!unlimited) {
        const success = await deductCredits(user.id, 1);
        if (success) {
          setUser({ ...user, credits: user.credits - 1 });
        } else {
          throw new Error('Failed to deduct credits');
        }
      }

      setLoadingStage('Enhancing Prompt & Context...');
      const generatedData = await generateWorldContent(prompt);

      setContent(generatedData);
      setAppState(AppState.READY_TO_ENTER);
      posthog.capture('generate_success', { type: generatedData.type });
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || "Failed to generate world");
      setAppState(AppState.ERROR);
      posthog.capture('generate_fail', { error: err.message });
    }
  };

  const handleSurpriseMe = async () => {
    const p = await generateCreativePrompt();
    setPrompt(p);
  };

  // --- RENDER VIEWS ---

  if (isAuthLoading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-black text-white">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-500" />
      </div>
    );
  }

  // 1. AUTH VIEW
  if (!user) {
    return (
      <div className="flex min-h-screen w-full flex-col items-center justify-center bg-black p-4 relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-900/40 via-black to-black -z-10" />

        <div className="mb-8 text-center space-y-2">
          <div className="inline-flex items-center justify-center rounded-xl bg-white/5 p-3 ring-1 ring-white/10">
            <Box className="h-6 w-6 text-indigo-400" />
          </div>
          <h1 className="text-3xl font-bold tracking-tighter text-white">WorldCraft AI</h1>
          <p className="text-gray-400">Enter the metaverse.</p>
        </div>

        <Card className="w-full max-w-md border-white/10 bg-black/50 backdrop-blur-xl">
          <CardHeader>
            <CardTitle>Welcome Back</CardTitle>
            <CardDescription>Enter your email to receive a magic login link.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-medium uppercase text-gray-400">Email</label>
                <Input name="email" type="email" placeholder="neo@matrix.com" required autoFocus />
              </div>
              <Button type="submit" className="w-full" size="lg" variant="secondary">
                Continue with Email
              </Button>
            </form>
          </CardContent>
          <CardFooter className="justify-center border-t border-white/5 pt-6">
            <p className="text-xs text-gray-500">Secured by Supabase Auth</p>
          </CardFooter>
        </Card>
      </div>
    );
  }

  // 2. 3D WORLD VIEW
  if (appState === AppState.IN_WORLD && content) {
    return <ThreeWorld content={content} onExit={() => setAppState(AppState.READY_TO_ENTER)} />;
  }

  // 3. DASHBOARD VIEW (Main)
  return (
    <div className="min-h-screen bg-black text-white selection:bg-indigo-500/30">

      {/* Pricing Modal */}
      {user && (
        <PricingModal
          open={showPayment}
          onOpenChange={setShowPayment}
          user={user}
        />
      )}

      {/* Navigation */}
      <header className="sticky top-0 z-50 w-full border-b border-white/5 bg-black/50 backdrop-blur-xl">
        <div className="container mx-auto flex h-16 items-center justify-between px-6">
          <div className="flex items-center gap-2 font-bold text-lg tracking-tight">
            <Box className="h-6 w-6 text-indigo-500" />
            WorldCraft
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden md:flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1">
              {user.subscription_tier === SubscriptionTier.UNLIMITED ? (
                <>
                  <Zap className="h-4 w-4 text-yellow-400 animate-pulse" />
                  <span className="text-sm font-medium text-yellow-400">Unlimited</span>
                </>
              ) : (
                <>
                  <Zap className={`h-4 w-4 ${user.credits > 0 ? 'text-yellow-400' : 'text-red-500'}`} />
                  <span className="text-sm font-medium">{user.credits}</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-auto px-2 py-0.5 text-[10px] text-indigo-400 hover:text-indigo-300 hover:bg-transparent"
                    onClick={() => setShowPayment(true)}
                  >
                    TOP UP
                  </Button>
                </>
              )}
            </div>
            <Button variant="ghost" size="icon" onClick={handleLogout}>
              <LogOut className="h-5 w-5 text-gray-400" />
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-6 py-12 flex flex-col items-center">

        {/* Hero Section */}
        <div className="mb-12 text-center max-w-2xl">
          <h2 className="mb-4 text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl bg-clip-text text-transparent bg-gradient-to-b from-white to-gray-500">
            Dream. Generate. Explore.
          </h2>
          <p className="text-lg text-gray-400">
            Transform text into immersive 4K 3D experiences powered by Gemini Veo.
          </p>
        </div>

        {/* Generator Interface */}
        {appState === AppState.IDLE && (
          <div className="w-full max-w-3xl space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <div className="relative group rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 p-[1px]">
              <div className="relative rounded-xl bg-black p-2">
                <textarea
                  className="w-full resize-none bg-transparent p-4 text-lg text-white placeholder:text-gray-600 outline-none"
                  rows={3}
                  placeholder="Describe your world (e.g. A cyberpunk city in the rain...)"
                  value={prompt}
                  onChange={e => setPrompt(e.target.value)}
                />
                <div className="flex items-center justify-between border-t border-white/10 px-4 py-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-indigo-400 hover:text-indigo-300 gap-2"
                    onClick={handleSurpriseMe}
                  >
                    <Wand2 className="h-4 w-4" /> Surprise Me
                  </Button>
                  <Button
                    onClick={handleGenerate}
                    disabled={!prompt.trim()}
                    className="gap-2 bg-white text-black hover:bg-gray-200"
                  >
                    Generate <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Loading State */}
        {appState === AppState.GENERATING && (
          <div className="flex flex-col items-center justify-center py-12 space-y-6">
            <div className="relative h-24 w-24">
              <div className="absolute inset-0 animate-ping rounded-full bg-indigo-500/20" />
              <div className="absolute inset-0 animate-spin rounded-full border-b-2 border-indigo-500" />
              <Box className="absolute inset-0 m-auto h-8 w-8 text-indigo-500" />
            </div>
            <div className="text-center">
              <h3 className="text-xl font-bold">Forging Reality</h3>
              <p className="text-indigo-400 animate-pulse">{loadingStage}</p>
            </div>
          </div>
        )}

        {/* Preview State */}
        {appState === AppState.READY_TO_ENTER && content && (
          <div className="w-full max-w-4xl animate-in fade-in zoom-in duration-500">
            <Card className="overflow-hidden border-white/20 bg-black/40">
              <div className="relative aspect-video w-full bg-black">
                {content.type === MediaType.VIDEO ? (
                  <video src={content.url} autoPlay loop muted className="h-full w-full object-cover opacity-80" />
                ) : (
                  <img src={content.url} alt="Preview" className="h-full w-full object-cover opacity-80" />
                )}

                <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-t from-black/80 via-transparent to-transparent">
                  <div className="text-center">
                    <Badge variant="outline" className="mb-4 backdrop-blur-md">
                      {content.analysis.theme} BIOME
                    </Badge>
                    <h3 className="text-2xl font-bold mb-6 px-4 drop-shadow-lg">
                      "{content.prompt}"
                    </h3>
                    <div className="flex justify-center gap-4">
                      <Button variant="outline" onClick={() => setAppState(AppState.IDLE)}>
                        Discard
                      </Button>
                      <Button size="lg" className="gap-2 bg-indigo-600 hover:bg-indigo-500 border-none text-white shadow-[0_0_30px_rgba(79,70,229,0.4)]" onClick={() => setAppState(AppState.IN_WORLD)}>
                        Enter World <Box className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </Card>
          </div>
        )}

        {/* Error State */}
        {appState === AppState.ERROR && (
          <Card className="border-red-500/50 bg-red-950/20 max-w-md text-center p-8">
            <AlertCircle className="mx-auto h-12 w-12 text-red-500 mb-4" />
            <h3 className="text-xl font-bold text-white">Generation Failed</h3>
            <p className="text-gray-400 my-4">{errorMsg}</p>
            <Button onClick={() => setAppState(AppState.IDLE)} variant="outline">Try Again</Button>
          </Card>
        )}

      </main>
    </div>
  );
}