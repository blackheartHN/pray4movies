namespace backend.Models;

public sealed record RegisterRequest(string Email, string Password, string DisplayName);
public sealed record LoginRequest(string Email, string Password);
public sealed record RefreshRequest(string RefreshToken);
public sealed record UpdateProfileRequest(string DisplayName);
public sealed record ChangePasswordRequest(string CurrentPassword, string NewPassword);

public sealed record AuthUserDto(Guid Id, string Email, string DisplayName);
public sealed record AuthResponse(AuthUserDto User, string AccessToken, string RefreshToken, DateTimeOffset AccessTokenExpiresAt);

public sealed record FavoriteRequest(string MovieSlug, string? MovieTitle, string? PosterUrl);
public sealed record FavoriteDto(Guid Id, string MovieSlug, string? MovieTitle, string? PosterUrl, DateTimeOffset CreatedAt);

public sealed record WatchHistoryRequest(string MovieSlug, string? MovieTitle, string? PosterUrl, string? EpisodeSlug, string? EpisodeName);
public sealed record WatchHistoryDto(Guid Id, string MovieSlug, string? MovieTitle, string? PosterUrl, string? EpisodeSlug, string? EpisodeName, DateTimeOffset UpdatedAt);
