namespace backend.Models;

public sealed class FavoriteMovie
{
    public Guid Id { get; set; }
    public Guid UserId { get; set; }
    public string MovieSlug { get; set; } = string.Empty;
    public string? MovieTitle { get; set; }
    public string? PosterUrl { get; set; }
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
    public ApplicationUser User { get; set; } = null!;
}
