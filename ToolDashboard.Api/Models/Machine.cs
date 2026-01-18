using System.Text.Json.Serialization;

namespace ToolDashboard.Api.Models;

public class Machine
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Status { get; set; } = "RUNNING";
    public DateTime LastUpdatedUtc { get; set; } = DateTime.UtcNow;

    [JsonIgnore]
    public ICollection<MachineLog> Logs { get; set; } = new List<MachineLog>();
}
