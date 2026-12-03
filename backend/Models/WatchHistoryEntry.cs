namespace backend.Models;

public sealed class WatchHistoryEntry
{
    public Guid Id { get; set; }
    public Guid UserId { get; set; }
    public string MovieSlug { get; set; } = string.Empty;
    public string? MovieTitle { get; set; }
    public string? PosterUrl { get; set; }
    public string? EpisodeSlug { get; set; }
    public string? EpisodeName { get; set; }
    public DateTimeOffset UpdatedAt { get; set; } = DateTimeOffset.UtcNow;
    public ApplicationUser User { get; set; } = null!;
}
