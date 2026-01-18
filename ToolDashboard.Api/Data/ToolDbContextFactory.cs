using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace ToolDashboard.Api.Data;

public class ToolDbContextFactory : IDesignTimeDbContextFactory<ToolDbContext>
{
    public ToolDbContext CreateDbContext(string[] args)
    {
        var optionsBuilder = new DbContextOptionsBuilder<ToolDbContext>();
        optionsBuilder.UseSqlite("Data Source=tools.db");

        return new ToolDbContext(optionsBuilder.Options);
    }
}
