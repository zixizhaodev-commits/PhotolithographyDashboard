using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ToolDashboard.Api.Data;
using ToolDashboard.Api.Models;

namespace ToolDashboard.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class MachinesController : ControllerBase
{
    private readonly ToolDbContext _db;

    public MachinesController(ToolDbContext db) => _db = db;

    // GET /api/machines
    [HttpGet]
    public async Task<ActionResult<List<Machine>>> GetMachines()
    {
        var machines = await _db.Machines
            .AsNoTracking()
            .OrderBy(m => m.Id)
            .ToListAsync();

        return Ok(machines);
    }

    // POST /api/machines
    [HttpPost]
    public async Task<ActionResult<Machine>> CreateMachine([FromBody] CreateMachineRequest req)
    {
        if (string.IsNullOrWhiteSpace(req.Name))
            return BadRequest("Name is required.");

        var status = string.IsNullOrWhiteSpace(req.InitialStatus)
            ? "RUNNING"
            : req.InitialStatus.Trim().ToUpperInvariant();

        if (status is not ("RUNNING" or "DOWN" or "MAINTENANCE"))
            return BadRequest("InitialStatus must be RUNNING, DOWN, or MAINTENANCE.");

        var machine = new Machine
        {
            Name = req.Name.Trim(),
            Status = status,
            LastUpdatedUtc = DateTime.UtcNow
        };

        _db.Machines.Add(machine);
        await _db.SaveChangesAsync();

        return CreatedAtAction(nameof(GetMachineById), new { id = machine.Id }, machine);
    }

    // GET /api/machines/{id}
    [HttpGet("{id:int}")]
    public async Task<ActionResult<Machine>> GetMachineById(int id)
    {
        var machine = await _db.Machines.AsNoTracking().FirstOrDefaultAsync(m => m.Id == id);
        return machine is null ? NotFound() : Ok(machine);
    }

    // DELETE /api/machines/{id}
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> DeleteMachine(int id)
    {
        var machine = await _db.Machines.FirstOrDefaultAsync(m => m.Id == id);
        if (machine is null) return NotFound($"Machine {id} not found.");

        var logs = _db.MachineLogs.Where(l => l.MachineId == id);
        _db.MachineLogs.RemoveRange(logs);
        _db.Machines.Remove(machine);

        await _db.SaveChangesAsync();
        return NoContent();
    }

    // POST /api/machines/{id}/logs
    [HttpPost("{id:int}/logs")]
    public async Task<ActionResult<MachineLog>> AddLog(int id, [FromBody] AddLogRequest req)
    {
        var machine = await _db.Machines.FirstOrDefaultAsync(m => m.Id == id);
        if (machine is null) return NotFound($"Machine {id} not found.");

        var status = (req.Status ?? "").Trim().ToUpperInvariant();
        if (status is not ("RUNNING" or "DOWN" or "MAINTENANCE"))
            return BadRequest("Status must be RUNNING, DOWN, or MAINTENANCE.");

        var timestamp = req.TimestampUtc ?? DateTime.UtcNow;

        var log = new MachineLog
        {
            MachineId = id,
            Status = status,
            TimestampUtc = timestamp
        };

        machine.Status = status;
        machine.LastUpdatedUtc = timestamp;

        _db.MachineLogs.Add(log);
        await _db.SaveChangesAsync();

        return Ok(log);
    }

    // GET /api/machines/{id}/logs?limit=50
    [HttpGet("{id:int}/logs")]
    public async Task<ActionResult<List<MachineLog>>> GetLogs(int id, [FromQuery] int limit = 50)
    {
        if (limit < 1) limit = 1;
        if (limit > 200) limit = 200;

        var exists = await _db.Machines.AsNoTracking().AnyAsync(m => m.Id == id);
        if (!exists) return NotFound($"Machine {id} not found.");

        var logs = await _db.MachineLogs
            .AsNoTracking()
            .Where(l => l.MachineId == id)
            .OrderByDescending(l => l.TimestampUtc)
            .Take(limit)
            .ToListAsync();

        return Ok(logs);
    }

    // GET /api/machines/{id}/metrics?hours=24
    [HttpGet("{id:int}/metrics")]
    public async Task<ActionResult<MetricsResponse>> GetMetrics(int id, [FromQuery] int hours = 24)
    {
        if (hours < 1) hours = 1;
        if (hours > 168) hours = 168;

        var windowEnd = DateTime.UtcNow;
        var windowStart = windowEnd.AddHours(-hours);

        var machine = await _db.Machines.AsNoTracking().FirstOrDefaultAsync(m => m.Id == id);
        if (machine is null) return NotFound($"Machine {id} not found.");

        var logsInWindow = await _db.MachineLogs
            .AsNoTracking()
            .Where(l => l.MachineId == id && l.TimestampUtc >= windowStart && l.TimestampUtc <= windowEnd)
            .OrderBy(l => l.TimestampUtc)
            .ToListAsync();

        var prevLog = await _db.MachineLogs
            .AsNoTracking()
            .Where(l => l.MachineId == id && l.TimestampUtc < windowStart)
            .OrderByDescending(l => l.TimestampUtc)
            .FirstOrDefaultAsync();

        var currentStatus = (prevLog?.Status ?? machine.Status ?? "RUNNING").Trim().ToUpperInvariant();

        static double Minutes(DateTime a, DateTime b) => (b - a).TotalMinutes;

        double runningMin = 0, downMin = 0, maintMin = 0;
        var cursor = windowStart;

        foreach (var log in logsInWindow)
        {
            var t = log.TimestampUtc;
            if (t < cursor) continue;
            if (t > windowEnd) break;

            Accumulate(currentStatus, Minutes(cursor, t), ref runningMin, ref downMin, ref maintMin);
            currentStatus = (log.Status ?? "").Trim().ToUpperInvariant();
            cursor = t;
        }

        Accumulate(currentStatus, Minutes(cursor, windowEnd), ref runningMin, ref downMin, ref maintMin);

        var totalMin = runningMin + downMin + maintMin;
        var uptimePct = totalMin <= 0 ? 0 : (runningMin / totalMin) * 100.0;

        return Ok(new MetricsResponse(
            id,
            windowStart,
            windowEnd,
            Math.Round(runningMin, 2),
            Math.Round(downMin, 2),
            Math.Round(maintMin, 2),
            Math.Round(uptimePct, 2)
        ));

        static void Accumulate(string status, double minutes, ref double running, ref double down, ref double maint)
        {
            if (minutes <= 0) return;

            status = (status ?? "").Trim().ToUpperInvariant();
            if (status == "DOWN") down += minutes;
            else if (status == "MAINTENANCE") maint += minutes;
            else running += minutes;
        }
    }

    public record CreateMachineRequest(string Name, string? InitialStatus);
    public record AddLogRequest(string Status, DateTime? TimestampUtc);

    public record MetricsResponse(
        int MachineId,
        DateTime WindowStartUtc,
        DateTime WindowEndUtc,
        double UptimeMinutes,
        double DowntimeMinutes,
        double MaintenanceMinutes,
        double UptimePercent
    );
}
