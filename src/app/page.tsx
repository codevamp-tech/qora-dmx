'use client';

import { motion } from 'framer-motion';
import {
  Megaphone, Share2, FileText, Mail, Globe, RefreshCw,
  Calendar, ShieldCheck, MessageSquare, Image, TrendingUp,
  Zap, FileStack, Target,
} from 'lucide-react';
import { ModuleCard } from '@/components/ui/ModuleCard';
import { useWorkspaceStore } from '@/lib/store/workspace-store';

const contentModules = [
  { title: 'Ad Creator', description: 'Generate Meta, Google, LinkedIn & YouTube ad creatives with AI', icon: Megaphone, href: '/content/ads', gradient: 'from-orange-500/20 to-red-500/20' },
  { title: 'Social Media', description: 'Create posts for Facebook, Instagram, LinkedIn, Twitter & Reels', icon: Share2, href: '/content/social', gradient: 'from-pink-500/20 to-purple-500/20' },
  { title: 'Blog & SEO', description: 'Generate SEO-optimized blogs, FAQs, comparison articles & pillar pages', icon: FileText, href: '/content/blog', gradient: 'from-blue-500/20 to-cyan-500/20' },
  { title: 'Email Campaigns', description: 'Create drip campaigns, offers, nurture sequences & re-engagement emails', icon: Mail, href: '/content/email', gradient: 'from-green-500/20 to-emerald-500/20' },
  { title: 'Website Landing Pages', description: 'Build lead gen, offer, webinar & product landing pages', icon: Globe, href: '/content/website-landing', gradient: 'from-violet-500/20 to-purple-500/20' },
  { title: 'Content Rewriter', description: 'Adjust tone, shorten, expand, simplify or make content persuasive', icon: RefreshCw, href: '/content/rewriter', gradient: 'from-amber-500/20 to-yellow-500/20' },
  { title: 'Content Calendar', description: 'Plan and schedule content across channels with AI suggestions', icon: Calendar, href: '/content/calendar', gradient: 'from-teal-500/20 to-green-500/20' },
  { title: 'Compliance Check', description: 'Scan content for medical, legal, and policy violations', icon: ShieldCheck, href: '/content/compliance', gradient: 'from-red-500/20 to-rose-500/20' },
];

const aiTools = [
  { title: 'AI Chat', description: 'Workspace-aware chat with RAG context and streaming', icon: MessageSquare, href: '/chat', gradient: 'from-purple-500/20 to-blue-500/20' },
  { title: 'Image Generator', description: 'Generate marketing visuals with AI prompts', icon: Image, href: '/content/images', gradient: 'from-cyan-500/20 to-blue-500/20' },
];

const stats = [
  { label: 'Content Generated', value: '1,247', icon: FileStack, change: '+12%' },
  { label: 'Active Campaigns', value: '8', icon: Target, change: '+3' },
  { label: 'AI Generations', value: '3,891', icon: Zap, change: '+24%' },
  { label: 'Traffic Impact', value: '+67%', icon: TrendingUp, change: '↑' },
];

export default function DashboardPage() {
  const { activeWorkspace } = useWorkspaceStore();

  return (
    <div className="space-y-8 max-w-7xl">
      {/* Welcome Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-2"
      >
        <h1 className="text-3xl font-bold text-white">
          Welcome back{activeWorkspace ? `, ${activeWorkspace.businessName}` : ''} 👋
        </h1>
        <p className="text-[var(--foreground-muted)]">
          Your AI Traffic Operating System is ready. What would you like to create today?
        </p>
      </motion.div>

      {/* Stats */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
      >
        {stats.map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 + i * 0.05 }}
            className="card-glass p-5"
          >
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500/20 to-blue-500/20 flex items-center justify-center">
                <stat.icon className="w-5 h-5 text-purple-400" />
              </div>
              <span className="text-xs font-medium text-green-400 bg-green-400/10 px-2 py-1 rounded-full">
                {stat.change}
              </span>
            </div>
            <p className="text-2xl font-bold text-white">{stat.value}</p>
            <p className="text-xs text-[var(--foreground-muted)] mt-1">{stat.label}</p>
          </motion.div>
        ))}
      </motion.div>

      {/* Quick Action */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="gradient-border p-6"
      >
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-600 to-blue-600 flex items-center justify-center flex-shrink-0">
            <Zap className="w-6 h-6 text-white" />
          </div>
          <div className="flex-1">
            <h2 className="text-lg font-semibold text-white mb-1">Quick Generate</h2>
            <p className="text-sm text-[var(--foreground-muted)]">
              Describe what you need and let the Central Brain route it to the right module
            </p>
          </div>
          <a
            href="/chat"
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 text-white text-sm font-semibold hover:from-purple-500 hover:to-blue-500 transition-all shadow-lg shadow-purple-500/20 flex-shrink-0"
          >
            Start Chat →
          </a>
        </div>
      </motion.div>

      {/* Content Suite */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
      >
        <h2 className="text-lg font-semibold text-white mb-4">Content Suite</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {contentModules.map((mod, i) => (
            <motion.div
              key={mod.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 + i * 0.04 }}
            >
              <ModuleCard {...mod} />
            </motion.div>
          ))}
        </div>
      </motion.div>

      {/* AI Tools */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
      >
        <h2 className="text-lg font-semibold text-white mb-4">AI Tools</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {aiTools.map((tool, i) => (
            <motion.div
              key={tool.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 + i * 0.05 }}
            >
              <ModuleCard {...tool} />
            </motion.div>
          ))}
        </div>
      </motion.div>
    </div>
  );
}
