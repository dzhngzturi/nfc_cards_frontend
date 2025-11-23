import React, { useEffect, useState } from "react";
import api from "../api/client";

type Profile = {
  id: number;
  full_name: string;
  job_title: string | null;
  company: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  bio: string | null;
  social_links: Record<string, string> | null;
  mode: "standard" | "direct" | "connect" | "jumplink";
};

const ProfilePage: React.FC = () => {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api
      .get<Profile>("/profile")
      .then((res) => setProfile(res.data))
      .finally(() => setLoading(false));
  }, []);

  const handleChange = (field: keyof Profile, value: any) => {
    if (!profile) return;
    setProfile({ ...profile, [field]: value });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;

    setSaving(true);
    try {
      const res = await api.put<Profile>("/profile", profile);
      setProfile(res.data);
    } finally {
      setSaving(false);
    }
  };

  if (loading || !profile) {
    return (
      <div className="text-sm text-slate-500">Loading profile...</div>
    );
  }

  const initials =
    profile.full_name && profile.full_name.trim().length > 0
      ? profile.full_name
          .split(" ")
          .map((n) => n.charAt(0).toUpperCase())
          .slice(0, 2)
          .join("")
      : "U";

  return (
    <div className="min-h-[calc(100vh-80px)] py-8">
      <div className="max-w-5xl mx-auto">
        {/* Page title */}
        <div className="mb-6">
          <h1 className="text-xl font-semibold text-slate-900">
            Account profile
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Обнови основната информация, която се показва в твоя публичен NFC / QR профил.
          </p>
        </div>

        <form
          onSubmit={handleSave}
          className="grid gap-6 lg:grid-cols-[260px,1fr]"
        >
          {/* LEFT COLUMN: avatar + meta */}
          <section className="bg-white rounded-2xl border border-slate-200 shadow-sm px-5 py-6 h-fit">
            <h2 className="text-sm font-medium text-slate-900 mb-4">
              Profile
            </h2>

            <div className="flex flex-col items-center text-center">
              <div className="h-20 w-20 rounded-full bg-slate-900 text-white flex items-center justify-center text-xl font-semibold mb-3">
                {initials}
              </div>
              <button
                type="button"
                className="text-xs font-medium text-sky-600 hover:text-sky-700"
              >
                Upload photo
              </button>
              <p className="mt-3 text-[11px] text-slate-500">
                Поддържаме квадратни изображения до 2MB.
              </p>
            </div>

            <hr className="my-5 border-slate-200" />

            <div className="space-y-3 text-sm">
              <div>
                <div className="text-xs font-medium text-slate-500">
                  Card mode
                </div>
                <select
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
                  value={profile.mode}
                  onChange={(e) =>
                    handleChange("mode", e.target.value as Profile["mode"])
                  }
                >
                  <option value="standard">Standard</option>
                  <option value="direct">Direct</option>
                  <option value="connect">Connect</option>
                  <option value="jumplink">Jumplink</option>
                </select>
                <p className="mt-1 text-[11px] text-slate-500">
                  Как да се държи картата при сканиране (линк, контакт, т.н.).
                </p>
              </div>
            </div>
          </section>

          {/* RIGHT COLUMN: form fields */}
          <section className="bg-white rounded-2xl border border-slate-200 shadow-sm px-6 py-6 space-y-6">
            {/* Basic information */}
            <div>
              <h2 className="text-sm font-medium text-slate-900">
                Basic information
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Името и позицията ти се използват на публичния профил и в картите.
              </p>

              <div className="mt-4 grid gap-4 md:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Full name
                  </label>
                  <input
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
                    value={profile.full_name || ""}
                    onChange={(e) =>
                      handleChange("full_name", e.target.value)
                    }
                    placeholder="Ivan Petrov"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Job title
                  </label>
                  <input
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
                    value={profile.job_title || ""}
                    onChange={(e) =>
                      handleChange("job_title", e.target.value)
                    }
                    placeholder="Software Developer"
                  />
                </div>
              </div>

              <div className="mt-4 grid gap-4 md:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Company
                  </label>
                  <input
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
                    value={profile.company || ""}
                    onChange={(e) =>
                      handleChange("company", e.target.value)
                    }
                    placeholder="NFC Cards Ltd"
                  />
                </div>
              </div>
            </div>

            {/* Contact details */}
            <div>
              <h2 className="text-sm font-medium text-slate-900">
                Contact details
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Тези данни се използват на публичния профил и в контакт бутони.
              </p>

              <div className="mt-4 grid gap-4 md:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Phone
                  </label>
                  <input
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
                    value={profile.phone || ""}
                    onChange={(e) =>
                      handleChange("phone", e.target.value)
                    }
                    placeholder="+359 888 000 000"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Public email
                  </label>
                  <input
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
                    value={profile.email || ""}
                    onChange={(e) =>
                      handleChange("email", e.target.value)
                    }
                    placeholder="contact@example.com"
                  />
                </div>
              </div>

              <div className="mt-4">
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Website
                </label>
                <input
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
                  value={profile.website || ""}
                  onChange={(e) =>
                    handleChange("website", e.target.value)
                  }
                  placeholder="https://example.com"
                />
              </div>
            </div>

            {/* Bio */}
            <div>
              <h2 className="text-sm font-medium text-slate-900">
                Short bio
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Няколко изречения за теб, които ще се показват на визитката при сканиране.
              </p>
              <textarea
                className="mt-3 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 min-h-[90px]"
                value={profile.bio || ""}
                onChange={(e) => handleChange("bio", e.target.value)}
                placeholder="Обичам Laravel и React..."
              />
            </div>

            {/* Actions */}
            <div className="pt-2 flex justify-end gap-3">
              <button
                type="button"
                className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-sm text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-lg bg-sky-600 text-white text-sm font-medium hover:bg-sky-500 disabled:opacity-60"
              >
                {saving ? "Saving..." : "Save changes"}
              </button>
            </div>
          </section>
        </form>
      </div>
    </div>
  );
};

export default ProfilePage;
