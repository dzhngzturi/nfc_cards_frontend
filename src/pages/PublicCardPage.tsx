import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import api from "../api/client";

type PublicProfile = {
  full_name: string;
  job_title: string | null;
  company: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  bio: string | null;
  social_links: Record<string, string> | null;
};

type PublicCard = {
  uid: string;
  label?: string | null;
  status?: string | null; // може и да го няма, затова е optional
};

type PublicCardResponse = {
  card?: PublicCard;
  profile: PublicProfile;
};

const PublicCardPage: React.FC = () => {
  const { uid } = useParams<{ uid: string }>();
  const [data, setData] = useState<PublicCardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!uid) return;
    setLoading(true);
    setNotFound(false);

    api
      .get<PublicCardResponse>(`/public/cards/${uid}`)
      .then((res) => {
        console.log("Public card response:", res.data); // да видиш точния JSON в конзолата
        setData(res.data);
      })
      .catch((err) => {
        console.error("Public card error:", err);
        setNotFound(true);
      })
      .finally(() => setLoading(false));
  }, [uid]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-slate-200">
        Loading profile...
      </div>
    );
  }

  // ако няма данни или няма card – показваме "not available"
  if (notFound || !data || !data.card) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950">
        <div className="max-w-md w-full text-center px-6">
          <div className="text-2xl font-semibold text-slate-100 mb-3">
            Card not available
          </div>
          <p className="text-sm text-slate-400">
            Тази NFC/QR карта не е активна или не може да бъде намерена.
          </p>
        </div>
      </div>
    );
  }

  const { card, profile } = data;

  const initial =
    profile.full_name && profile.full_name.trim().length > 0
      ? profile.full_name.trim().charAt(0).toUpperCase()
      : "?";

  const socials = profile.social_links || {};

  const openLink = (url?: string) => {
    if (!url) return;
    const finalUrl =
      url.startsWith("http://") || url.startsWith("https://")
        ? url
        : `https://${url}`;
    window.open(finalUrl, "_blank");
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 px-4">
      <div className="relative max-w-md w-full">
        {/* сияние отзад */}
        <div className="absolute -inset-0.5 bg-gradient-to-br from-sky-500 via-cyan-400 to-emerald-400 blur-3xl opacity-30" />

        <div className="relative bg-slate-900/95 border border-slate-800 rounded-3xl px-7 py-7 shadow-2xl text-slate-50">
          {/* avatar + име */}
          <div className="flex flex-col items-center text-center mb-6">
            <div className="w-20 h-20 rounded-full bg-gradient-to-br from-sky-500 to-indigo-500 flex items-center justify-center text-3xl font-semibold shadow-lg mb-3">
              {initial}
            </div>
            <div className="text-xl font-semibold">{profile.full_name}</div>
            {(profile.job_title || profile.company) && (
              <div className="text-xs text-slate-300 mt-1">
                {profile.job_title}
                {profile.company ? ` · ${profile.company}` : ""}
              </div>
            )}
            {card.label && (
              <div className="mt-2 inline-flex items-center rounded-full border border-slate-700 bg-slate-800 px-3 py-1 text-[11px] text-slate-300">
                {card.label}
              </div>
            )}
          </div>

          {/* био */}
          {profile.bio && (
            <p className="text-sm text-slate-200/90 text-center mb-5">
              {profile.bio}
            </p>
          )}

          {/* контактни данни */}
          <div className="space-y-2 text-sm mb-5">
            {profile.phone && (
              <button
                onClick={() => (window.location.href = `tel:${profile.phone}`)}
                className="w-full flex items-center justify-between rounded-xl bg-slate-800/80 border border-slate-700 px-3 py-2 hover:bg-slate-700 transition"
              >
                <span className="text-slate-300 text-xs">Phone</span>
                <span className="font-medium text-slate-50">
                  {profile.phone}
                </span>
              </button>
            )}
            {profile.email && (
              <button
                onClick={() =>
                  (window.location.href = `mailto:${profile.email}`)
                }
                className="w-full flex items-center justify-between rounded-xl bg-slate-800/80 border border-slate-700 px-3 py-2 hover:bg-slate-700 transition"
              >
                <span className="text-slate-300 text-xs">Email</span>
                <span className="font-medium text-slate-50">
                  {profile.email}
                </span>
              </button>
            )}
            {profile.website && (
              <button
                onClick={() => openLink(profile.website || undefined)}
                className="w-full flex items-center justify-between rounded-xl bg-slate-800/80 border border-slate-700 px-3 py-2 hover:bg-slate-700 transition"
              >
                <span className="text-slate-300 text-xs">Website</span>
                <span className="font-medium text-sky-300 truncate max-w-[60%]">
                  {profile.website}
                </span>
              </button>
            )}
          </div>

          {/* социални линкове */}
          {(socials.linkedin ||
            socials.instagram ||
            socials.facebook ||
            socials.twitter) && (
            <div className="mt-3 flex flex-wrap gap-2 justify-center">
              {socials.linkedin && (
                <button
                  onClick={() => openLink(socials.linkedin)}
                  className="px-3 py-1.5 rounded-full text-[11px] bg-sky-600/90 hover:bg-sky-500 text-white"
                >
                  LinkedIn
                </button>
              )}
              {socials.instagram && (
                <button
                  onClick={() => openLink(socials.instagram)}
                  className="px-3 py-1.5 rounded-full text-[11px] bg-pink-500/90 hover:bg-pink-400 text-white"
                >
                  Instagram
                </button>
              )}
              {socials.facebook && (
                <button
                  onClick={() => openLink(socials.facebook)}
                  className="px-3 py-1.5 rounded-full text-[11px] bg-blue-600/90 hover:bg-blue-500 text-white"
                >
                  Facebook
                </button>
              )}
              {socials.twitter && (
                <button
                  onClick={() => openLink(socials.twitter)}
                  className="px-3 py-1.5 rounded-full text-[11px] bg-sky-400/80 hover:bg-sky-300 text-slate-950"
                >
                  X / Twitter
                </button>
              )}
            </div>
          )}

          {/* footer UID */}
          <div className="mt-6 text-center">
            <div className="text-[10px] uppercase tracking-[0.2em] text-slate-500">
              NFC card UID
            </div>
            <div className="font-mono text-xs text-slate-300 mt-1">
              {card.uid}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PublicCardPage;
