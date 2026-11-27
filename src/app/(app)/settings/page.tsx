"use client";

import { effortScaleOf } from "@/lib/effort";
import type { User } from "firebase/auth";
import { Camera, ChevronLeft, KeyRound } from "lucide-react";
import Link from "next/link";
import { useReducer, useRef, useState } from "react";
import { useAuth, useProfile } from "@/components/AuthProvider";
import { NotificationSettings } from "@/components/NotificationSettings";
import { RpgScreen } from "@/components/rpg/RpgScreen";
import { TabHeader } from "@/components/rpg/TabHeader";
import { CHECK, FIELD, HINT, LINK, PRIMARY, ROW, ROWS, SECONDARY, SECTION, SECTION_HEAD, tab } from "@/components/settingsUi";
import { Avatar, GoogleMark } from "@/components/ui";
import { confirmDialog, errorDialog } from "@/lib/dialog";
import { AVATAR_SIZE, MAX_AVATAR_CHARS, photoToThumbnail } from "@/lib/image";
import { authErrorMessage, changePassword, googleEmailOf, linkGoogle, MIN_PASSWORD_LENGTH } from "@/lib/accounts";
import {
  changeUsername,
  loginEmailOf,
  MAX_BIO_LENGTH,
  nextUsernameChangeAt,
  updateProfile,
  USERNAME_PATTERN,
} from "@/lib/profile";
import { MODES, saveMode, storedMode } from "@/lib/themes";
import type { UserProfile } from "@/lib/types";

function UsernameSetting({ profile }: { profile: UserProfile }) {
  const { user } = useAuth();
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(profile.username);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const nextChange = nextUsernameChangeAt(profile);
  // Reading the clock here is fine: this only renders client-side, after auth loads.
  // eslint-disable-next-line react-hooks/purity
  const canChange = Date.now() >= nextChange;
  const valid = USERNAME_PATTERN.test(value) && value !== profile.username;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!valid) return;
    setSaving(true);
    setError(null);
    try {
      await changeUsername(profile, value, user ? loginEmailOf(user) : null);
      setEditing(false);
    } catch (err) {
      const code = (err as { code?: string }).code;
      setError(
        code === "permission-denied"
          ? "Couldn't change it. The name may have just been taken, or it's been under a week."
          : code === "unavailable"
            ? "You're offline. Changing your username needs a connection."
            : (err as Error).message,
      );
    } finally {
      setSaving(false);
    }
  }

  if (!editing) {
    return (
      <div className={ROW}>
        <span>
          Username
          <span className={HINT}>@{profile.username}</span>
          {!canChange && <span className={HINT}>You can change it again on {new Date(nextChange).toLocaleDateString()}</span>}
        </span>
        <button
          disabled={!canChange}
          onClick={() => {
            setValue(profile.username);
            setError(null);
            setEditing(true);
          }}
          className={`shrink-0 ${LINK}`}
        >
          Change
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-2 px-5 py-3 text-sm">
      <label className="block text-[11px] text-rpg-muted" htmlFor="username">
        New username
      </label>
      <div className="flex min-h-11 items-center border border-rpg-line-strong bg-rpg-bg focus-within:border-rpg-accent">
        <span className="pl-3 text-rpg-muted">@</span>
        <input
          id="username"
          autoFocus
          autoCapitalize="none"
          autoComplete="off"
          value={value}
          maxLength={20}
          onChange={(e) => setValue(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ""))}
          className="w-full bg-transparent px-1 py-2 text-rpg-text outline-none"
        />
      </div>
      <p className="text-[11px] leading-snug text-rpg-muted">
        3-20 letters, numbers or underscores. After changing, you&apos;ll have to wait 7 days to change it again.
      </p>
      {error && <p className="text-[13px] text-rpg-bad">{error}</p>}
      <div className="flex gap-2">
        <button type="button" onClick={() => setEditing(false)} className={`flex-1 ${SECONDARY}`}>
          Cancel
        </button>
        <button disabled={!valid || saving} className={`flex-1 ${PRIMARY}`}>
          {saving ? "Saving..." : "Save"}
        </button>
      </div>
    </form>
  );
}

