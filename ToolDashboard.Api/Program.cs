using Microsoft.EntityFrameworkCore;
using ToolDashboard.Api.Data;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers();

builder.Services.AddDbContext<ToolDbContext>(options =>
    options.UseSqlite("Data Source=tools.db"));

// Swagger + Minimal API (most stable setup)
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

// CORS (reserved for Angular on port 4200)
builder.Services.AddCors(options =>
{
    options.AddPolicy("DevCors", p =>
        p.WithOrigins("http://localhost:4200")
         .AllowAnyHeader()
         .AllowAnyMethod());
});

var app = builder.Build();

app.UseCors("DevCors");

// Disable HTTPS redirection for now to avoid warnings
// app.UseHttpsRedirection();

// Always enable Swagger (convenient for demos)
app.UseSwagger();
app.UseSwaggerUI(c =>
{
    c.RoutePrefix = "swagger";
});

app.UseAuthorization();
app.MapControllers();

// Always-available routes
app.MapGet("/ping", () => "pong");
app.MapGet("/health", () => Results.Ok(new { status = "ok", time = DateTime.UtcNow }));

app.Run();
