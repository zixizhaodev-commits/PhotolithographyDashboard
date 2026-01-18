using System.Text.Json.Serialization;

namespace ToolDashboard.Api.Models;

public class MachineLog
{
    public int Id { get; set; }
    public int MachineId { get; set; }
    public string Status { get; set; } = string.Empty;
    public DateTime TimestampUtc { get; set; }

    [JsonIgnore]
    public Machine? Machine { get; set; }
}
