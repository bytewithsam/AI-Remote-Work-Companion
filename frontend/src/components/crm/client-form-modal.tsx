"use client";

import { useEffect, useState, type FormEvent } from "react";
import { AlertCircle, Loader2, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type {
  ClientCommunicationPreferences,
  ClientPayload,
  ClientRecord,
  ClientStatus,
} from "@/types/api";

interface ClientFormModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (payload: ClientPayload) => Promise<void>;
  initialClient?: ClientRecord | null;
}

const DEFAULT_PREFS: ClientCommunicationPreferences = {
  preferred_channel: "email",
  meeting_cadence: "Weekly",
  working_hours: "09:00-17:00",
  language_notes: "",
};

const LANGUAGES = [
  { value: "en", label: "English" },
  { value: "es", label: "Spanish" },
  { value: "fr", label: "French" },
  { value: "de", label: "German" },
  { value: "pt", label: "Portuguese" },
  { value: "ja", label: "Japanese" },
  { value: "hi", label: "Hindi" },
  { value: "zh", label: "Mandarin Chinese" },
];

const TIMEZONES = [
  "UTC",
  "America/New_York",
  "America/Los_Angeles",
  "America/Toronto",
  "Europe/London",
  "Europe/Berlin",
  "Europe/Stockholm",
  "Asia/Kolkata",
  "Asia/Tokyo",
  "Australia/Sydney",
];

export function ClientFormModal({
  open,
  onClose,
  onSubmit,
  initialClient,
}: ClientFormModalProps) {
  const isEditing = Boolean(initialClient);

  const [name, setName] = useState("");
  const [company, setCompany] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [country, setCountry] = useState("");
  const [preferredLanguage, setPreferredLanguage] = useState("en");
  const [timezone, setTimezone] = useState("UTC");
  const [industry, setIndustry] = useState("");
  const [status, setStatus] = useState<ClientStatus>("active");
  const [notes, setNotes] = useState("");
  const [prefs, setPrefs] = useState<ClientCommunicationPreferences>(DEFAULT_PREFS);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (initialClient) {
      setName(initialClient.name);
      setCompany(initialClient.company ?? "");
      setEmail(initialClient.email ?? "");
      setPhone(initialClient.phone ?? "");
      setCountry(initialClient.country ?? "");
      setPreferredLanguage(initialClient.preferred_language || "en");
      setTimezone(initialClient.timezone || "UTC");
      setIndustry(initialClient.industry ?? "");
      setStatus(initialClient.status);
      setNotes(initialClient.notes ?? "");
      setPrefs({
        ...DEFAULT_PREFS,
        ...(initialClient.communication_preferences ?? {}),
      });
    } else {
      setName("");
      setCompany("");
      setEmail("");
      setPhone("");
      setCountry("");
      setPreferredLanguage("en");
      setTimezone("UTC");
      setIndustry("");
      setStatus("active");
      setNotes("");
      setPrefs(DEFAULT_PREFS);
    }
  }, [open, initialClient]);

  if (!open) return null;

  const handleFormSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError("Client name is required.");
      return;
    }

    const cleanedEmail = email.trim();
    if (cleanedEmail && !cleanedEmail.includes("@")) {
      setError("Please enter a valid email address.");
      return;
    }

    const payload: ClientPayload = {
      name: name.trim(),
      company: company.trim() || null,
      email: cleanedEmail || null,
      phone: phone.trim() || null,
      country: country.trim() || null,
      preferred_language: preferredLanguage,
      timezone,
      industry: industry.trim() || null,
      communication_preferences: prefs,
      status,
      notes: notes.trim() || null,
    };

    setSubmitting(true);
    try {
      await onSubmit(payload);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save client.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              {isEditing ? "Edit Client Profile" : "Add New Client"}
            </h2>
            <p className="text-xs text-slate-500">
              Manage contact details, region, communication preferences, and notes.
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onClose}
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <form onSubmit={handleFormSubmit} className="space-y-4 p-6" noValidate>
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="client-name">Client name *</Label>
              <Input
                id="client-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Elena Rostova"
                disabled={submitting}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="client-company">Company name</Label>
              <Input
                id="client-company"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="Nordic FinTech AB"
                disabled={submitting}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="client-email">Email</Label>
              <Input
                id="client-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="elena@nordicfintech.eu"
                disabled={submitting}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="client-phone">Phone number</Label>
              <Input
                id="client-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+46 70 123 4567"
                disabled={submitting}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="client-country">Country</Label>
              <Input
                id="client-country"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                placeholder="Sweden"
                disabled={submitting}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="client-industry">Industry</Label>
              <Input
                id="client-industry"
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                placeholder="FinTech, SaaS, Healthcare..."
                disabled={submitting}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="client-language">Preferred language</Label>
              <select
                id="client-language"
                value={preferredLanguage}
                onChange={(e) => setPreferredLanguage(e.target.value)}
                disabled={submitting}
                className="flex h-10 w-full rounded-lg border border-input bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {LANGUAGES.map((lang) => (
                  <option key={lang.value} value={lang.value}>
                    {lang.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="client-timezone">Time zone</Label>
              <select
                id="client-timezone"
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                disabled={submitting}
                className="flex h-10 w-full rounded-lg border border-input bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {TIMEZONES.map((tz) => (
                  <option key={tz} value={tz}>
                    {tz}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="client-status">Client status</Label>
              <select
                id="client-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as ClientStatus)}
                disabled={submitting}
                className="flex h-10 w-full rounded-lg border border-input bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="active">Active</option>
                <option value="onboarding">Onboarding</option>
                <option value="paused">Paused</option>
                <option value="archived">Archived</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="client-channel">Preferred channel</Label>
              <select
                id="client-channel"
                value={prefs.preferred_channel}
                onChange={(e) =>
                  setPrefs((prev) => ({
                    ...prev,
                    preferred_channel: e.target.value as
                      | "email"
                      | "phone"
                      | "chat"
                      | "video",
                  }))
                }
                disabled={submitting}
                className="flex h-10 w-full rounded-lg border border-input bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="email">Email</option>
                <option value="video">Video Call</option>
                <option value="chat">Async Chat</option>
                <option value="phone">Phone</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="client-cadence">Meeting cadence</Label>
              <Input
                id="client-cadence"
                value={prefs.meeting_cadence}
                onChange={(e) =>
                  setPrefs((prev) => ({
                    ...prev,
                    meeting_cadence: e.target.value,
                  }))
                }
                placeholder="Weekly / Bi-weekly"
                disabled={submitting}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="client-hours">Client working hours</Label>
              <Input
                id="client-hours"
                value={prefs.working_hours}
                onChange={(e) =>
                  setPrefs((prev) => ({
                    ...prev,
                    working_hours: e.target.value,
                  }))
                }
                placeholder="09:00-17:00 CET"
                disabled={submitting}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="client-language-notes">Communication & language notes</Label>
            <Input
              id="client-language-notes"
              value={prefs.language_notes}
              onChange={(e) =>
                setPrefs((prev) => ({
                  ...prev,
                  language_notes: e.target.value,
                }))
              }
              placeholder="e.g. Prefers written recap after calls"
              disabled={submitting}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="client-notes">Notes</Label>
            <textarea
              id="client-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Background context, key stakeholders, billing preferences..."
              disabled={submitting}
              className="flex w-full rounded-lg border border-input bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : isEditing ? (
                "Save Changes"
              ) : (
                "Create Client"
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
