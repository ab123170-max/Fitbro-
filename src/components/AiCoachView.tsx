import React, { useState } from 'react';
import { CalendarPlus, Send, ShieldCheck } from 'lucide-react';
import { CoachMessage } from '../types/fitness';

interface AiCoachViewProps {
  messages: CoachMessage[];
  busy: boolean;
  onlineCoachEnabled: boolean;
  onToggleOnlineCoach: (enabled: boolean) => void;
  onSendMessage: (prompt: string) => Promise<void>;
  onGenerateWeeklyPlan: () => Promise<{ ok: boolean; note: string }>;
}

const QUICK_PROMPTS = [
  'Analyze my workout history and consistency',
  'Recommend safe progressive overload for my level',
  'Should I add a recovery day this week?',
  'Suggest low-impact alternative exercises',
  'Explain proper chin-up and push-up form cues',
];

export const AiCoachView: React.FC<AiCoachViewProps> = ({
  messages,
  busy,
  onlineCoachEnabled,
  onToggleOnlineCoach,
  onSendMessage,
  onGenerateWeeklyPlan,
}) => {
  const [input, setInput] = useState('');
  const [planNotice, setPlanNotice] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || busy) return;
    const prompt = input;
    setInput('');
    await onSendMessage(prompt);
  };

  const handleGeneratePlan = async () => {
    const result = await onGenerateWeeklyPlan();
    setPlanNotice(result.note);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">AI Personal Fitness Coach</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Runs completely offline by default; optionally enable online Gemini coaching without uploading personal identifiers.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#141A22] inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={onlineCoachEnabled}
              onChange={(e) => onToggleOnlineCoach(e.target.checked)}
              className="accent-emerald-600 w-4 h-4"
            />
            Online AI ({onlineCoachEnabled ? 'On' : 'Offline Only'})
          </label>

          <button
            type="button"
            onClick={handleGeneratePlan}
            disabled={busy}
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 shrink-0 cursor-pointer"
          >
            <CalendarPlus className="w-4 h-4" />
            Generate Weekly Plan
          </button>
        </div>
      </div>

      {planNotice && (
        <div className="rounded-2xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-3 text-sm text-emerald-900 dark:text-emerald-200">
          {planNotice}
        </div>
      )}

      <div className="rounded-2xl bg-white dark:bg-[#141A22] border border-slate-200/80 dark:border-slate-800 p-4 flex items-start gap-3 text-xs text-slate-600 dark:text-slate-300">
        <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
        <span>
          <strong>Privacy &amp; Safety Guardrail:</strong> Personal identity, weight history, and photos stay strictly on-device. When Online AI is off, all coaching runs 100% locally offline. FitPlanner AI never invents measurements or diagnoses medical conditions.
        </span>
      </div>

      <div className="flex flex-wrap gap-2">
        {QUICK_PROMPTS.map((q) => (
          <button
            key={q}
            type="button"
            disabled={busy}
            onClick={() => onSendMessage(q)}
            className="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#141A22] text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-emerald-500 cursor-pointer transition-colors"
          >
            {q}
          </button>
        ))}
      </div>

      <div className="rounded-3xl bg-white dark:bg-[#141A22] border border-slate-200/80 dark:border-slate-800 flex flex-col h-[460px]">
        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] sm:max-w-[75%] rounded-2xl px-4 py-3 text-sm whitespace-pre-wrap leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-900 text-slate-800 dark:text-slate-100'
                }`}
              >
                {msg.text}
              </div>
            </div>
          ))}
          {busy && (
            <div className="text-xs text-slate-500 dark:text-slate-400">Analyzing your training context...</div>
          )}
        </div>

        <form
          onSubmit={handleSubmit}
          className="border-t border-slate-100 dark:border-slate-800 p-3 flex items-center gap-2"
        >
          <input
            type="text"
            placeholder="Ask about form, progressive overload, recovery, or workout alternatives..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            className="flex-1 min-h-[44px] rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-3.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
          />
          <button
            type="submit"
            disabled={!input.trim() || busy}
            className="min-h-[44px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Send className="w-4 h-4" />
            Send
          </button>
        </form>
      </div>
    </div>
  );
};