/** Profile row with the picture: tap it (or "Change photo") to upload a new one, or remove it. */
function ProfilePhotoSetting({
  profile,
  save,
}: {
  profile: UserProfile;
  save: (patch: { photoURL: string | null }) => Promise<unknown>;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ""; // so picking the same file again still fires onChange
    if (!file) return;
    setBusy(true);
    try {
      const photoURL = await photoToThumbnail(file, { size: AVATAR_SIZE, maxChars: MAX_AVATAR_CHARS });
      // Not awaited, like the other settings: the profile listener shows it instantly, even offline.
      save({ photoURL });
    } catch (err) {
      await errorDialog("Couldn't use that photo", err);
    } finally {
      setBusy(false);
    }
  }

  async function onRemove() {
    const ok = await confirmDialog({
      title: "Remove profile photo?",
      message: "Your initial will show instead.",
      confirmLabel: "Remove",
      destructive: true,
    });
    if (ok) save({ photoURL: null });
  }

  return (
    <section className={`${SECTION} flex items-center gap-4 px-5 py-4`}>
      <button
        type="button"
        onClick={() => fileRef.current?.click()}
        disabled={busy}
        aria-label="Change profile photo"
        className="relative shrink-0 rounded-full"
      >
        <Avatar photoURL={profile.photoURL} name={profile.username} size={64} />
        <span className="absolute -bottom-0.5 -right-0.5 flex h-6 w-6 items-center justify-center rounded-full border-2 border-rpg-bg bg-rpg-surface-2">
          <Camera size={13} />
        </span>
      </button>
      <div className="min-w-0 flex-1">
        <div className="truncate font-rpg-head text-xl font-semibold uppercase leading-tight">{profile.displayName}</div>
        <div className="truncate text-xs text-rpg-muted">@{profile.username}</div>
        <div className="flex gap-5">
          <button type="button" onClick={() => fileRef.current?.click()} disabled={busy} className={LINK}>
            {busy ? "Uploading..." : "Change photo"}
          </button>
          {profile.photoURL && !busy && (
            <button type="button" onClick={onRemove} className="min-h-11 text-[13px] font-medium text-rpg-bad">
              Remove
            </button>
          )}
        </div>
      </div>
      <input ref={fileRef} type="file" accept="image/*" hidden onChange={onFile} />
    </section>
  );
}

