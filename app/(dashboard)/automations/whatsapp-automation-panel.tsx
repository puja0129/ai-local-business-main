"use client";

import { useEffect, useState } from "react";
import { AlertCircle, Bot, Clock3, MessageSquare, Play, Plus, Save, ToggleLeft, ToggleRight, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type WhatsAppAction = "whatsapp_ai_reply" | "whatsapp_send_message";
type RunStatus = "Running" | "Completed" | "Failed" | "Partially Completed" | "Cancelled";

interface LocalWhatsAppAutomation {
  id: string;
  name: string;
  keyword: string;
  action: WhatsAppAction;
  recipientName: string;
  recipientPhone: string;
  message: string;
  enabled: boolean;
  createdAt: string;
  lastRunAt: string | null;
}

interface LocalWhatsAppRun {
  id: string;
  automationId: string;
  automationName: string;
  trigger: "Manual Run";
  startedAt: string;
  completedAt: string | null;
  durationMs: number | null;
  status: RunStatus;
  steps: Array<{
    name: string;
    service: string;
    status: "completed" | "failed" | "skipped";
    result: string;
  }>;
  result: string | null;
  error: string | null;
}

type AutomationDraft = Omit<LocalWhatsAppAutomation, "id" | "enabled" | "createdAt" | "lastRunAt">;

const AUTOMATIONS_KEY = "whatsapp-automation-center:automations:v1";
const RUNS_KEY = "whatsapp-automation-center:runs:v1";

const EMPTY_DRAFT: AutomationDraft = {
  name: "",
  keyword: "",
  action: "whatsapp_ai_reply",
  recipientName: "",
  recipientPhone: "",
  message: "",
};

function parseStoredArray<T>(key: string, validate: (entry: unknown) => entry is T): T[] {
  const raw = window.localStorage.getItem(key);
  if (!raw) return [];
  const value: unknown = JSON.parse(raw);
  if (!Array.isArray(value) || !value.every(validate)) {
    throw new Error(`Stored data in ${key} has an invalid format.`);
  }
  return value;
}

function isLocalAutomation(value: unknown): value is LocalWhatsAppAutomation {
  if (!value || typeof value !== "object") return false;
  const item = value as Record<string, unknown>;
  return typeof item.id === "string" &&
    typeof item.name === "string" &&
    typeof item.keyword === "string" &&
    (item.action === "whatsapp_ai_reply" || item.action === "whatsapp_send_message") &&
    typeof item.recipientName === "string" &&
    typeof item.recipientPhone === "string" &&
    typeof item.message === "string" &&
    typeof item.enabled === "boolean" &&
    typeof item.createdAt === "string" &&
    (item.lastRunAt === null || typeof item.lastRunAt === "string");
}

function isLocalRun(value: unknown): value is LocalWhatsAppRun {
  if (!value || typeof value !== "object") return false;
  const item = value as Record<string, unknown>;
  return typeof item.id === "string" &&
    typeof item.automationId === "string" &&
    typeof item.automationName === "string" &&
    item.trigger === "Manual Run" &&
    typeof item.startedAt === "string" &&
    (item.completedAt === null || typeof item.completedAt === "string") &&
    (item.durationMs === null || typeof item.durationMs === "number") &&
    ["Running", "Completed", "Failed", "Partially Completed", "Cancelled"].includes(String(item.status)) &&
    Array.isArray(item.steps);
}

function storeArray<T>(key: string, items: T[]): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(items));
  } catch (error) {
    console.error(`[WhatsApp Automation] Failed to persist ${key}:`, error);
    throw new Error("Could not save automation data in this browser. Check browser storage settings.");
  }
}

