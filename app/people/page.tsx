"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { onValue, ref } from "firebase/database";
import { Search, Users } from "lucide-react";
import AuthPanel, { LumiViewer } from "@/components/AuthPanel";
import { useLumiMode } from "@/components/LumiModeContext";
import { auth, realtimeDb } from "@/lib/firebase";
import { FirebaseProfile, toggleFollowUser } from "@/lib/social-firebase";

export default function PeoplePage() {
  const { isFocusMode } = useLumiMode();
  const [viewer, setViewer] = useState<LumiViewer | null>(null);
  const [profiles, setProfiles] = useState<FirebaseProfile[]>([]);
  const [following, setFollowing] = useState<Record<string, true>>({});
  const [query, setQuery] = useState("");
  const [message, setMessage] = useState("");
  const [busyId, setBusyId] = useState("");
  const panel = isFocusMode ? "border-slate-200 bg-white" : "border-white/10 bg-[#0e1525]";
  const muted = isFocusMode ? "text-slate-500" : "text-slate-400";

  useEffect(() => {
    const stopProfiles = onValue(ref(realtimeDb, "publicProfiles"), (snapshot: { val: () => unknown }) => {
      const values = snapshot.val() as Record<string, Omit<FirebaseProfile, "id">> | null;
      setProfiles(Object.entries(values ?? {}).map(([id, profile]) => ({ id, ...profile })).sort((a, b) => a.name.localeCompare(b.name)));
    }, () => setMessage("Could not load Lumi profiles. Please try again."));
    return stopProfiles;
  }, []);

  useEffect(() => {
    if (!viewer) { setFollowing({}); return; }
    return onValue(ref(realtimeDb, `relationships/following/${viewer.id}`), (snapshot: { val: () => unknown }) => {
      const value = snapshot.val() as Record<string, unknown> | null;
      setFollowing(Object.fromEntries(Object.keys(value ?? {}).map((id) => [id, true])));
    });
  }, [viewer]);

  const visibleProfiles = useMemo(() => {
    const term = query.trim().toLowerCase();
    return profiles.filter((profile) => profile.id !== viewer?.id && (!term || `${profile.name} ${profile.username ?? ""} ${profile.bio ?? ""} ${(profile.skills ?? []).join(" ")}`.toLowerCase().includes(term)));
  }, [profiles, query, viewer?.id]);

  async function follow(profile: FirebaseProfile) {
    if (!viewer || auth.currentUser?.uid !== viewer.id || busyId) { setMessage("Sign in to follow Lumi members."); return; }
    setBusyId(profile.id); setMessage("");
    try {
      await toggleFollowUser({ currentUserId: viewer.id, currentUserName: viewer.name, targetUserId: profile.id, targetUserName: profile.name, isFollowing: Boolean(following[profile.id]), currentFollowingCount: Object.keys(following).length, targetFollowersCount: profile.followersCount ?? 0 });
    } catch { setMessage("Could not update your following list. Please try again."); }
    finally { setBusyId(""); }
  }

  return <main className="space-y-5 pb-10">
    <AuthPanel isFocusMode={isFocusMode} onViewerChange={setViewer} />
    <section className={`rounded-[26px] border p-5 sm:p-7 ${panel}`}>
      <div className="flex items-center gap-3"><span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sky-400/10 text-sky-400"><Users className="h-5 w-5" /></span><div><h1 className="text-2xl font-bold">People</h1><p className={`mt-1 text-sm ${muted}`}>Find Lumi members, see their profiles, and follow their work.</p></div></div>
      <label className={`mt-5 flex items-center gap-3 rounded-2xl border px-4 py-3 ${isFocusMode ? "border-slate-200 bg-slate-50" : "border-white/10 bg-black/15"}`}><Search className={`h-4 w-4 ${muted}`} /><input aria-label="Search people" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search names, usernames, or skills" className="w-full bg-transparent text-sm outline-none" /></label>
    </section>
    {message && <p role="status" className="rounded-xl border border-rose-400/30 bg-rose-500/10 p-3 text-sm text-rose-400">{message}</p>}
    {visibleProfiles.length ? <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{visibleProfiles.map((profile) => <article key={profile.id} className={`rounded-[22px] border p-4 ${panel}`}>
      <div className="flex items-center gap-3"><Link href={`/profile/${profile.id}`} className="relative h-14 w-14 shrink-0 overflow-hidden rounded-full bg-sky-400/10"><Image src={profile.avatar || `https://api.dicebear.com/9.x/notionists/svg?seed=${encodeURIComponent(profile.id)}`} alt={`${profile.name} profile`} fill unoptimized className="object-cover" /></Link><div className="min-w-0"><Link href={`/profile/${profile.id}`} className="block truncate font-bold hover:text-sky-400">{profile.name}</Link><p className={`truncate text-sm ${muted}`}>{profile.username || `@${profile.id.slice(0, 8)}`}</p></div></div>
      <p className={`mt-3 min-h-10 line-clamp-2 text-sm ${muted}`}>{profile.bio || "Lumi member · building and sharing projects."}</p>
      <div className={`mt-3 flex gap-4 text-xs ${muted}`}><span><strong className="text-current">{profile.followersCount ?? 0}</strong> followers</span><span><strong className="text-current">{profile.followingCount ?? 0}</strong> following</span>{profile.skills?.length ? <span className="truncate">{profile.skills.slice(0, 2).join(" · ")}</span> : null}</div>
      <div className="mt-4 flex gap-2"><Link href={`/profile/${profile.id}`} className={`flex-1 rounded-xl border px-3 py-2 text-center text-sm font-semibold ${isFocusMode ? "border-slate-200 hover:bg-slate-50" : "border-white/10 hover:bg-white/5"}`}>View profile</Link><button type="button" disabled={!viewer || busyId === profile.id} onClick={() => void follow(profile)} className={`min-w-24 rounded-xl px-3 py-2 text-sm font-bold disabled:opacity-50 ${following[profile.id] ? isFocusMode ? "bg-slate-100 text-slate-700" : "bg-white/10 text-white" : "bg-sky-400 text-slate-950"}`}>{busyId === profile.id ? "Saving…" : following[profile.id] ? "Following" : "Follow"}</button></div>
    </article>)}</section> : <section className={`rounded-[22px] border p-10 text-center ${panel}`}><Users className={`mx-auto h-8 w-8 ${muted}`} /><h2 className="mt-3 font-semibold">{profiles.length ? "No people match your search" : "No profiles found yet"}</h2><p className={`mt-1 text-sm ${muted}`}>{profiles.length ? "Try another name, username, or skill." : "Lumi members with profiles will appear here."}</p></section>}
  </main>;
}
