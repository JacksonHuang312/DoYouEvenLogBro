"use client";

import { useState } from "react";
import { CHECK, HINT, ROW, ROWS, SECONDARY, SECTION, SECTION_HEAD } from "@/components/settingsUi";
import { errorDialog } from "@/lib/dialog";
import { NOTIFY_TEXT, NOTIFY_TYPES, prefsOf, tokenKey, type NotifyType } from "@/lib/game/notify";
import { disableNotifications, enableNotifications, sendTestNotification, setNotifyPrefs } from "@/lib/gameApi";
import { devicePushToken, forgetPushToken, pushSupport, storedPushToken, type PushSupport } from "@/lib/push";
import { useNotify } from "@/lib/useGame";
import { useOnline } from "@/lib/useOnline";

const WHY_NOT: Record<Exclude<PushSupport, "ok">, string> = {
  unsupported: "This browser can't show notifications. On an iPhone, add the app to your Home Screen first.",
  denied: "Notifications are blocked for this site. Allow them in your browser's settings to turn them on.",
  "not-configured": "Notifications aren't set up on this server yet.",
};

/**
 * Settings · Notifications (GAME_DESIGN.md 13.26): one switch that asks the browser for permission
 * and registers this device, then one switch per message. The device switch is per device; the
 * message switches are for the account.
 */
export function NotificationSettings({ uid }: { uid: string }) {
  const notify = useNotify(uid);
  const online = useOnline();
  const [support, setSupport] = useState<PushSupport>(() => pushSupport());
  const [device, setDevice] = useState<string | null>(() => storedPushToken());
  const [busy, setBusy] = useState(false);
  // What the last test said, shown under the button.
  const [tested, setTested] = useState<string | null>(null);

  const doc = notify.data;
  const prefs = prefsOf(doc);
  // On for this device only once the server holds this device's token.
  const deviceOn = device != null && doc?.tokens?.[tokenKey(device)] != null;
  const off = busy || !online || notify.status !== "ready";

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    try {
      await action();
    } catch (err) {
      void errorDialog("Couldn't change notifications", err);
    } finally {
      setBusy(false);
      setSupport(pushSupport());
    }
  }

  const toggleDevice = (on: boolean) =>
    run(async () => {
      if (on) {
        const token = await devicePushToken();
        setDevice(token);
        await enableNotifications(token);
      } else if (device) {
        await disableNotifications(device);
        forgetPushToken();
        setDevice(null);
      }
    });

  const note =
    support !== "ok" && !deviceOn
      ? WHY_NOT[support]
      : !online
        ? "You're offline. Notification settings need a connection."
        : "About once a day, around 10 in the morning Eastern time. Each device is switched on separately.";

  return (
    <section className={SECTION}>
      <h2 className={SECTION_HEAD}>Notifications</h2>
      <div className={ROWS}>
        <label className={ROW}>
          <span>
            Notifications on this device
            <span className={HINT}>{note}</span>
          </span>
          <input
            type="checkbox"
            checked={deviceOn}
            disabled={off || (support !== "ok" && !deviceOn)}
            onChange={(e) => void toggleDevice(e.target.checked)}
            className={CHECK}
          />
        </label>
        {deviceOn && (
          <div className="flex flex-col gap-2 px-5 py-3">
            <button
              onClick={() =>
                void run(async () => {
                  setTested(null);
                  const r = await sendTestNotification();
                  setTested(
                    r.delivered > 0
                      ? `Sent to ${r.delivered} ${r.delivered === 1 ? "device" : "devices"}. It should show within a few seconds.`
                      : "It couldn't be delivered to any device. Turn notifications off and on again, then retry.",
                  );
                })
              }
              disabled={off}
              className={SECONDARY}
            >
              Send a test notification
            </button>
            {tested && (
              <p role="status" className="text-[11px] leading-snug text-rpg-muted">
                {tested}
              </p>
            )}
          </div>
        )}
        {NOTIFY_TYPES.map((type: NotifyType) => (
          <label key={type} className={`${ROW} ${doc?.enabled ? "" : "opacity-50"}`}>
            <span>
              {NOTIFY_TEXT[type].label}
              <span className={HINT}>&ldquo;{NOTIFY_TEXT[type].title}&rdquo;</span>
            </span>
            <input
              type="checkbox"
              checked={prefs[type]}
              disabled={off || !doc?.enabled}
              onChange={(e) => void run(() => setNotifyPrefs({ [type]: e.target.checked }))}
              className={CHECK}
            />
          </label>
        ))}
      </div>
    </section>
  );
}
