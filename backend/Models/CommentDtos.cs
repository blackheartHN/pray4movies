namespace backend.Models;

public sealed record CreateCommentRequest(string Content, string? MovieTitle, Guid? ParentCommentId);
public sealed record UpdateCommentRequest(string Content);

public sealed record CommentDto(
    Guid Id,
    Guid UserId,
    string UserName,
    string MovieSlug,
    string? MovieTitle,
    Guid? ParentCommentId,
    string Content,
    DateTimeOffset CreatedAt,
    DateTimeOffset? UpdatedAt,
    bool IsDeleted,
    bool IsOwner,
    int ReplyCount);

public sealed record PagedCommentsDto(List<CommentDto> Items, int Page, int PageSize, int TotalItems, int TotalPages);
