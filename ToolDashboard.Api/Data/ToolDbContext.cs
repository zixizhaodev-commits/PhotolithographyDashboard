using Microsoft.EntityFrameworkCore;
using ToolDashboard.Api.Models;

namespace ToolDashboard.Api.Data;

public class ToolDbContext : DbContext
{
    public ToolDbContext(DbContextOptions<ToolDbContext> options)
        : base(options)
    {
    }

    public DbSet<Machine> Machines => Set<Machine>();
    public DbSet<MachineLog> MachineLogs => Set<MachineLog>();
}
