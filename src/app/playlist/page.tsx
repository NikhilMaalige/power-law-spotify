'use client';

import React, { useEffect, useState } from 'react';
import { Loader2, Sparkles } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useUserDoc } from '@/components/UserDocProvider';
import { GenrePicker } from '@/components/GenrePicker';
import { MoodPicker } from '@/components/MoodPicker';
import { PlaylistResult } from '@/components/PlaylistResult';
import { generatePlaylist } from '@/lib/apiClient';
import { getInvestments } from '@/lib/investments';
import { savePlaylist } from '@/lib/savedPlaylists';
import { BuiltPlaylist } from '@/lib/types';

const LENGTHS = [8, 12, 16, 20];
const STEPS = ['Genres', 'Artists', 'Mood', 'Length'];

export default function PlaylistPage() {
  const { user } = useUserDoc();
  const [step, setStep] = useState(0);
  const [genres, setGenres] = useState<string[]>([]);
  const [favorites, setFavorites] = useState('');
  const [investedNames, setInvestedNames] = useState<string[]>([]);
  const [mood, setMood] = useState('chill');
  const [length, setLength] = useState(12);
  const [loading, setLoading] = useState(false);
  const [playlist, setPlaylist] = useState<BuiltPlaylist | null>(null);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadInvestments() {
      if (!user?.id) return;
      try {
        const inv = await getInvestments(user.id);
        const names = inv.map((i) => i.artistName).filter(Boolean);
        setInvestedNames(names);
        setFavorites((prev) => (prev.trim() ? prev : names.join(', ')));
      } catch {
        // ignore
      }
    }
    loadInvestments();
  }, [user?.id]);

  const reset = () => {
    setPlaylist(null);
    setSaved(false);
    setStep(0);
    setError('');
  };

  const handleGenerate = async () => {
    try {
      setLoading(true);
      setError('');
      setSaved(false);
      const manualFavorites = favorites
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const result = await generatePlaylist({
        genres,
        favoriteArtists: manualFavorites,
        investedArtists: investedNames,
        mood,
        length,
      });

      if (result.tracks.length === 0) {
        setError('No real songs found. Try again or pick different genres.');
        return;
      }

      setPlaylist(result);
      setStep(4);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to generate playlist');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!user?.id || !playlist) throw new Error('Sign in to save playlists');
    await savePlaylist(user.id, playlist);
    setSaved(true);
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-3xl">
        <div className="mb-6">
          <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#14B8A6]">
            <Sparkles className="h-3.5 w-3.5" />
            Powered by Groq AI + Spotify &amp; Last.fm
          </p>
          <h1 className="mt-1 text-3xl font-black text-[#1F2937]">
            AI Playlist Generator
          </h1>
          <p className="mt-1 text-sm text-[#6B7280]">
            {playlist
              ? 'Your curated hidden-gem playlist is ready.'
              : 'Build a personalized playlist featuring smaller artists and your holdings.'}
          </p>
        </div>

        {!playlist && (
          <div className="mb-6 flex items-center gap-2">
            {STEPS.map((label, i) => {
              const active = i === step;
              const done = i < step;
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => {
                    if (done) setStep(i);
                  }}
                  className={`flex flex-1 flex-col gap-1.5 text-left ${
                    done ? 'cursor-pointer' : 'cursor-default'
                  }`}
                >
                  <div
                    className={`h-1.5 w-full rounded-full transition ${
                      done
                        ? 'bg-[#14B8A6]'
                        : active
                        ? 'bg-[#FF6B6B]'
                        : 'bg-[#E5E7EB]'
                    }`}
                  />
                  <span
                    className={`text-xs font-bold ${
                      active
                        ? 'text-[#FF6B6B]'
                        : done
                        ? 'text-[#14B8A6]'
                        : 'text-[#9CA3AF]'
                    }`}
                  >
                    {i + 1}. {label}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {!playlist && investedNames.length > 0 && step === 0 && (
          <div className="mb-5 rounded-2xl border border-[#14B8A6]/40 bg-[#14B8A6]/10 p-4">
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#0F766E]">
              Using your invested artists
            </p>
            <p className="mt-1 text-sm font-medium text-[#1F2937]">
              {investedNames.join(' · ')}
            </p>
          </div>
        )}

        {!playlist && (
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-sm sm:p-8">
            {step === 0 && (
              <div>
                <h2 className="mb-1 text-xl font-extrabold text-[#1F2937]">
                  Choose genres
                </h2>
                <GenrePicker selected={genres} onChange={setGenres} />
                <div className="mt-8 flex justify-end">
                  <button
                    onClick={() => setStep(1)}
                    disabled={genres.length === 0}
                    className="rounded-xl bg-[#F59E0B] px-6 py-3 text-sm font-extrabold text-[#0F1119] transition hover:bg-[#D97706] hover:text-white disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    Continue →
                  </button>
                </div>
              </div>
            )}

            {step === 1 && (
              <div>
                <h2 className="text-xl font-extrabold text-[#1F2937]">
                  Artists to influence the mix
                </h2>
                <p className="mt-1 text-sm text-[#6B7280]">
                  Prefilled from your portfolio holdings. Add or edit artists
                  (comma-separated).
                </p>
                <input
                  type="text"
                  value={favorites}
                  onChange={(e) => setFavorites(e.target.value)}
                  placeholder="e.g. Men I Trust, Crumb, Khruangbin"
                  className="mt-4 h-12 w-full rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] px-4 text-sm text-[#1F2937] outline-none transition placeholder:text-[#9CA3AF] focus:border-[#FF6B6B] focus:bg-white focus:ring-2 focus:ring-[#FF6B6B]/15"
                />
                <div className="mt-8 flex items-center justify-between gap-3">
                  <button
                    onClick={() => setStep(0)}
                    className="rounded-xl border border-[#E5E7EB] bg-white px-5 py-3 text-sm font-bold text-[#6B7280] hover:bg-[#F3F5F9]"
                  >
                    ← Back
                  </button>
                  <button
                    onClick={() => setStep(2)}
                    className="rounded-xl bg-[#F59E0B] px-6 py-3 text-sm font-extrabold text-[#0F1119] transition hover:bg-[#D97706] hover:text-white"
                  >
                    Continue →
                  </button>
                </div>
              </div>
            )}

            {step === 2 && (
              <div>
                <h2 className="mb-4 text-xl font-extrabold text-[#1F2937]">
                  Pick a mood
                </h2>
                <MoodPicker selected={mood} onChange={setMood} />
                <div className="mt-8 flex items-center justify-between gap-3">
                  <button
                    onClick={() => setStep(1)}
                    className="rounded-xl border border-[#E5E7EB] bg-white px-5 py-3 text-sm font-bold text-[#6B7280] hover:bg-[#F3F5F9]"
                  >
                    ← Back
                  </button>
                  <button
                    onClick={() => setStep(3)}
                    className="rounded-xl bg-[#F59E0B] px-6 py-3 text-sm font-extrabold text-[#0F1119] transition hover:bg-[#D97706] hover:text-white"
                  >
                    Continue →
                  </button>
                </div>
              </div>
            )}

            {step === 3 && (
              <div>
                <h2 className="mb-4 text-xl font-extrabold text-[#1F2937]">
                  Playlist length
                </h2>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {LENGTHS.map((n) => {
                    const active = length === n;
                    return (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setLength(n)}
                        className={`rounded-xl border px-4 py-4 text-sm font-extrabold transition ${
                          active
                            ? 'border-[#14B8A6] bg-[#14B8A6]/10 text-[#0D9488]'
                            : 'border-[#E5E7EB] bg-white text-[#6B7280] hover:border-[#14B8A6]/50 hover:text-[#1F2937]'
                        }`}
                      >
                        {n} tracks
                      </button>
                    );
                  })}
                </div>

                {error && (
                  <p className="mt-4 rounded-xl bg-[#FF6B6B]/10 px-4 py-3 text-sm font-semibold text-[#C92A2A]">
                    {error}
                  </p>
                )}

                <div className="mt-8 flex items-center justify-between gap-3">
                  <button
                    onClick={() => setStep(2)}
                    className="rounded-xl border border-[#E5E7EB] bg-white px-5 py-3 text-sm font-bold text-[#6B7280] hover:bg-[#F3F5F9]"
                  >
                    ← Back
                  </button>
                  <button
                    onClick={handleGenerate}
                    disabled={loading}
                    className="inline-flex min-w-[160px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#F59E0B] to-[#FF6B6B] px-6 py-3 text-sm font-extrabold text-white shadow-sm transition hover:opacity-95 disabled:opacity-60"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Generating...
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-4 w-4" />
                        Generate Playlist
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {playlist && (
          <PlaylistResult
            playlist={playlist}
            onReset={reset}
            onSave={user?.id ? handleSave : undefined}
            saved={saved}
          />
        )}
      </div>
    </AppShell>
  );
}
