"use client";

import { ArrowLeft, Copy, KeyRound, Plus } from "lucide-react";
import Link from "next/link";
import { Suspense, use, useEffect, useState } from "react";
import { toast } from "sonner";
import { PageHeader, SelectField, Spinner, StatusBadge } from "@/components/shared";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { api, useApi } from "@/lib/api";
import { fmtDate, fmtDateTime, naira } from "@/lib/format";

type Row = { open: boolean; price: string; policy: string; mode: string };

const GENDER_OPTIONS = [
  { value: "inherit", label: "Inherit accommodation default" },
  { value: "mixed", label: "Men & women (separate rooms)" },
  { value: "male_only", label: "Men only" },
  { value: "female_only", label: "Women only" },
];

/** How an event site sells this tier — this is what the sorting-out CRM charges by. */
const PRICING_MODE_OPTIONS = [
  { value: "inherit", label: "Pricing: infer from capacity" },
  { value: "per_person", label: "Pricing: per person" },
  { value: "flat", label: "Pricing: whole unit" },
];

type GeneratedKey = {
  eventId: string;
  eventName: string;
  name: string;
  key: string;
  webhookSecret: string;
  apiBaseUrl: string;
  webhookUrl: string;
};

function copy(text: string) {
  navigator.clipboard.writeText(text).then(() => toast.success("Copied"));
}

