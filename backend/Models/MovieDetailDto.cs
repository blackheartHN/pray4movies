namespace backend.Models;

public sealed record EpisodeDto(
    string Name,
    string Slug,
    string EmbedUrl,
    string StreamUrl);

public sealed record EpisodeServerDto(
    string Name,
    EpisodeDto[] Episodes);

public sealed record MovieDetailDto(
    string Id,
    string Title,
    string Slug,
    string OriginName,
    string Genre,
    string Year,
    string Rating,
    string Length,
    string Image,
    string PosterUrl,
    string Description,
    string[] Cast,
    string TrailerUrl,
    EpisodeServerDto[] Servers,
    string BackdropUrl = "",
    string Country = "");
