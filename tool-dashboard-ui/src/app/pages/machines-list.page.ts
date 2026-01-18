import { Component, OnInit, ChangeDetectorRef } from "@angular/core";
import { CommonModule } from "@angular/common";
import { RouterModule } from "@angular/router";
import { getMachines, getMetrics, Machine } from "../api";

@Component({
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div style="padding:16px; max-width: 980px; margin: 0 auto; font-family: system-ui;">
      <h2 style="margin-bottom: 4px;">Photolithography Tool Dashboard</h2>
      <div style="opacity:0.7; margin-bottom: 16px;">Backend: http://localhost:5236</div>

      <div *ngIf="loading">Loading...</div>
      <div *ngIf="error" style="color:#b00020; white-space:pre-wrap;">{{ error }}</div>

      <table *ngIf="!loading && machines.length" border="1" cellpadding="10" cellspacing="0" style="width:100%;">
        <thead>
          <tr>
            <th style="text-align:left;">ID</th>
            <th style="text-align:left;">Name</th>
            <th style="text-align:left;">Status</th>
            <th style="text-align:left;">Last Updated (UTC)</th>
            <th style="text-align:left;">Uptime (24h)</th>
          </tr>
        </thead>

        <tbody>
          <tr *ngFor="let m of machines">
            <td>{{ m.id }}</td>
            <td>
              <a [routerLink]="['/machines', m.id]">{{ m.name }}</a>
            </td>

            <td>
              <span class="badge" [ngClass]="statusBadgeClass(m.status)">
                {{ m.status }}
              </span>
            </td>

            <td>{{ fmtUtc(m.lastUpdatedUtc) }}</td>

            <td>{{ uptimeById[m.id] || "..." }}</td>
          </tr>
        </tbody>
      </table>

      <div *ngIf="!loading && !machines.length" style="opacity:0.8;">
        No machines yet. Create some via Swagger: POST /api/Machines
      </div>
    </div>
  `,
})
export class MachinesListPage implements OnInit {
  machines: Machine[] = [];
  uptimeById: Record<number, string> = {};
  loading = true;
  error = "";

  constructor(private cdr: ChangeDetectorRef) {}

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
    return "badge-running"; // default RUNNING
  }

  async ngOnInit() {
    this.loading = true;
    this.error = "";

    try {
      this.machines = await getMachines();
      this.loading = false;
      this.cdr.detectChanges();

      await Promise.all(
        this.machines.map(async (m) => {
          try {
            const metrics = await getMetrics(m.id, 24);
            this.uptimeById[m.id] = `${metrics.uptimePercent.toFixed(2)}%`;
          } catch {
            this.uptimeById[m.id] = "ERR";
          }
        })
      );

      this.cdr.detectChanges();
    } catch (e: any) {
      this.error = e?.message ?? String(e);
      this.loading = false;
      this.cdr.detectChanges();
    }
  }
}
