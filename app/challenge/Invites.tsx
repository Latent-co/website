"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { supabase } from "@/lib/supabase";
import { track } from "@/lib/analytics";
import "./invites.css";

// Each number is 0 to 100: the database stops counting at 100, which means "100 or more".
type Reach = { ok: true; username: string; total: number; direct: number; below: number };
type Miss = { ok: false; reason: "not_found" | "rate_limited" | "busy" };

const CAP = 100;
const count = (n: number) => (n >= CAP ? `${CAP}+` : String(n));

const MESSAGES: Record<Miss["reason"] | "error", string> = {
  not_found: "No Latent account has that username.",
  rate_limited: "Too many lookups from this network. Try again in a little while.",
  busy: "Lots of people are checking right now. Try again in a moment.",
  error: "Couldn’t reach Latent. Check your connection and try again.",
};

// The username last shown, so coming back does not mean typing it again. The key is from when
// this page was the challenge's leaderboard, so its visitors are remembered too.
const SAVED = "latent.leaderboard.username";

// Browsers that block site data throw on any localStorage call; the page must still work.
const store = {
  get: () => { try { return localStorage.getItem(SAVED); } catch { return null; } },
  set: (v: string) => { try { localStorage.setItem(SAVED, v); } catch {} },
  clear: () => { try { localStorage.removeItem(SAVED); } catch {} },
};

// How the database reads a typed name: "@Maya_K." is "maya_k".
const handle = (typed: string) => typed.trim().toLowerCase().replace(/^@+/, "").replace(/\.+$/, "");

async function lookUp(username: string): Promise<Reach | Miss> {
  if (!supabase) throw new Error("not configured");
  const { data, error } = await supabase.rpc("invite_reach_view", { p_username: username });
  if (error || !data) throw error ?? new Error("empty");
  return data as Reach | Miss;
}

export default function Invites() {
  const [input, setInput] = useState("");
  const [reach, setReach] = useState<Reach | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // The lookup whose answer still matters. Moving it on makes any answer in flight a no-op.
  const current = useRef(0);

  const open = useCallback(async (name: string, source: "form" | "saved") => {
    const id = ++current.current;
    setBusy(true);
    setMessage(null);
    const got = await lookUp(name).catch(() => null);
    if (id !== current.current) return;
    setBusy(false);
    const reason = got === null ? "error" : got.ok ? null : got.reason;
    track("invites_lookup", { found: got?.ok ?? false, reason, source });
    if (got?.ok) {
      store.set(got.username);
      setReach(got);
      return;
    }
    // Forget the saved name only when it is the one nobody has, never because of a typo.
    if (reason === "not_found" && handle(name) === store.get()) store.clear();
    setMessage(MESSAGES[reason ?? "error"]);
  }, []);

  // A returning visitor opens straight onto their numbers.
  useEffect(() => {
    const saved = store.get();
    if (saved) {
      setInput(saved);
      open(saved, "saved");
    }
    return () => {
      current.current++;
    };
  }, [open]);

  function edit(value: string) {
    setInput(value);
    if (busy) {
      current.current++;
      setBusy(false);
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    const name = input.trim();
    if (name && !busy) open(name, "form");
  }

  if (!reach) {
    return (
      <section className="lb-gate">
        <p className="lb-label">Latent</p>
        <h1 className="lb-title">Your invites</h1>
        <p className="lb-lede">
          Enter your Latent username to see how many people are on Latent because of you.
        </p>
        <form onSubmit={submit} className="lb-form">
          <label htmlFor="username" className="lb-label">
            Latent username
          </label>
          <input
            id="username"
            className="lb-input"
            value={input}
            onChange={(e) => edit(e.target.value)}
            // Not "username": a password manager could fill in an email.
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            placeholder="yourname"
          />
          <button type="submit" className="lb-btn" disabled={busy || !input.trim()}>
            {busy ? "Looking…" : "See my invites"}
          </button>
          {message && (
            <p role="alert" className="lb-note">
              {message}
            </p>
          )}
        </form>
      </section>
    );
  }

  const { username, total, direct, below } = reach;

  return (
    <section className="lb-board">
      <div className="inv-card">
        <p className="lb-label">@{username}</p>
        <p className="inv-big">{count(total)}</p>
        <p className="inv-big-label">
          {total === 0
            ? "people on Latent because of you, so far"
            : total === 1
              ? "person is on Latent because of you"
              : "people are on Latent because of you"}
        </p>
        {total === 0 ? (
          <p className="inv-empty">
            Nobody yet. Share your invite link from the Latent app. Everyone who joins with it, and
            everyone they bring, shows up here.
          </p>
        ) : (
          <ol className="chain">
            <li className="you">
              <span className="dot" />
              <p className="l">You</p>
            </li>
            <li>
              <span className="dot" />
              <div>
                <p className="n">{count(direct)}</p>
                <p className="l">joined with your invite</p>
              </div>
            </li>
            <li>
              <span className="dot" />
              <div>
                <p className="n">{count(below)}</p>
                <p className="l">joined through their invites, and on down the line</p>
              </div>
            </li>
          </ol>
        )}
      </div>

      <details className="lb-how">
        <summary>What counts</summary>
        <p>
          Someone counts once they join Latent with your invite link, any time since invites began.
          The second number is everyone who joined after them: the people they invited, the people
          those people invited, and so on.
        </p>
        <p>
          Some friends who opened your link but got in another way can&rsquo;t be counted. If
          someone deletes their account, they and everyone below them leave your total.
        </p>
      </details>

      <button
        className="lb-switch"
        onClick={() => {
          store.clear();
          setReach(null);
          setInput("");
        }}
      >
        Not you? Use a different username
      </button>
    </section>
  );
}