function newId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `wa-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function WhatsAppAutomationPanel() {
  const [automations, setAutomations] = useState<LocalWhatsAppAutomation[]>([]);
  const [runs, setRuns] = useState<LocalWhatsAppRun[]>([]);
  const [draft, setDraft] = useState<AutomationDraft>(EMPTY_DRAFT);
  const [editing, setEditing] = useState<LocalWhatsAppAutomation | null>(null);
  const [loading, setLoading] = useState(true);
  const [storageReady, setStorageReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [runningId, setRunningId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ type: "info" | "error" | "success"; text: string } | null>(null);

  const activeAutomations = automations;

  useEffect(() => {
    try {
      setAutomations(parseStoredArray(AUTOMATIONS_KEY, isLocalAutomation));
      const savedRuns = parseStoredArray(RUNS_KEY, isLocalRun);
      const interruptedAt = new Date();
      const recoveredRuns = savedRuns.map((run) => run.status === "Running"
        ? {
            ...run,
            completedAt: interruptedAt.toISOString(),
            durationMs: interruptedAt.getTime() - new Date(run.startedAt).getTime(),
            status: "Failed" as const,
            error: "The page closed before the request completed. The send outcome is unknown; it was not retried.",
          }
        : run
      );
      setRuns(recoveredRuns);
      if (recoveredRuns.some((run, index) => run !== savedRuns[index])) {
        storeArray(RUNS_KEY, recoveredRuns);
      }
      setStorageReady(true);
    } catch (error) {
      console.error("[WhatsApp Automation] Browser data could not be loaded:", error);
      setNotice({
        type: "error",
        text: "Saved automation data could not be read. Existing data was left untouched; check browser storage before saving.",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  const updateAutomations = (next: LocalWhatsAppAutomation[]) => {
    storeArray(AUTOMATIONS_KEY, next);
    setAutomations(next);
  };

  const updateRuns = (next: LocalWhatsAppRun[]) => {
    const limited = next.slice(0, 100);
    storeArray(RUNS_KEY, limited);
    setRuns(limited);
  };

  const saveAutomation = () => {
    if (!storageReady) {
      setNotice({ type: "error", text: "Browser storage is unavailable; automation changes are disabled to protect saved data." });
      return;
    }
    if (!draft.name.trim() || !draft.recipientPhone.trim() || !draft.message.trim()) {
      setNotice({ type: "error", text: "Name, customer phone, and message/prompt are required." });
      return;
    }

    setSaving(true);
    setNotice(null);
    try {
      const saved: LocalWhatsAppAutomation = {
        id: editing?.id ?? newId(),
        ...draft,
        name: draft.name.trim(),
        keyword: draft.keyword.trim(),
        recipientName: draft.recipientName.trim() || "Customer",
        recipientPhone: draft.recipientPhone.trim(),
        message: draft.message.trim(),
        enabled: editing?.enabled ?? true,
        createdAt: editing?.createdAt ?? new Date().toISOString(),
        lastRunAt: editing?.lastRunAt ?? null,
      };
      updateAutomations(editing
        ? automations.map((automation) => automation.id === editing.id ? saved : automation)
        : [saved, ...automations]
      );
      setDraft(EMPTY_DRAFT);
      setEditing(null);
      setNotice({ type: "success", text: editing ? "Automation updated and saved in this browser." : "Automation created and saved in this browser." });
    } catch (error) {
      setNotice({ type: "error", text: error instanceof Error ? error.message : "Could not save the automation." });
    } finally {
      setSaving(false);
    }
  };

  const runNow = async (automation: LocalWhatsAppAutomation) => {
    if (!storageReady) {
      setNotice({ type: "error", text: "Browser storage is unavailable; Run Now is disabled to protect execution history." });
      return;
    }
    if (!automation.enabled) return;
    const normalizedPhone = automation.recipientPhone.replace(/[ ()-]/g, "");
    if (!/^\+[1-9]\d{7,14}$/.test(normalizedPhone)) {
      setNotice({ type: "error", text: "Enter a valid E.164 phone number, including the country code." });
      return;
    }
    setRunningId(automation.id);
    setNotice({ type: "info", text: `Running “${automation.name}” through the existing WhatsApp API…` });
    const startedAt = new Date();
    const runId = newId();
    const steps: LocalWhatsAppRun["steps"] = [];
    const recordRun = (run: LocalWhatsAppRun): boolean => {
      try {
        updateRuns([run, ...runs.filter((saved) => saved.id !== run.id)]);
        if (run.completedAt) {
          updateAutomations(automations.map((item) =>
            item.id === automation.id ? { ...item, lastRunAt: run.completedAt } : item
          ));
        }
        return true;
      } catch (error) {
        console.error("[WhatsApp Automation] Failed to persist execution:", error);
        return false;
      }
    };

    const runningRecord: LocalWhatsAppRun = {
      id: runId,
      automationId: automation.id,
      automationName: automation.name,
      trigger: "Manual Run",
      startedAt: startedAt.toISOString(),
      completedAt: null,
      durationMs: null,
      status: "Running",
      steps: [],
      result: null,
      error: null,
    };
    recordRun(runningRecord);

    if (automation.keyword && !automation.message.toLocaleLowerCase().includes(automation.keyword.toLocaleLowerCase())) {
      steps.push({
        name: "Evaluate keyword condition",
        service: "Local automation rule",
        status: "skipped",
        result: `Message did not contain “${automation.keyword}”; no WhatsApp API request was made.`,
      });
      const completedAt = new Date();
      const logSaved = recordRun({
        id: runId,
        automationId: automation.id,
        automationName: automation.name,
        trigger: "Manual Run",
        startedAt: startedAt.toISOString(),
        completedAt: completedAt.toISOString(),
        durationMs: completedAt.getTime() - startedAt.getTime(),
        status: "Completed",
        steps,
        result: "Condition not met; no message sent.",
        error: null,
      });
      setNotice({
        type: logSaved ? "info" : "error",
        text: logSaved
          ? "Run completed without sending: the keyword condition did not match."
          : "Condition did not match; no message was sent. The run log could not be saved in browser storage.",
      });
      return;
    }

    steps.push({
      name: automation.action === "whatsapp_ai_reply" ? "Generate and send AI reply" : "Send WhatsApp message",
      service: "/api/whatsapp/send-message",
      status: "completed",
      result: "Existing WhatsApp API called.",
    });
    try {
      const response = await fetch("/api/whatsapp/send-message", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: automation.message,
          customerName: automation.recipientName,
          customerPhone: normalizedPhone,
          conversationHistory: [],
          isManualReply: automation.action === "whatsapp_send_message",
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(typeof data.error === "string" ? data.error : `WhatsApp API returned HTTP ${response.status}.`);
      }

      const isDemo = data.isDemo === true;
      const apiResult = isDemo
        ? "Existing API returned a simulated response. No WhatsApp delivery is claimed."
        : data.messageId
          ? `Meta accepted the request (message ID: ${data.messageId}); delivery receipt is not tracked.`
          : "The existing API completed the request; delivery receipt is not tracked.";
      steps[0] = { ...steps[0], status: isDemo ? "failed" : "completed", result: apiResult };
      if (typeof data.reply === "string" && automation.action === "whatsapp_ai_reply") {
        steps.push({
          name: "AI assistant response",
          service: "lib/ai/whatsapp-assistant.ts via existing API",
          status: "completed",
          result: data.reply,
        });
      }
      const completedAt = new Date();
      const logSaved = recordRun({
        id: runId,
        automationId: automation.id,
        automationName: automation.name,
        trigger: "Manual Run",
        startedAt: startedAt.toISOString(),
        completedAt: completedAt.toISOString(),
        durationMs: completedAt.getTime() - startedAt.getTime(),
        status: isDemo ? "Failed" : "Completed",
        steps,
        result: apiResult,
        error: isDemo ? "Demo mode cannot verify or perform live WhatsApp delivery." : null,
      });
      setNotice({
        type: isDemo || !logSaved ? "error" : "success",
        text: isDemo
          ? `${logSaved ? "Demo-mode response recorded as failed" : "Demo-mode response was simulated"}; no WhatsApp delivery is claimed.`
          : logSaved
            ? "The existing WhatsApp API accepted the send request."
            : "The API accepted the send request, but browser storage could not save the run log.",
      });
    } catch (error) {
      const completedAt = new Date();
      const errorMessage = error instanceof Error ? error.message : "Unexpected WhatsApp API error.";
      steps[0] = { ...steps[0], status: "failed", result: errorMessage };
      const logSaved = recordRun({
        id: runId,
        automationId: automation.id,
        automationName: automation.name,
        trigger: "Manual Run",
        startedAt: startedAt.toISOString(),
        completedAt: completedAt.toISOString(),
        durationMs: completedAt.getTime() - startedAt.getTime(),
        status: "Failed",
        steps,
        result: null,
        error: errorMessage,
      });
      setNotice({
        type: "error",
        text: logSaved ? `Automation failed: ${errorMessage}` : `Automation failed: ${errorMessage}. The run log could not be saved in browser storage.`,
      });
    } finally {
      setRunningId(null);
    }
  };

  const toggleAutomation = (automation: LocalWhatsAppAutomation) => {
    try {
      updateAutomations(automations.map((item) =>
        item.id === automation.id ? { ...item, enabled: !item.enabled } : item
      ));
    } catch (error) {
      setNotice({ type: "error", text: error instanceof Error ? error.message : "Could not save automation state." });
    }
  };

  const deleteAutomation = (automation: LocalWhatsAppAutomation) => {
    try {
      updateAutomations(automations.filter((item) => item.id !== automation.id));
      updateRuns(runs.filter((run) => run.automationId !== automation.id));
      if (editing?.id === automation.id) {
        setEditing(null);
        setDraft(EMPTY_DRAFT);
      }
    } catch (error) {
      setNotice({ type: "error", text: error instanceof Error ? error.message : "Could not delete automation." });
    }
  };

  const editAutomation = (automation: LocalWhatsAppAutomation) => {
    setEditing(automation);
    setDraft({
      name: automation.name,
      keyword: automation.keyword,
      action: automation.action,
      recipientName: automation.recipientName,
      recipientPhone: automation.recipientPhone,
      message: automation.message,
    });
  };

  const runLabel = (run: LocalWhatsAppRun) =>
    run.status === "Partially Completed" ? "Partially completed" : run.status;
  const runVariant = (run: LocalWhatsAppRun) =>
    run.status === "Completed" ? "success" : run.status === "Partially Completed" ? "warning" : "destructive";

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-400">
            <MessageSquare className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold">WhatsApp Automation Center</h2>
            <p className="mt-1 text-xs text-muted-foreground">Manual workflows using the existing WhatsApp AI and messaging services.</p>
          </div>
        </div>
        <Badge variant="outline">Browser storage</Badge>
      </div>

      <div className="flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs leading-relaxed text-amber-900 dark:text-amber-200">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
        <p>
          Only Manual Run is connected. Inbound message and booking triggers are not connected, and no deployment scheduler is configured.
          Builder definitions and execution logs are stored in this browser only; clearing browser storage or using another browser removes them.
          A simulated send is recorded as failed, never as a WhatsApp delivery.
        </p>
      </div>

      {notice && (
        <div role="status" className={`rounded-lg border px-3 py-2 text-xs ${notice.type === "error" ? "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300" : "border-border bg-muted/40"}`}>
          {notice.text}
        </div>
      )}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.3fr)]">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              {editing ? <Save className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              {editing ? "Edit WhatsApp automation" : "Create WhatsApp automation"}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-1">
              <Label htmlFor="wa-auto-name" className="text-xs">Name</Label>
              <Input id="wa-auto-name" value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} placeholder="AI reply for enquiries" className="h-8 text-xs" />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Trigger</Label>
              <div className="flex h-8 items-center gap-2 rounded-md border bg-muted/30 px-3 text-xs">
                <Play className="h-3.5 w-3.5 text-emerald-600" /> Manual Run
              </div>
              <p className="text-[10px] text-muted-foreground">No inbound automation event handler or deployment scheduler is configured in this workspace.</p>
            </div>
            <div className="space-y-1">
              <Label htmlFor="wa-auto-keyword" className="text-xs">Condition: keyword (optional)</Label>
              <Input id="wa-auto-keyword" value={draft.keyword} onChange={(event) => setDraft({ ...draft, keyword: event.target.value })} placeholder="Only run when the message contains..." className="h-8 text-xs" />
            </div>
            <div className="space-y-1">
              <Label htmlFor="wa-auto-action" className="text-xs">Action</Label>
              <select
                id="wa-auto-action"
                value={draft.action}
                onChange={(event) => setDraft({ ...draft, action: event.target.value as WhatsAppAction })}
                className="h-8 w-full rounded-md border border-input bg-background px-2 text-xs"
              >
                <option value="whatsapp_ai_reply">Generate AI reply and send</option>
                <option value="whatsapp_send_message">Send WhatsApp message</option>
              </select>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="wa-auto-recipient" className="text-xs">Customer name (optional)</Label>
                <Input id="wa-auto-recipient" value={draft.recipientName} onChange={(event) => setDraft({ ...draft, recipientName: event.target.value })} className="h-8 text-xs" />
              </div>
              <div className="space-y-1">
                <Label htmlFor="wa-auto-phone" className="text-xs">Customer phone (E.164)</Label>
                <Input id="wa-auto-phone" type="tel" value={draft.recipientPhone} onChange={(event) => setDraft({ ...draft, recipientPhone: event.target.value })} placeholder="+447700900123" className="h-8 text-xs" />
              </div>
            </div>
            <div className="space-y-1">
              <Label htmlFor="wa-auto-message" className="text-xs">{draft.action === "whatsapp_ai_reply" ? "Customer message for AI" : "WhatsApp message"}</Label>
              <Textarea
                id="wa-auto-message"
                rows={4}
                value={draft.message}
                onChange={(event) => setDraft({ ...draft, message: event.target.value })}
                placeholder={draft.action === "whatsapp_ai_reply" ? "Enter the customer enquiry..." : "Enter the message to send..."}
                className="text-xs"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" onClick={saveAutomation} disabled={saving || !storageReady} className="text-xs">
                {editing ? "Save changes" : "Create automation"}
              </Button>
              {editing && <Button size="sm" variant="outline" disabled={!storageReady} onClick={() => { setEditing(null); setDraft(EMPTY_DRAFT); }}>Cancel</Button>}
            </div>
          </CardContent>
        </Card>

        <div className="space-y-3">
          {loading && <Card><CardContent className="p-6 text-xs text-muted-foreground">Loading existing automation data…</CardContent></Card>}
          {!loading && activeAutomations.length === 0 && (
            <Card>
              <CardContent className="flex flex-col items-center py-10 text-center">
                <Bot className="mb-2 h-8 w-8 text-muted-foreground" />
                <p className="text-sm font-semibold">No WhatsApp automations</p>
                <p className="mt-1 text-xs text-muted-foreground">Create a manual workflow that calls the existing AI assistant or message sender.</p>
              </CardContent>
            </Card>
          )}
          {activeAutomations.map((automation) => {
            const automationRuns = runs.filter((run) => run.automationId === automation.id);
            const latestRun = automationRuns[0];
            const successfulRuns = automationRuns.filter((run) => run.status === "Completed").length;
            const failedRuns = automationRuns.filter((run) => run.status === "Failed").length;
            return (
              <Card key={automation.id}>
                <CardHeader className="pb-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <CardTitle className="text-sm">{automation.name}</CardTitle>
                      <p className="mt-1 text-[11px] text-muted-foreground">
                        Manual Run · {automation.action === "whatsapp_ai_reply" ? "AI reply" : "Send message"}
                        {automation.keyword ? ` · keyword: ${automation.keyword}` : ""}
                      </p>
                    </div>
                    <Badge variant={automation.enabled ? "success" : "secondary"}>{automation.enabled ? "Enabled" : "Disabled"}</Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid grid-cols-2 gap-2 text-[11px] sm:grid-cols-4">
                    <div className="rounded-lg bg-muted/40 p-2"><p className="text-muted-foreground">Last run</p><p className="mt-1 font-medium">{automation.lastRunAt ? new Date(automation.lastRunAt).toLocaleString() : "Never"}</p></div>
                    <div className="rounded-lg bg-muted/40 p-2"><p className="text-muted-foreground">Next run</p><p className="mt-1 font-medium">Manual only</p></div>
                    <div className="rounded-lg bg-muted/40 p-2"><p className="text-muted-foreground">Runs</p><p className="mt-1 font-medium">{automationRuns.length}</p></div>
                    <div className="rounded-lg bg-muted/40 p-2"><p className="text-muted-foreground">Completed / failed</p><p className="mt-1 font-medium">{successfulRuns} / {failedRuns}</p></div>
                  </div>
                  {latestRun && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-2 text-xs">
                      <span>{latestRun.error || latestRun.result || `Latest run: ${latestRun.status}`}</span>
                      <Badge variant={runVariant(latestRun)}>{runLabel(latestRun)}</Badge>
                    </div>
                  )}
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" disabled={!storageReady || !automation.enabled || runningId !== null} onClick={() => void runNow(automation)}>
                      <Play className="mr-1.5 h-3.5 w-3.5" /> {runningId === automation.id ? "Running…" : "Run Now"}
                    </Button>
                    <Button size="sm" variant="outline" disabled={!storageReady || runningId !== null} onClick={() => toggleAutomation(automation)}>
                      {automation.enabled ? <ToggleRight className="mr-1.5 h-3.5 w-3.5" /> : <ToggleLeft className="mr-1.5 h-3.5 w-3.5" />}
                      {automation.enabled ? "Disable" : "Enable"}
                    </Button>
                    <Button size="sm" variant="outline" disabled={!storageReady || runningId !== null} onClick={() => editAutomation(automation)}>Edit</Button>
                    <Button size="sm" variant="outline" disabled={!storageReady || runningId !== null} onClick={() => deleteAutomation(automation)}>
                      <Trash2 className="mr-1.5 h-3.5 w-3.5" /> Delete
                    </Button>
                  </div>
                  <details className="rounded-lg border px-3 py-2">
                    <summary className="cursor-pointer list-none text-xs font-semibold">
                      <span className="inline-flex items-center gap-2"><Clock3 className="h-3.5 w-3.5" /> Execution logs ({automationRuns.length})</span>
                    </summary>
                    <div className="mt-3 space-y-2">
                      {automationRuns.length === 0 && <p className="text-xs text-muted-foreground">No runs recorded.</p>}
                      {automationRuns.map((run) => (
                        <div key={run.id} className="space-y-1 rounded-md bg-muted/40 p-2 text-xs">
                          <div className="flex flex-wrap justify-between gap-2">
                            <span>
                              Started {new Date(run.startedAt).toLocaleString()}
                              {" · "}completed {run.completedAt ? new Date(run.completedAt).toLocaleString() : "in progress"}
                              {" · "}{run.durationMs === null ? "in progress" : `${run.durationMs} ms`} · {run.trigger}
                            </span>
                            <Badge variant={runVariant(run)}>{runLabel(run)}</Badge>
                          </div>
                          {run.steps.map((step, index) => (
                            <div key={`${run.id}-${index}`} className="text-muted-foreground">
                              <p>{index + 1}. {step.name} · {step.service} · {step.status}</p>
                              <p>{step.result}</p>
                            </div>
                          ))}
                          {run.error && <p className="text-destructive">Error: {run.error}</p>}
                          <p className="break-all text-[10px] text-muted-foreground">Run ID: {run.id}</p>
                        </div>
                      ))}
                    </div>
                  </details>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}
