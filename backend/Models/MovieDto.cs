namespace backend.Models;

public record MovieDto(
    string Id,
    string Title,
    string Slug,
    string Genre,
    string Year,
    string Rating,
    string Length,
    string Image,
    string Description,
    string[] Cast,
    string OriginName = "",
    string BackdropUrl = "",
    string ImdbRating = "",
    string ImdbVoteCount = "",
    string TmdbRating = "",
    string TmdbVoteCount = "",
    string EpisodeCurrent = "",
    string ViewCount = "",
    string Country = "");
