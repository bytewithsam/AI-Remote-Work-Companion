"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Database,
  Loader2,
  RefreshCw,
  Save,
  Server,
  User as UserIcon,
} from "lucide-react";

import { useAuth } from "@/components/providers/auth-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  fetchHealthStatus,
  fetchMyProfile,
  getApiBaseUrl,
  updateMyProfile,
  updateMySettings,
} from "@/lib/api";
import type {
  CommunicationPreferences,
  HealthResponse,
  ProfileUpdatePayload,
} from "@/types/api";

const LANGUAGE_OPTIONS = [
  { value: "en", label: "English" },
  { value: "es", label: "Spanish" },
  { value: "fr", label: "French" },
  { value: "de", label: "German" },
  { value: "pt", label: "Portuguese" },
  { value: "ja", label: "Japanese" },
  { value: "hi", label: "Hindi" },
];

const TIMEZONE_OPTIONS = [
  "UTC",
  "America/New_York",
  "America/Los_Angeles",
  "America/Toronto",
  "Europe/London",
  "Europe/Berlin",
  "Asia/Kolkata",
  "Asia/Tokyo",
  "Australia/Sydney",
];

const DEFAULT_COMM_PREFS: CommunicationPreferences = {
  preferred_channel: "email",
  email_updates: true,
  meeting_reminders: true,
  weekly_digest: false,
  working_hours: "09:00-17:00",
};