function EventIntegration({ id, eventName }: { id: string; eventName: string }) {
  const keys = useApi<any[]>(`admin/events/${id}/api-keys`);
  const [open, setOpen] = useState(false);
  const [webhookUrl, setWebhookUrl] = useState("");
  const [regenerate, setRegenerate] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [generated, setGenerated] = useState<GeneratedKey | null>(null);

  async function generate() {
    setGenerating(true);
    try {
      const res = await api<GeneratedKey>(`admin/events/${id}/api-key`, {
        method: "POST",
        body: { webhookUrl: webhookUrl.trim() || undefined, regenerate },
      });
      setGenerated(res);
      setOpen(false);
      setWebhookUrl("");
      setRegenerate(false);
      keys.reload();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setGenerating(false);
    }
  }

  return (
    <Card className="mb-6">
      <CardContent className="grid gap-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="flex items-center gap-2 font-medium">
              <KeyRound className="size-4" /> Integration API
            </p>
            <p className="text-sm text-muted-foreground">
              Give this key to the registration site (e.g. Sorting Out CRM). It sees only this event&apos;s open
              accommodations and can only book inside the event dates.
            </p>
          </div>
          <Button onClick={() => setOpen(true)} className="w-fit">
            <Plus /> Generate integration API
          </Button>
        </div>

        {keys.data?.length ? (
          <div className="grid gap-1 text-xs text-muted-foreground">
            {keys.data.map((k) => (
              <p key={k._id} className="flex flex-wrap items-center gap-2">
                <code>{k.prefix}…</code>
                {k.active ? "active" : "revoked"} · created {fmtDateTime(k.createdAt)}
                {k.lastUsedAt ? ` · last used ${fmtDateTime(k.lastUsedAt)}` : " · never used"}
                {k.webhookUrl ? ` · webhook ${k.webhookUrl}` : ""}
              </p>
            ))}
          </div>
        ) : null}
      </CardContent>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Generate API for “{eventName}”</DialogTitle>
            <DialogDescription>
              The key and signing secret are shown once. The registration site uses the key in the{" "}
              <code>x-api-key</code> header.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4">
            <div className="grid gap-1.5">
              <Label htmlFor="int-hook">Webhook URL (optional)</Label>
              <Input
                id="int-hook"
                type="url"
                value={webhookUrl}
                onChange={(e) => setWebhookUrl(e.target.value)}
                placeholder="https://sortingout.example.com/api/webhooks/accommodation"
              />
              <p className="text-xs text-muted-foreground">
                We POST signed booking events here. Leave blank to set it later.
              </p>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={regenerate}
                onChange={(e) => setRegenerate(e.target.checked)}
                className="size-4 accent-primary"
              />
              Revoke existing keys for this event first
            </label>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={generate} disabled={generating}>
              {generating && <Spinner />} Generate
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {generated ? (
        <Dialog open={!!generated} onOpenChange={(o) => !o && setGenerated(null)}>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>Copy this now — it won&apos;t be shown again</DialogTitle>
              <DialogDescription>
                Paste these three values into the Sorting Out CRM under Accommodation → LFF Accommodation.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-3 text-sm">
              {[
                { label: "Server URL", value: generated.apiBaseUrl.replace(/\/api\/v1$/, ""), mono: true },
                { label: "API key", value: generated.key, mono: true },
                { label: "Webhook signing secret", value: generated.webhookSecret, mono: true },
                { label: "Event id", value: generated.eventId, mono: true },
              ].map((row) => (
                <div key={row.label} className="grid gap-1">
                  <Label>{row.label}</Label>
                  <div className="flex items-center gap-2">
                    <code className="break-all rounded bg-muted px-2 py-1 text-xs">{row.value}</code>
                    <Button size="icon-sm" variant="outline" onClick={() => copy(row.value)} aria-label="Copy">
                      <Copy />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
            <DialogFooter>
              <Button onClick={() => setGenerated(null)}>I&apos;ve saved them</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      ) : null}
    </Card>
  );
}

function EventConfig({ id }: { id: string }) {
  const ev = useApi<any>(`admin/events/${id}`);
  const accs = useApi<any[]>("admin/accommodations");
  const [rows, setRows] = useState<Record<string, Row>>({});
  const [saving, setSaving] = useState(false);
  const [warnings, setWarnings] = useState<any[]>([]);

  useEffect(() => {
    if (!ev.data || !accs.data) return;
    const next: Record<string, Row> = {};
    for (const a of accs.data) {
      const entry = ev.data.accommodations.find((x: any) => (x.accommodation?._id ?? x.accommodation) === a._id);
      next[a._id] = {
        open: !!entry?.isAvailable,
        price: String(entry?.pricePerDay ?? a.basePricePerDay),
        policy: entry?.genderPolicy ?? "inherit",
        mode: entry?.pricingMode ?? "inherit",
      };
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setRows(next);
  }, [ev.data, accs.data]);

  const set = (accId: string, patch: Partial<Row>) => setRows((r) => ({ ...r, [accId]: { ...r[accId], ...patch } }));
  const setAll = (open: boolean) => setRows((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, { ...v, open }])));

  async function save() {
    setSaving(true);
    try {
      const accommodations = Object.entries(rows).map(([accommodation, r]) => ({
        accommodation,
        isAvailable: r.open,
        pricePerDay: Number(r.price) || 0,
        genderPolicy: r.policy === "inherit" ? null : r.policy,
        pricingMode: r.mode === "inherit" ? null : r.mode,
      }));
      const res = await api<{ warnings: any[] }>(`admin/events/${id}/accommodations`, { method: "PUT", body: { accommodations } });
      setWarnings(res.warnings);
      toast.success("Event availability and prices saved");
      ev.reload();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (ev.loading || accs.loading || !ev.data) return <Skeleton className="h-96" />;
  const openCount = Object.values(rows).filter((r) => r.open).length;

  return (
    <>
      <Link href="/admin/events" className="mb-3 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Events
      </Link>
      <PageHeader
        title={ev.data.name}
        description={`${fmtDate(ev.data.startDate)} – ${fmtDate(ev.data.endDate)} · ${openCount} of ${accs.data?.length ?? 0} accommodations open`}
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => setAll(true)}>
              Open all
            </Button>
            <Button variant="outline" size="sm" onClick={() => setAll(false)}>
              Close all
            </Button>
            <Button onClick={save} disabled={saving}>
              {saving && <Spinner />} Save changes
            </Button>
          </>
        }
      />

      {warnings.length > 0 && (
        <Alert variant="destructive" className="mb-4">
          <AlertTitle>{warnings.length} existing booking(s) fall inside this event on closed accommodations</AlertTitle>
          <AlertDescription>
            {warnings.map((w) => `${w.code} (${w.visitor} · ${w.accommodation})`).join(", ")}. They were not cancelled, so decide how to handle them.
          </AlertDescription>
        </Alert>
      )}

      <p className="mb-3 text-sm text-muted-foreground">Closed accommodations can't be booked on any day of this event. Open ones use the event price below instead of their normal price.</p>

      <EventIntegration id={id} eventName={ev.data.name} />

      <div className="grid gap-3">
        {accs.data?.map((a) => {
          const r = rows[a._id];
          if (!r) return null;
          return (
            <Card key={a._id} className={r.open ? "" : "bg-muted/40"}>
              <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  <Switch checked={r.open} onCheckedChange={(v) => set(a._id, { open: v })} aria-label={`Open ${a.name}`} />
                  <div>
                    <p className="font-medium">
                      {a.name} {a.isLocked && <StatusBadge status="locked" />}
                    </p>
                    <p className="text-xs capitalize text-muted-foreground">
                      {a.type} · normal price {naira(a.basePricePerDay)}/day
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="w-52">
                    <SelectField
                      value={r.policy}
                      onChange={(v) => set(a._id, { policy: v })}
                      options={GENDER_OPTIONS}
                      className="w-52"
                    />
                  </div>
                  <div className="w-52">
                    <SelectField
                      value={r.mode}
                      onChange={(v) => set(a._id, { mode: v })}
                      options={PRICING_MODE_OPTIONS}
                      className="w-52"
                    />
                  </div>
                  <span className="text-sm text-muted-foreground">₦</span>
                  <Input type="number" min={0} className="w-28" disabled={!r.open} value={r.price} onChange={(e) => set(a._id, { price: e.target.value })} />
                  <span className="text-sm text-muted-foreground">/day</span>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </>
  );
}

function WithId({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <EventConfig id={id} />;
}

export default function EventConfigPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<Skeleton className="h-96" />}>
      <WithId params={params} />
    </Suspense>
  );
}
