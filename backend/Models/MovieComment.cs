namespace backend.Models;

public sealed class MovieComment
{
    public Guid Id { get; set; }
    public Guid UserId { get; set; }
    public string MovieSlug { get; set; } = string.Empty;
    public string? MovieTitle { get; set; }
    public Guid? ParentCommentId { get; set; }
    public string Content { get; set; } = string.Empty;
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset? UpdatedAt { get; set; }
    public bool IsDeleted { get; set; }

    public ApplicationUser User { get; set; } = null!;
    public MovieComment? ParentComment { get; set; }
    public ICollection<MovieComment> Replies { get; set; } = new List<MovieComment>();
}
