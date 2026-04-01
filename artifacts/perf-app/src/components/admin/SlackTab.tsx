import React, { useState, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button, Spinner } from "@/components/ui/core";
import { cn } from "@/lib/utils";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

interface SlackConfig {
  enabled: boolean;
  channelId: string;
  dayOfMonth: number;
}

interface SlackChannel {
  id: string;
  name: string;
}

export function SlackTab() {
  const qc = useQueryClient();
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testingDm, setTestingDm] = useState(false);
  const [testResult, setTestResult] = useState<string | null>(null);

  const { data: config, isLoading: configLoading } = useQuery<SlackConfig>({
    queryKey: ["slack_config"],
    queryFn: async () => {
      const r = await fetch(`${BASE}/api/slack/config`, { credentials: "include" });
      if (!r.ok) throw new Error("Failed to load config");
      return r.json();
    },
  });

  const { data: channels = [], isLoading: channelsLoading } = useQuery<SlackChannel[]>({
    queryKey: ["slack_channels"],
    queryFn: async () => {
      const r = await fetch(`${BASE}/api/slack/channels`, { credentials: "include" });
      if (!r.ok) return [];
      return r.json();
    },
  });

  const [enabled, setEnabled] = useState(false);
  const [channelId, setChannelId] = useState("");
  const [dayOfMonth, setDayOfMonth] = useState(25);

  useEffect(() => {
    if (config) {
      setEnabled(config.enabled);
      setChannelId(config.channelId);
      setDayOfMonth(config.dayOfMonth);
    }
  }, [config]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await fetch(`${BASE}/api/slack/config`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ enabled, channelId, dayOfMonth }),
      });
      qc.invalidateQueries({ queryKey: ["slack_config"] });
    } finally {
      setSaving(false);
    }
  };

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const r = await fetch(`${BASE}/api/slack/test`, {
        method: "POST",
        credentials: "include",
      });
      const data = await r.json();
      if (data.sent) {
        setTestResult("Reminder sent successfully!");
      } else {
        setTestResult(`Not sent: ${data.reason || data.error || "unknown reason"}`);
      }
    } catch (err: any) {
      setTestResult(`Error: ${err.message}`);
    } finally {
      setTesting(false);
    }
  };

  const handleTestDm = async () => {
    setTestingDm(true);
    setTestResult(null);
    try {
      const r = await fetch(`${BASE}/api/slack/dm-managers`, {
        method: "POST",
        credentials: "include",
      });
      const data = await r.json();
      if (data.sent) {
        const errPart = data.errors ? ` (${data.errors.join("; ")})` : "";
        setTestResult(`Sent to ${data.sentCount}/${data.totalManagers} managers.${errPart}`);
      } else {
        setTestResult(`Not sent: ${data.reason || data.error || "unknown reason"}`);
      }
    } catch (err: any) {
      setTestResult(`Error: ${err.message}`);
    } finally {
      setTestingDm(false);
    }
  };

  if (configLoading) {
    return (
      <div className="p-6 flex justify-center">
        <Spinner />
      </div>
    );
  }

  return (
    <div className="p-6 max-w-xl">
      <div className="mb-6">
        <h3 className="text-sm font-bold text-k1 mb-1">Slack Reminders</h3>
        <p className="text-[11px] text-k3">
          Automatically remind your team to update scores, goals, and schedule 1:1s each month.
        </p>
      </div>

      <div className="space-y-5">
        <div className="flex items-center justify-between p-4 rounded-xl bg-app-card border border-app-border">
          <div>
            <div className="text-sm font-semibold text-k1">Enable monthly reminders</div>
            <div className="text-[11px] text-k3 mt-0.5">Send a message to Slack on a set day each month</div>
          </div>
          <button
            onClick={() => setEnabled(!enabled)}
            className={cn(
              "w-11 h-6 rounded-full transition-colors relative",
              enabled ? "bg-app-teal" : "bg-white/10"
            )}
          >
            <div
              className={cn(
                "w-5 h-5 rounded-full bg-white shadow-md absolute top-0.5 transition-transform",
                enabled ? "translate-x-[22px]" : "translate-x-0.5"
              )}
            />
          </button>
        </div>

        {enabled && (
          <>
            <div className="p-4 rounded-xl bg-app-card border border-app-border space-y-4">
              <div>
                <label className="text-xs font-semibold text-k2 block mb-2">Channel</label>
                {channelsLoading ? (
                  <div className="text-[11px] text-k3">Loading channels...</div>
                ) : channels.length === 0 ? (
                  <div className="text-[11px] text-app-orange">
                    No channels found. Make sure the Slack bot has been invited to at least one channel.
                  </div>
                ) : (
                  <select
                    value={channelId}
                    onChange={(e) => setChannelId(e.target.value)}
                    className="w-full bg-app-bg border border-app-border rounded-lg px-3 py-2 text-sm text-k1 focus:outline-none focus:border-app-teal/50"
                  >
                    <option value="">Select a channel...</option>
                    {channels.map((c) => (
                      <option key={c.id} value={c.id}>
                        #{c.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div>
                <label className="text-xs font-semibold text-k2 block mb-2">Day of month to send</label>
                <div className="flex items-center gap-3">
                  <input
                    type="number"
                    min={1}
                    max={28}
                    value={dayOfMonth}
                    onChange={(e) => setDayOfMonth(Number(e.target.value))}
                    className="w-20 bg-app-bg border border-app-border rounded-lg px-3 py-2 text-sm text-k1 focus:outline-none focus:border-app-teal/50"
                  />
                  <span className="text-[11px] text-k3">of each month at 9:00 AM</span>
                </div>
              </div>
            </div>

            <div className="flex gap-3">
              <Button
                onClick={handleSave}
                disabled={saving || !channelId}
                className="flex-1"
              >
                {saving ? "Saving..." : "Save Settings"}
              </Button>
              <Button
                variant="outline"
                onClick={handleTest}
                disabled={testing || !channelId}
              >
                {testing ? "Sending..." : "Test Channel Reminder"}
              </Button>
            </div>
          </>
        )}

        <div className="p-4 rounded-xl bg-app-card border border-app-border">
          <div className="mb-3">
            <div className="text-sm font-semibold text-k1">DM managers directly</div>
            <div className="text-[11px] text-k3 mt-0.5">
              Send a personal Slack DM to each manager with their team's names and a reminder to score, set goals, and schedule 1:1s. Requires manager emails to be set in the People tab.
            </div>
          </div>
          <Button
            variant="outline"
            onClick={handleTestDm}
            disabled={testingDm}
          >
            {testingDm ? "Sending..." : "Send Reminders to Managers"}
          </Button>
        </div>

        {testResult && (
          <div
            className={cn(
              "px-4 py-3 rounded-xl text-sm",
              testResult.startsWith("Reminder") || testResult.startsWith("Sent")
                ? "bg-app-green/10 border border-app-green/30 text-app-green"
                : "bg-app-red/10 border border-app-red/30 text-app-red"
            )}
          >
            {testResult}
          </div>
        )}
      </div>
    </div>
  );
}