/** The "About me" shown on your profile. Saved with a button, not per keystroke. */
function BioSetting({ profile, save }: { profile: UserProfile; save: (patch: { bio: string }) => Promise<unknown> }) {
  const [value, setValue] = useState(profile.bio ?? "");
  const changed = value.trim() !== (profile.bio ?? "");

  return (
    <section className={SECTION}>
      <h2 className={SECTION_HEAD}>About me</h2>
      <div className="px-5 pb-4 pt-2">
        <textarea
          id="bio"
          aria-label="About me"
          placeholder="Tell people about your training, goals, or anything else."
          value={value}
          maxLength={MAX_BIO_LENGTH}
          rows={4}
          onChange={(e) => setValue(e.target.value)}
          className={`${FIELD} resize-none py-2`}
        />
        <div className="mt-2 flex min-h-11 items-center justify-between gap-3">
          <span className="text-[11px] text-rpg-muted">
            {value.length}/{MAX_BIO_LENGTH}
          </span>
          {changed && (
            <div className="flex gap-2">
              <button onClick={() => setValue(profile.bio ?? "")} className={SECONDARY}>
                Cancel
              </button>
              {/* Not awaited, like the other settings: the profile listener shows it instantly. */}
              <button
                onClick={() => {
                  const bio = value.trim();
                  setValue(bio);
                  save({ bio });
                }}
                className={PRIMARY}
              >
                Save
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

/** Dark or light mode, saved on this device (GAME_DESIGN.md 13.35). */
function AppearanceSetting() {
  const [current, setCurrent] = useState(storedMode);

  return (
    <section className={SECTION}>
      <h2 className={SECTION_HEAD}>Appearance</h2>
      <div role="radiogroup" aria-label="Appearance" className={ROWS}>
        {MODES.map(({ id, name }) => (
          <button
            key={id}
            role="radio"
            aria-checked={current === id}
            onClick={() => {
              saveMode(id);
              setCurrent(id);
            }}
            className={ROW}
          >
            <span className="flex-1">{name}</span>
            <span
              aria-hidden
              className={`flex h-6 w-6 shrink-0 items-center justify-center border ${
                current === id ? "border-rpg-accent" : "border-rpg-line-strong"
              }`}
            >
              {current === id && <span className="h-3 w-3 bg-rpg-accent" />}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}

/**
 * How this account signs in: username + password and/or Google. A password account can link
 * Google later, which also becomes the way back in if the password is forgotten.
 */
function SignInMethods({ user, username }: { user: User; username: string }) {
  // Linking changes user.providerData in place, so re-render by hand afterwards.
  const [, rerender] = useReducer((n: number) => n + 1, 0);
  const [linking, setLinking] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const hasPassword = loginEmailOf(user) != null;
  const google = googleEmailOf(user);

  async function onLinkGoogle() {
    setLinking(true);
    try {
      await linkGoogle(user);
      rerender();
    } catch (err) {
      const message = authErrorMessage(err);
      if (message) await errorDialog("Couldn't link Google", new Error(message));
    } finally {
      setLinking(false);
    }
  }

  return (
    <section className={SECTION}>
      <h2 className={SECTION_HEAD}>Sign-in methods</h2>
      <div className={ROWS}>
        {hasPassword && (
          <div className="px-5 py-3 text-sm">
            <div className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-3">
                <KeyRound size={20} className="text-rpg-muted" />
                <span>
                  Username &amp; password
                  <span className={HINT}>Sign in as @{username}</span>
                </span>
              </span>
              {!changingPassword && (
                <button onClick={() => setChangingPassword(true)} className={`shrink-0 ${LINK}`}>
                  Change password
                </button>
              )}
            </div>
            {changingPassword && <PasswordForm user={user} onDone={() => setChangingPassword(false)} />}
          </div>
        )}

        <div className={ROW}>
          <span className="flex min-w-0 items-center gap-3">
            <GoogleMark />
            <span className="min-w-0">
              Google
              <span className={`${HINT} truncate`}>{google ?? "Not linked"}</span>
            </span>
          </span>
          {google ? (
            <span className="text-[13px] text-rpg-muted">Linked</span>
          ) : (
            <button onClick={onLinkGoogle} disabled={linking} className={`shrink-0 ${LINK}`}>
              {linking ? "Linking..." : "Link Google"}
            </button>
          )}
        </div>
      </div>
      {hasPassword && !google && (
        <p className="border-t border-rpg-line-soft px-5 py-3 text-[11px] leading-snug text-rpg-muted">
          There&apos;s no email on this account, so a forgotten password can&apos;t be reset. Link Google to always
          have a way back in.
        </p>
      )}
    </section>
  );
}

function PasswordForm({ user, onDone }: { user: User; onDone: () => void }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  // Set on a save with a short new password, so the hint shows even if it's empty.
  const [triedShort, setTriedShort] = useState(false);
  const tooShort = next.length < MIN_PASSWORD_LENGTH;
  const showHint = tooShort && (next.length > 0 || triedShort);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    // Say what's wrong instead of silently refusing.
    setError(current ? null : "Enter your current password.");
    setTriedShort(tooShort);
    if (!current || tooShort) return;
    setSaving(true);
    setError(null);
    try {
      await changePassword(user, current, next);
      onDone();
    } catch (err) {
      const code = (err as { code?: string }).code;
      // Here "wrong credentials" can only mean the current password.
      setError(code === "auth/invalid-credential" || code === "auth/wrong-password" ? "Current password is wrong." : authErrorMessage(err));
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-3 flex flex-col gap-2">
      <input
        type="password"
        autoComplete="current-password"
        aria-label="Current password"
        placeholder="Current password"
        value={current}
        onChange={(e) => setCurrent(e.target.value)}
        className={FIELD}
      />
      <input
        type="password"
        autoComplete="new-password"
        aria-label="New password"
        placeholder={`New password (${MIN_PASSWORD_LENGTH}+ characters)`}
        value={next}
        onChange={(e) => setNext(e.target.value)}
        aria-invalid={showHint}
        aria-describedby={showHint ? "new-password-hint" : undefined}
        className={FIELD}
      />
      {showHint && (
        <p id="new-password-hint" className="text-[13px] text-rpg-bad">
          New password must be at least {MIN_PASSWORD_LENGTH} characters ({next.length}/{MIN_PASSWORD_LENGTH}).
        </p>
      )}
      {error && <p className="text-[13px] text-rpg-bad">{error}</p>}
      <div className="flex gap-2">
        <button type="button" onClick={onDone} className={`flex-1 ${SECONDARY}`}>
          Cancel
        </button>
        <button disabled={saving} className={`flex-1 ${PRIMARY}`}>
          {saving ? "Saving..." : "Save"}
        </button>
      </div>
    </form>
  );
}

export default function SettingsPage() {
  const profile = useProfile();
  const { user, signOut } = useAuth();

  // Not awaited: the profile listener applies the change instantly, even offline.
  const save = (patch: Parameters<typeof updateProfile>[1]) =>
    updateProfile(profile.uid, patch).catch((e) => errorDialog("Couldn't save setting", e));

  return (
    <RpgScreen>
      <TabHeader
        kicker={
          <Link href="/profile" className="-my-3 inline-flex min-h-11 items-center gap-0.5 text-rpg-accent">
            <ChevronLeft size={14} aria-hidden />
            Profile
          </Link>
        }
        title="Settings"
      />

      <ProfilePhotoSetting profile={profile} save={save} />

      <BioSetting profile={profile} save={save} />

      <section className={SECTION}>
        <h2 className={SECTION_HEAD}>General</h2>
        <div className={ROWS}>
          <UsernameSetting profile={profile} />
          <div className={ROW}>
            <span>Weight unit</span>
            <div role="group" aria-label="Weight unit" className="-my-3 flex shrink-0">
              {(["lb", "kg"] as const).map((u) => (
                <button key={u} aria-pressed={profile.unit === u} onClick={() => save({ unit: u })} className={tab(profile.unit === u)}>
                  {u}
                </button>
              ))}
            </div>
          </div>
          <div className={ROW}>
            <span>
              Set effort
              <span className={HINT}>Tap a set&apos;s number while logging to add it. RIR is reps in reserve (10 − RPE).</span>
            </span>
            <div role="group" aria-label="Set effort" className="-my-3 flex shrink-0">
              {(["rpe", "rir"] as const).map((scale) => (
                <button
                  key={scale}
                  aria-pressed={effortScaleOf(profile) === scale}
                  onClick={() => save({ effortScale: scale })}
                  className={tab(effortScaleOf(profile) === scale)}
                >
                  {scale.toUpperCase()}
                </button>
              ))}
            </div>
          </div>
          <label className={ROW}>
            <span>
              Private account
              <span className={HINT}>Only you and your followers can see your workouts. New followers need your approval.</span>
            </span>
            <input type="checkbox" checked={profile.isPrivate} onChange={(e) => save({ isPrivate: e.target.checked })} className={CHECK} />
          </label>
          <label className={ROW}>
            <span>
              Skip fight confirmations
              <span className={HINT}>The weekly boss and the Boss Tower start as soon as you tap Fight, without asking first.</span>
            </span>
            <input
              type="checkbox"
              checked={profile.skipFightConfirm === true}
              onChange={(e) => save({ skipFightConfirm: e.target.checked })}
              className={CHECK}
            />
          </label>
        </div>
      </section>

      <NotificationSettings uid={profile.uid} />

      <AppearanceSetting />

      {user && <SignInMethods user={user} username={profile.username} />}

      <div className="px-5 py-6">
        <button onClick={signOut} className={`w-full ${SECONDARY}`}>
          Sign out
        </button>
      </div>
    </RpgScreen>
  );
}
