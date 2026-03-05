'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { UserPlus, Mail, Lock, Loader2, ArrowLeft, User } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/browser';
import { toast } from 'sonner';

export default function RegisterPage() {
    const router = useRouter();
    const supabase = createClient();

    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const handleRegister = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);

        try {
            // 1. Create the user in Supabase Auth
            const { data, error: signUpError } = await supabase.auth.signUp({
                email,
                password,
                options: {
                    data: {
                        full_name: name
                    }
                }
            });

            if (signUpError) throw signUpError;
            if (!data.user) throw new Error('Failed to create account');

            // 2. Add them to our custom public.users table as requested
            // We do this BEFORE the session check, because even if email confirmation 
            // is required, their auth.users record is still created.
            const { error: dbError } = await supabase
                .from('users')
                .upsert({
                    id: data.user.id,
                    email: data.user.email,
                    display_name: name,
                    workspaces: []
                }, { onConflict: 'id' });

            if (dbError) {
                console.error("Failed to map to public users table:", dbError);
                // We'll still continue as they are technically authenticated
            }

            // If session is null, it means Email Confirmation is enabled in Supabase
            if (!data.session) {
                toast.success('Registration successful! Please check your email to confirm your account.');
                router.push('/auth/login');
                return;
            }

            toast.success('Account created successfully');
            router.push('/onboarding');
            router.refresh();

        } catch (error: any) {
            toast.error(error.message || 'Failed to register');
            console.error(error);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="card-glass p-8 space-y-8">
            <div className="text-center space-y-2">
                <div className="w-12 h-12 bg-gradient-to-br from-purple-500/20 to-blue-500/20 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-white/[0.08]">
                    <UserPlus className="w-6 h-6 text-purple-400" />
                </div>
                <h1 className="text-2xl font-bold text-white tracking-tight">Create an account</h1>
                <p className="text-sm text-[var(--foreground-muted)]">Get started with your first workspace</p>
            </div>

            <form onSubmit={handleRegister} className="space-y-4">
                <div className="space-y-2">
                    <label className="text-sm font-medium text-white/80 ml-1">Full Name</label>
                    <div className="relative">
                        <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-white/40" />
                        <input
                            type="text"
                            required
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="John Doe"
                            className="w-full bg-white/[0.03] border border-white/[0.06] rounded-xl pl-12 pr-4 py-3 text-sm text-white focus:outline-none focus:border-purple-500/50 transition-colors placeholder:text-white/20"
                        />
                    </div>
                </div>

                <div className="space-y-2">
                    <label className="text-sm font-medium text-white/80 ml-1">Email</label>
                    <div className="relative">
                        <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-white/40" />
                        <input
                            type="email"
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="you@company.com"
                            className="w-full bg-white/[0.03] border border-white/[0.06] rounded-xl pl-12 pr-4 py-3 text-sm text-white focus:outline-none focus:border-purple-500/50 transition-colors placeholder:text-white/20"
                        />
                    </div>
                </div>

                <div className="space-y-2">
                    <label className="text-sm font-medium text-white/80 ml-1">Password</label>
                    <div className="relative">
                        <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-white/40" />
                        <input
                            type="password"
                            required
                            minLength={6}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="••••••••"
                            className="w-full bg-white/[0.03] border border-white/[0.06] rounded-xl pl-12 pr-4 py-3 text-sm text-white focus:outline-none focus:border-purple-500/50 transition-colors placeholder:text-white/20"
                        />
                    </div>
                </div>

                <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full flex items-center justify-center gap-2 px-6 py-3.5 mt-2 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 text-white font-semibold text-sm hover:from-purple-500 hover:to-blue-500 transition-all shadow-lg shadow-purple-500/25 disabled:opacity-50"
                >
                    {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <span>Create Account</span>}
                </button>
            </form>

            <div className="text-center">
                <p className="text-sm text-[var(--foreground-muted)]">
                    Already have an account?{' '}
                    <Link href="/auth/login" className="text-purple-400 hover:text-purple-300 font-medium transition-colors">
                        <ArrowLeft className="w-3 h-3 inline-block mr-1" /> Sign in
                    </Link>
                </p>
            </div>
        </motion.div>
    );
}
