import { Component, OnInit, ChangeDetectorRef } from "@angular/core";
import { CommonModule } from "@angular/common";
import { ActivatedRoute, RouterModule } from "@angular/router";
import { FormsModule } from "@angular/forms";

import {
  addLog,
  getLogs,
  getMachines,
  getMetrics,
  Machine,
  MachineLog,
  Metrics,
} from "../api";

@Component({
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  template: `
    <div style="padding:16px; max-width: 980px; margin: 0 auto; font-family: system-ui;">
      <a routerLink="/">← Back</a>

      <h2 style="margin: 12px 0 4px;">Machine {{ machine?.name || ("#" + machineId) }}</h2>
      <div style="opacity:0.75; margin-bottom: 12px;">ID: {{ machineId }}</div>

      <div *ngIf="loading">Loading...</div>
      <div *ngIf="error" style="color:#b00020; white-space:pre-wrap;">{{ error }}</div>

      <div *ngIf="!loading && machine" style="display:flex; gap:16px; flex-wrap:wrap; margin-bottom: 16px;">
        <div style="border:1px solid #ddd; padding:12px; min-width:240px;">
          <div style="opacity:0.7;">Current Status</div>

          <div style="margin:6px 0;">
            <span class="badge" [ngClass]="statusBadgeClass(machine.status)">
              {{ machine.status }}
            </span>
          </div>

          <div style="opacity:0.7;">Last Updated (UTC)</div>
          <div>{{ fmtUtc(machine.lastUpdatedUtc) }}</div>
        </div>

        <div style="border:1px solid #ddd; padding:12px; min-width:260px;" *ngIf="metrics">
          <div style="opacity:0.7;">Last {{ hours }} hours</div>
          <div>Uptime: <b>{{ metrics.uptimePercent.toFixed(2) }}%</b></div>
          <div>Uptime minutes: {{ metrics.uptimeMinutes }}</div>
          <div>Downtime minutes: {{ metrics.downtimeMinutes }}</div>
          <div>Maintenance minutes: {{ metrics.maintenanceMinutes }}</div>
        </div>
      </div>

      <div style="border:1px solid #ddd; padding:12px; margin-bottom: 16px;">
        <h3 style="margin:0 0 8px;">Add Log</h3>
        <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
          <label>Status:</label>
          <select [(ngModel)]="newStatus">
            <option value="RUNNING">RUNNING</option>
            <option value="DOWN">DOWN</option>
            <option value="MAINTENANCE">MAINTENANCE</option>
          </select>

          <button (click)="submitLog()" [disabled]="submitting">
            {{ submitting ? "Submitting..." : "Submit" }}
          </button>

          <span style="opacity:0.7;">(timestamp uses server UTC now)</span>
        </div>
      </div>

      <div style="border:1px solid #ddd; padding:12px;">
        <h3 style="margin:0 0 8px;">Recent Logs</h3>
        <div *ngIf="logs.length === 0" style="opacity:0.7;">No logs.</div>

        <table *ngIf="logs.length" border="1" cellpadding="8" cellspacing="0" style="width:100%;">
          <thead>
            <tr>
              <th style="text-align:left;">Time (UTC)</th>
              <th style="text-align:left;">Status</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let l of logs">
              <td>{{ fmtUtc(l.timestampUtc) }}</td>
              <td>
                <span class="badge" [ngClass]="statusBadgeClass(l.status)">
                  {{ l.status }}
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  `,
})
export class MachineDetailPage implements OnInit {
  machineId = 0;
  hours = 24;

  machine: Machine | null = null;
  metrics: Metrics | null = null;
  logs: MachineLog[] = [];

  newStatus: "RUNNING" | "DOWN" | "MAINTENANCE" = "RUNNING";
  submitting = false;

  loading = true;
  error = "";

  constructor(private route: ActivatedRoute, private cdr: ChangeDetectorRef) {}

  fmtUtc(iso?: string) {
    if (!iso) return "";
    return iso.replace("T", " ").replace("Z", "").split(".")[0];
  }

  normalizeStatus(s?: string) {
    return (s ?? "").trim().toUpperCase();
  }

  statusBadgeClass(status?: string) {
    const s = this.normalizeStatus(status);
    if (s === "DOWN") return "badge-down";
    if (s === "MAINTENANCE") return "badge-maintenance";
    return "badge-running";
  }

  async ngOnInit() {
    this.machineId = Number(this.route.snapshot.paramMap.get("id") || "0");
    await this.refreshAll();
  }

  async refreshAll() {
    this.loading = true;
    this.error = "";
    this.cdr.detectChanges();

    try {
      const machines = await getMachines();
      this.machine = machines.find((m) => m.id === this.machineId) ?? null;

      this.metrics = await getMetrics(this.machineId, this.hours);
      this.logs = await getLogs(this.machineId, 50);

      this.loading = false;
      this.cdr.detectChanges();
    } catch (e: any) {
      this.error = e?.message ?? String(e);
      this.loading = false;
      this.cdr.detectChanges();
    }
  }

  async submitLog() {
    this.submitting = true;
    this.cdr.detectChanges();

    try {
      await addLog(this.machineId, this.newStatus, null);
      await this.refreshAll();
    } catch (e: any) {
      this.error = e?.message ?? String(e);
      this.cdr.detectChanges();
    } finally {
      this.submitting = false;
      this.cdr.detectChanges();
    }
  }
}
