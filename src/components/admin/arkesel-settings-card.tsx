"use client";

import * as React from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/toast";
import { MessageSquare, Eye, EyeOff, Send, Loader2 } from "lucide-react";

interface ArkeselSettingsCardProps {
  settings: Record<string, string>;
  setSettings: React.Dispatch<React.SetStateAction<Record<string, string>>>;
}

export function ArkeselSettingsCard({ settings, setSettings }: ArkeselSettingsCardProps) {
  const { toast } = useToast();
  const [showKey, setShowKey] = React.useState(false);
  const [testPhone, setTestPhone] = React.useState("");
  const [testSenderTarget, setTestSenderTarget] = React.useState<"main" | "subagent">("main");
  const [sendingTest, setSendingTest] = React.useState(false);

  const isEnabled = settings.arkesel_enabled === "true";

  const handleSendTestSms = async () => {
    if (!testPhone.trim()) {
      toast("Enter a phone number to send a test SMS.", "error");
      return;
    }
    const targetSenderId =
      testSenderTarget === "subagent"
        ? settings.arkesel_sub_agent_sender_id?.trim() || settings.arkesel_sender_id?.trim() || undefined
        : settings.arkesel_sender_id?.trim() || undefined;
    setSendingTest(true);
    try {
      const res = await fetch("/api/admin/sms/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          toPhone: testPhone.trim(),
          apiKey: settings.arkesel_api_key?.trim() || undefined,
          senderId: targetSenderId,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast(json.error || "Failed to send test SMS", "error");
        return;
      }
      toast(json.message || "Test SMS sent successfully!", "success");
    } catch {
      toast("Network error while sending test SMS", "error");
    } finally {
      setSendingTest(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2 text-base text-[#14181F] dark:text-[#F4F6F8]">
              <MessageSquare className="h-4 w-4 text-[#0B6E4F] dark:text-[#10B981]" />
              SMS Settings (Phone Check &amp; Password Reset)
            </CardTitle>
            <CardDescription className="mt-1 text-[#5A6270] dark:text-[#98A2B3]">
              Turn this on to check phone numbers at sign-up and let users reset passwords by SMS.
            </CardDescription>
          </div>
          <label className="inline-flex items-center gap-2.5 cursor-pointer shrink-0 select-none">
            <input
              type="checkbox"
              checked={isEnabled}
              onChange={(e) =>
                setSettings((s) => ({
                  ...s,
                  arkesel_enabled: e.target.checked ? "true" : "false",
                }))
              }
              className="h-4 w-4 rounded border-[#E6E1D8] dark:border-[#2A3441] accent-[#0B6E4F]"
            />
            <span className="text-xs font-semibold text-[#14181F] dark:text-[#F4F6F8]">
              {isEnabled ? "On" : "Off"}
            </span>
          </label>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-[#14181F] dark:text-[#F4F6F8]">
                Arkesel API Key
              </label>
              <button
                type="button"
                onClick={() => setShowKey((v) => !v)}
                className="text-xs text-[#5A6270] hover:text-[#14181F] dark:text-[#98A2B3] dark:hover:text-[#F4F6F8] inline-flex items-center gap-1 font-medium cursor-pointer"
              >
                {showKey ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                {showKey ? "Hide" : "Show"}
              </button>
            </div>
            <Input
              type={showKey ? "text" : "password"}
              value={settings.arkesel_api_key ?? ""}
              onChange={(e) => setSettings((s) => ({ ...s, arkesel_api_key: e.target.value }))}
              placeholder="Enter Arkesel SMS API v2 key"
              className="font-mono text-sm"
            />
            <p className="text-[11px] text-[#5A6270] dark:text-[#98A2B3]">
              Get your key from Arkesel Dashboard &rarr; SMS API.
            </p>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#14181F] dark:text-[#F4F6F8]">
              Sender Name (max 11 chars)
            </label>
            <Input
              type="text"
              maxLength={11}
              value={settings.arkesel_sender_id ?? ""}
              onChange={(e) =>
                setSettings((s) => ({
                  ...s,
                  arkesel_sender_id: e.target.value.slice(0, 11),
                }))
              }
              placeholder="NimohDollar"
              className="text-sm"
            />
            <p className="text-[11px] text-[#5A6270] dark:text-[#98A2B3]">
              Used for regular users. Must be approved on Arkesel.
            </p>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#14181F] dark:text-[#F4F6F8]">
              Invited User Sender Name (max 11 chars)
            </label>
            <Input
              type="text"
              maxLength={11}
              value={settings.arkesel_sub_agent_sender_id ?? ""}
              onChange={(e) =>
                setSettings((s) => ({
                  ...s,
                  arkesel_sub_agent_sender_id: e.target.value.slice(0, 11),
                }))
              }
              placeholder="e.g. NimoAgent"
              className="text-sm"
            />
            <p className="text-[11px] text-[#5A6270] dark:text-[#98A2B3]">
              Used for invited users. Uses main Sender Name if blank.
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FAF9F6] dark:bg-[#1D2530] p-3.5 flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="flex-1">
            <Input
              type="tel"
              value={testPhone}
              onChange={(e) => setTestPhone(e.target.value)}
              placeholder="Test phone number (e.g. 0240000000)"
              className="font-mono text-sm bg-white dark:bg-[#151B23]"
            />
          </div>
          <select
            value={testSenderTarget}
            onChange={(e) => setTestSenderTarget(e.target.value as "main" | "subagent")}
            aria-label="Test Sender Name"
            className="h-9 rounded-xl border border-[#E6E1D8] dark:border-[#2A3441] bg-white dark:bg-[#151B23] px-2.5 text-xs font-medium text-[#14181F] dark:text-[#F4F6F8] shrink-0"
          >
            <option value="main">Main Sender Name</option>
            <option value="subagent">Invited Sender Name</option>
          </select>
          <Button
            type="button"
            variant="outline"
            onClick={handleSendTestSms}
            disabled={sendingTest}
            className="gap-2 shrink-0 cursor-pointer"
          >
            {sendingTest ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            Send Test SMS
          </Button>
        </div>

        <div className="rounded-xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FAF9F6] dark:bg-[#1D2530] p-3.5 flex items-center justify-between gap-4">
          <div>
            <div className="text-xs font-semibold text-[#14181F] dark:text-[#F4F6F8]">
              Require SMS Code on Login (Optional)
            </div>
            <p className="text-[11px] text-[#5A6270] dark:text-[#98A2B3] mt-0.5">
              Off by default. When on, users must enter an SMS code every time they log in.
            </p>
          </div>
          <label className="inline-flex items-center gap-2 cursor-pointer shrink-0 select-none">
            <input
              type="checkbox"
              checked={settings.login_phone_otp_enabled === "true"}
              onChange={(e) =>
                setSettings((s) => ({
                  ...s,
                  login_phone_otp_enabled: e.target.checked ? "true" : "false",
                }))
              }
              className="h-4 w-4 rounded border-[#E6E1D8] dark:border-[#2A3441] accent-[#0B6E4F]"
            />
            <span className="text-xs font-semibold text-[#14181F] dark:text-[#F4F6F8]">
              {settings.login_phone_otp_enabled === "true" ? "On" : "Off"}
            </span>
          </label>
        </div>

        <p className="text-[11px] text-[#5A6270] dark:text-[#98A2B3]">
          Remember to click <strong>Save Settings</strong> after making changes.
        </p>
      </CardContent>
    </Card>
  );
}
