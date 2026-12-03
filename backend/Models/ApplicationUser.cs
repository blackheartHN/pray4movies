using Microsoft.AspNetCore.Identity;

namespace backend.Models;

public sealed class ApplicationUser : IdentityUser<Guid>
{
    public string DisplayName { get; set; } = string.Empty;
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
    public ICollection<RefreshSession> RefreshSessions { get; set; } = new List<RefreshSession>();
    public ICollection<FavoriteMovie> FavoriteMovies { get; set; } = new List<FavoriteMovie>();
    public ICollection<WatchHistoryEntry> WatchHistoryEntries { get; set; } = new List<WatchHistoryEntry>();
    public ICollection<MovieComment> MovieComments { get; set; } = new List<MovieComment>();
}