export default function SettingsPage() {
  const { session, user } = useAuth();

  // Diagnostics state
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [healthLoading, setHealthLoading] = useState(true);
  const [healthError, setHealthError] = useState<string | null>(null);

  // Profile form state
  const [profileLoading, setProfileLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileSuccess, setProfileSuccess] = useState<string | null>(null);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [country, setCountry] = useState("");
  const [preferredLanguage, setPreferredLanguage] = useState("en");
  const [timezone, setTimezone] = useState("UTC");
  const [professionalRole, setProfessionalRole] = useState("");
  const [industry, setIndustry] = useState("");
  const [commPrefs, setCommPrefs] =
    useState<CommunicationPreferences>(DEFAULT_COMM_PREFS);

  // Workspace settings state
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsMessage, setSettingsMessage] = useState<string | null>(null);
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [meetingReminders, setMeetingReminders] = useState(true);
  const [scopeAlerts, setScopeAlerts] = useState(true);

  const checkBackend = useCallback(async () => {
    setHealthLoading(true);
    setHealthError(null);
    try {
      const response = await fetchHealthStatus();
      setHealth(response);
    } catch (err) {
      setHealthError(
        err instanceof Error ? err.message : "Unable to reach FastAPI."
      );
      setHealth(null);
    } finally {
      setHealthLoading(false);
    }
  }, []);

  const loadProfile = useCallback(async () => {
    if (!session?.access_token) {
      setProfileLoading(false);
      return;
    }

    setProfileLoading(true);
    setProfileError(null);
    try {
      const data = await fetchMyProfile(session.access_token);
      setFullName(data.profile.full_name);
      setEmail(data.profile.email);
      setAvatarUrl(data.profile.avatar_url ?? "");
      setCountry(data.profile.country ?? "");
      setPreferredLanguage(data.profile.preferred_language || "en");
      setTimezone(data.profile.timezone || "UTC");
      setProfessionalRole(data.profile.professional_role ?? "");
      setIndustry(data.profile.industry ?? "");
      setCommPrefs({
        ...DEFAULT_COMM_PREFS,
        ...(data.profile.communication_preferences ?? {}),
      });

      setEmailNotifications(data.settings.email_notifications);
      setMeetingReminders(data.settings.meeting_reminders);
      setScopeAlerts(data.settings.scope_alerts);
    } catch (err) {
      // Fallback gracefully to Supabase user metadata if DB isn't migrated yet
      setEmail(user?.email ?? "");
      setFullName(String(user?.user_metadata?.full_name ?? ""));
      setProfessionalRole(
        String(user?.user_metadata?.professional_role ?? "")
      );
      setProfileError(
        err instanceof Error
          ? err.message
          : "Unable to load profile from backend."
      );
    } finally {
      setProfileLoading(false);
    }
  }, [session?.access_token, user]);

  useEffect(() => {
    void checkBackend();
    void loadProfile();
  }, [checkBackend, loadProfile]);

  const handleProfileSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setProfileError(null);
    setProfileSuccess(null);

    if (!fullName.trim()) {
      setProfileError("Full name is required.");
      return;
    }

    const cleanedAvatar = avatarUrl.trim();
    if (
      cleanedAvatar &&
      !(
        cleanedAvatar.startsWith("https://") ||
        cleanedAvatar.startsWith("http://")
      )
    ) {
      setProfileError("Profile image URL must start with http:// or https://.");
      return;
    }

    if (!session?.access_token) {
      setProfileError("Your authentication session has expired.");
      return;
    }

    const payload: ProfileUpdatePayload = {
      full_name: fullName.trim(),
      avatar_url: cleanedAvatar || null,
      country: country.trim() || null,
      preferred_language: preferredLanguage,
      timezone,
      professional_role: professionalRole.trim() || null,
      industry: industry.trim() || null,
      communication_preferences: commPrefs,
    };

    setSavingProfile(true);
    try {
      const updated = await updateMyProfile(payload, session.access_token);
      setFullName(updated.profile.full_name);
      setAvatarUrl(updated.profile.avatar_url ?? "");
      setProfileSuccess("Your profile has been saved to PostgreSQL.");
    } catch (err) {
      setProfileError(
        err instanceof Error ? err.message : "Failed to save profile."
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSettingsSave = async () => {
    if (!session?.access_token) {
      return;
    }
    setSavingSettings(true);
    setSettingsMessage(null);
    try {
      await updateMySettings(
        {
          email_notifications: emailNotifications,
          meeting_reminders: meetingReminders,
          scope_alerts: scopeAlerts,
          default_ai_language: preferredLanguage,
        },
        session.access_token
      );
      setSettingsMessage("Notification preferences saved.");
    } catch (err) {
      setSettingsMessage(
        err instanceof Error ? err.message : "Unable to update settings."
      );
    } finally {
      setSavingSettings(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 animate-fade-up">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs sm:flex-row sm:items-center">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100">
            {avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={avatarUrl}
                alt={fullName || "User avatar"}
                className="h-full w-full object-cover"
              />
            ) : (
              <UserIcon className="h-6 w-6" />
            )}
          </div>
          <div>
            <h2 className="font-display text-xl font-bold tracking-tight text-slate-900">
              Profile & Workspace Settings
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Manage your personal remote work profile, communication
              preferences, and system diagnostics.
            </p>
          </div>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => {
            void checkBackend();
            void loadProfile();
          }}
          disabled={healthLoading || profileLoading}
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${
              healthLoading || profileLoading ? "animate-spin" : ""
            }`}
          />
          Refresh
        </Button>
      </div>

      {/* User Profile Form */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>User Profile</CardTitle>
              <CardDescription>
                Stored per authenticated user in PostgreSQL (profiles table).
              </CardDescription>
            </div>
            {profileLoading && (
              <Badge variant="neutral" className="gap-1">
                <Loader2 className="h-3 w-3 animate-spin" />
                Loading...
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleProfileSave} className="space-y-5" noValidate>
            {profileError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{profileError}</span>
              </div>
            )}

            {profileSuccess && (
              <div
                role="status"
                className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-700"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{profileSuccess}</span>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="profile-full-name">Full name</Label>
                <Input
                  id="profile-full-name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Alex Rivera"
                  disabled={savingProfile}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="profile-email">Email address</Label>
                <Input
                  id="profile-email"
                  type="email"
                  value={email}
                  disabled
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="profile-avatar">Profile image URL</Label>
                <Input
                  id="profile-avatar"
                  type="url"
                  value={avatarUrl}
                  onChange={(e) => setAvatarUrl(e.target.value)}
                  placeholder="https://example.com/avatar.jpg"
                  disabled={savingProfile}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="profile-country">Country</Label>
                <Input
                  id="profile-country"
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  placeholder="e.g. Canada, India, Germany"
                  disabled={savingProfile}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="profile-language">Preferred language</Label>
                <select
                  id="profile-language"
                  value={preferredLanguage}
                  onChange={(e) => setPreferredLanguage(e.target.value)}
                  disabled={savingProfile}
                  className="flex h-10 w-full rounded-lg border border-input bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {LANGUAGE_OPTIONS.map((lang) => (
                    <option key={lang.value} value={lang.value}>
                      {lang.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="profile-timezone">Time zone</Label>
                <select
                  id="profile-timezone"
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                  disabled={savingProfile}
                  className="flex h-10 w-full rounded-lg border border-input bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {TIMEZONE_OPTIONS.map((tz) => (
                    <option key={tz} value={tz}>
                      {tz}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="profile-role">Professional role</Label>
                <Input
                  id="profile-role"
                  value={professionalRole}
                  onChange={(e) => setProfessionalRole(e.target.value)}
                  placeholder="e.g. Full-Stack Freelancer, Agency Lead"
                  disabled={savingProfile}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="profile-industry">Industry</Label>
                <Input
                  id="profile-industry"
                  value={industry}
                  onChange={(e) => setIndustry(e.target.value)}
                  placeholder="e.g. SaaS, FinTech, E-Commerce"
                  disabled={savingProfile}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="profile-channel">
                  Preferred communication channel
                </Label>
                <select
                  id="profile-channel"
                  value={commPrefs.preferred_channel}
                  onChange={(e) =>
                    setCommPrefs((prev) => ({
                      ...prev,
                      preferred_channel: e.target.value as
                        | "email"
                        | "chat"
                        | "video",
                    }))
                  }
                  disabled={savingProfile}
                  className="flex h-10 w-full rounded-lg border border-input bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="email">Email</option>
                  <option value="chat">Async Chat</option>
                  <option value="video">Video Calls</option>
                </select>
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="profile-hours">Working hours</Label>
                <Input
                  id="profile-hours"
                  value={commPrefs.working_hours}
                  onChange={(e) =>
                    setCommPrefs((prev) => ({
                      ...prev,
                      working_hours: e.target.value,
                    }))
                  }
                  placeholder="09:00-17:00"
                  disabled={savingProfile}
                />
              </div>
            </div>

            <div className="space-y-2 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Communication Preferences
              </p>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={commPrefs.email_updates}
                    onChange={(e) =>
                      setCommPrefs((prev) => ({
                        ...prev,
                        email_updates: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                  />
                  Email project updates
                </label>
                <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={commPrefs.meeting_reminders}
                    onChange={(e) =>
                      setCommPrefs((prev) => ({
                        ...prev,
                        meeting_reminders: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                  />
                  Meeting reminders
                </label>
                <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={commPrefs.weekly_digest}
                    onChange={(e) =>
                      setCommPrefs((prev) => ({
                        ...prev,
                        weekly_digest: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                  />
                  Weekly summary digest
                </label>
              </div>
            </div>

            <div className="flex justify-end">
              <Button type="submit" disabled={savingProfile}>
                {savingProfile ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Saving profile...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4" />
                    Save Profile
                  </>
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Workspace Notification Settings */}
      <Card>
        <CardHeader>
          <CardTitle>Alert & Notification Settings</CardTitle>
          <CardDescription>
            Persisted in PostgreSQL (user_settings table).
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <label className="flex items-center gap-2 rounded-lg border border-slate-200 p-3 text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                checked={emailNotifications}
                onChange={(e) => setEmailNotifications(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-indigo-600"
              />
              Email notifications
            </label>
            <label className="flex items-center gap-2 rounded-lg border border-slate-200 p-3 text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                checked={meetingReminders}
                onChange={(e) => setMeetingReminders(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-indigo-600"
              />
              Meeting alerts
            </label>
            <label className="flex items-center gap-2 rounded-lg border border-slate-200 p-3 text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                checked={scopeAlerts}
                onChange={(e) => setScopeAlerts(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-indigo-600"
              />
              Scope Guardian alerts
            </label>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500">
              {settingsMessage ?? ""}
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void handleSettingsSave()}
              disabled={savingSettings}
            >
              {savingSettings ? "Saving..." : "Save Alert Settings"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* System Diagnostics */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Server className="h-4 w-4 text-indigo-600" />
                <CardTitle>FastAPI Backend</CardTitle>
              </div>
              <Badge variant={health ? "success" : "danger"}>
                {health ? "Reachable" : "Offline"}
              </Badge>
            </div>
            <CardDescription>
              Live REST check to{" "}
              <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-xs">
                {getApiBaseUrl()}/api/v1/health
              </code>
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {health ? (
              <dl className="space-y-2 text-xs">
                <div className="flex justify-between border-b border-slate-100 pb-2">
                  <dt className="text-slate-500">Service</dt>
                  <dd className="font-medium text-slate-900">{health.service}</dd>
                </div>
                <div className="flex justify-between border-b border-slate-100 pb-2">
                  <dt className="text-slate-500">Version</dt>
                  <dd className="font-mono text-slate-900">{health.version}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Environment</dt>
                  <dd className="font-medium text-slate-900">
                    {health.environment}
                  </dd>
                </div>
              </dl>
            ) : (
              <p className="text-xs text-slate-500">
                {healthError ?? "Checking FastAPI backend health..."}
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Database className="h-4 w-4 text-indigo-600" />
                <CardTitle>PostgreSQL (Supabase)</CardTitle>
              </div>
              <Badge
                variant={
                  health?.database.status === "connected"
                    ? "success"
                    : "neutral"
                }
              >
                {health?.database.status.replace("_", " ") ?? "unknown"}
              </Badge>
            </div>
            <CardDescription>
              18-table relational schema with Row Level Security.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-xs text-slate-600">
            {health?.database.detail ??
              "Start the FastAPI backend to inspect database configuration status."}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
