using System.Net.Http.Headers;
using System.Text.Json;
using backend.Models;

namespace backend.Services;

public class UpstreamMovieSource
{
    private readonly HttpClient _httpClient;

    private static readonly string[] CandidateEndpoints =
    [
        "https://phimapi.com/v1/api/danh-sach?page=1",
        "https://phimapi.com/danh-sach/phim-moi-cap-nhat",
        "https://phimapi.com/v1/api/home"
    ];

    public UpstreamMovieSource(HttpClient httpClient)
    {
        _httpClient = httpClient;
        _httpClient.BaseAddress = new Uri("https://phimapi.com");
        _httpClient.DefaultRequestHeaders.Accept.Clear();
        _httpClient.DefaultRequestHeaders.Accept.Add(new MediaTypeWithQualityHeaderValue("application/json"));
    }

    public async Task<List<MovieDto>> GetMoviesAsync()
    {
        foreach (var endpoint in CandidateEndpoints)
        {
            try
            {
                var response = await _httpClient.GetAsync(endpoint);
                if (!response.IsSuccessStatusCode)
                {
                    continue;
                }

                var payload = await response.Content.ReadAsStringAsync();
                var movies = TryExtractMovies(payload);
                if (movies.Count > 0)
                {
                    return movies;
                }
            }
            catch
            {
                // Intentionally ignore and try the next candidate endpoint.
            }
        }

        return GetFallbackMovies();
    }

    private static List<MovieDto> TryExtractMovies(string payload)
    {
        try
        {
            using var document = JsonDocument.Parse(payload);
            var root = document.RootElement;
            var collection = FindMovieCollection(root);

            if (collection is null)
            {
                return new List<MovieDto>();
            }

            var result = new List<MovieDto>();
            foreach (var item in collection.Value.EnumerateArray())
            {
                if (item.ValueKind != JsonValueKind.Object)
                {
                    continue;
                }

                var movie = MapMovie(item);
                if (!string.IsNullOrWhiteSpace(movie.Title))
                {
                    result.Add(movie);
                }
            }

            return result;
        }
        catch
        {
            return new List<MovieDto>();
        }
    }

    private static JsonElement? FindMovieCollection(JsonElement element)
    {
        if (element.ValueKind != JsonValueKind.Object)
        {
            return null;
        }

        foreach (var propertyName in new[] { "items", "data", "movies", "results", "dataList", "itemsList", "film", "list" })
        {
            if (element.TryGetProperty(propertyName, out var candidate))
            {
                if (candidate.ValueKind == JsonValueKind.Array)
                {
                    return candidate;
                }

                if (candidate.ValueKind == JsonValueKind.Object)
                {
                    foreach (var nestedProperty in new[] { "items", "data", "movies", "results", "film", "list" })
                    {
                        if (candidate.TryGetProperty(nestedProperty, out var nested) && nested.ValueKind == JsonValueKind.Array)
                        {
                            return nested;
                        }
                    }
                }
            }
        }

        foreach (var property in element.EnumerateObject())
        {
            if (property.Value.ValueKind == JsonValueKind.Array)
            {
                var sample = property.Value;
                if (sample.GetArrayLength() > 0 && sample[0].ValueKind == JsonValueKind.Object && LooksLikeMovie(sample[0]))
                {
                    return sample;
                }
            }
        }

        return null;
    }

    private static bool LooksLikeMovie(JsonElement item)
    {
        return item.ValueKind == JsonValueKind.Object && (
            item.TryGetProperty("title", out _) ||
            item.TryGetProperty("name", out _) ||
            item.TryGetProperty("slug", out _) ||
            item.TryGetProperty("origin_name", out _) ||
            item.TryGetProperty("poster_url", out _) ||
            item.TryGetProperty("thumb_url", out _));
    }

    private static MovieDto MapMovie(JsonElement item)
    {
        var title = GetString(item, "title", "name", "origin_name")
            ?? "Untitled movie";

        var slug = GetString(item, "slug")
            ?? Slugify(title);

        var id = GetString(item, "_id", "id")
            ?? slug;

        var genre = GetCategoryName(item)
            ?? GetString(item, "genre", "type", "category", "theloai")
            ?? GetArrayString(item, "genres", "categorys", "category")
            ?? "Unknown";

        var year = GetString(item, "year", "publish_year", "release_date")
            ?? GetString(item, "created_at")
            ?? "N/A";

        var rating = GetNestedString(item, "imdb", "vote_average")
            ?? GetString(item, "rating", "score", "vote_average")
            ?? "N/A";

        var length = GetString(item, "time", "duration", "episode_current", "movie_time")
            ?? "N/A";

        var image = GetImageUrl(item)
            ?? "https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?auto=format&fit=crop&w=900&q=80";

        var description = GetString(item, "description", "content", "overview", "summary", "short_description")
            ?? $"A trending movie: {title}.";

        var cast = GetArrayStrings(item, "cast", "actors", "dien_vien");
        var safeCast = cast.Length > 0 ? cast : new[] { "Featured cast" };

        return new MovieDto(
            id,
            title,
            slug,
            genre,
            year,
            rating,
            length,
            image,
            description,
            safeCast);
    }

    private static string? GetString(JsonElement element, params string[] keys)
    {
        foreach (var key in keys)
        {
            if (!element.TryGetProperty(key, out var value))
            {
                continue;
            }

            if (value.ValueKind == JsonValueKind.String)
            {
                var text = value.GetString();
                if (!string.IsNullOrWhiteSpace(text))
                {
                    return text;
                }
            }

            if (value.ValueKind == JsonValueKind.Number)
            {
                return value.ToString();
            }
        }

        return null;
    }

    private static string? GetNestedString(JsonElement element, string containerKey, string nestedKey)
    {
        if (!element.TryGetProperty(containerKey, out var container) || container.ValueKind != JsonValueKind.Object)
        {
            return null;
        }

        if (container.TryGetProperty(nestedKey, out var nestedValue) && nestedValue.ValueKind != JsonValueKind.Null)
        {
            var text = nestedValue.ValueKind == JsonValueKind.String ? nestedValue.GetString() : nestedValue.ToString();
            return string.IsNullOrWhiteSpace(text) ? null : text;
        }

        return null;
    }

    private static string? GetCategoryName(JsonElement element)
    {
        if (element.TryGetProperty("category", out var categoryValue) && categoryValue.ValueKind == JsonValueKind.Array)
        {
            foreach (var item in categoryValue.EnumerateArray())
            {
                if (item.ValueKind == JsonValueKind.Object && item.TryGetProperty("name", out var nameValue))
                {
                    var name = nameValue.GetString();
                    if (!string.IsNullOrWhiteSpace(name))
                    {
                        return name;
                    }
                }
            }
        }

        return null;
    }

    private static string? GetImageUrl(JsonElement element)
    {
        foreach (var key in new[] { "poster_url", "thumb_url", "image", "poster", "thumb" })
        {
            if (!element.TryGetProperty(key, out var value) || value.ValueKind != JsonValueKind.String)
            {
                continue;
            }

            var image = value.GetString();
            if (string.IsNullOrWhiteSpace(image))
            {
                continue;
            }

            if (image.StartsWith("http://", StringComparison.OrdinalIgnoreCase) || image.StartsWith("https://", StringComparison.OrdinalIgnoreCase))
            {
                return image;
            }

            return $"https://phimapi.com/{image.TrimStart('/')}";
        }

        return null;
    }

    private static string GetArrayString(JsonElement element, params string[] keys)
    {
        foreach (var key in keys)
        {
            if (element.TryGetProperty(key, out var value))
            {
                if (value.ValueKind == JsonValueKind.Array)
                {
                    var values = value.EnumerateArray()
                        .Select(item => item.ValueKind == JsonValueKind.String ? item.GetString() : item.TryGetProperty("name", out var nameValue) ? nameValue.GetString() : item.ToString())
                        .Where(item => !string.IsNullOrWhiteSpace(item))
                        .ToArray();

                    if (values.Length > 0)
                    {
                        return string.Join(", ", values);
                    }
                }
            }
        }

        return "Unknown";
    }

    private static string[] GetArrayStrings(JsonElement element, params string[] keys)
    {
        foreach (var key in keys)
        {
            if (element.TryGetProperty(key, out var value) && value.ValueKind == JsonValueKind.Array)
            {
                var values = value.EnumerateArray()
                    .Select(item => item.ValueKind == JsonValueKind.String ? item.GetString() : item.ToString())
                    .Where(item => !string.IsNullOrWhiteSpace(item))
                    .Select(item => item ?? string.Empty)
                    .ToArray();

                if (values.Length > 0)
                {
                    return values;
                }
            }
        }

        return Array.Empty<string>();
    }

    private static string Slugify(string value)
    {
        var slug = value.Trim();
        slug = string.Concat(slug.Select(ch => char.IsLetterOrDigit(ch) ? char.ToLowerInvariant(ch) : '-'));
        slug = slug.Trim('-');
        return string.IsNullOrWhiteSpace(slug) ? "movie" : slug;
    }

    private static List<MovieDto> GetFallbackMovies()
    {
        return
        [
            new MovieDto(
                "the-last-frontier",
                "The Last Frontier",
                "the-last-frontier",
                "Sci-fi",
                "2025",
                "8.9",
                "2h 18m",
                "https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?auto=format&fit=crop&w=900&q=80",
                "A rogue pilot and a disgraced scientist race across a frozen frontier to stop a weapon that can erase entire cities from the map.",
                new[] { "Maya Chen", "Julian Price", "Ava Stone", "Rafael Cruz" }),
            new MovieDto(
                "night-signal",
                "Night Signal",
                "night-signal",
                "Thriller",
                "2024",
                "8.4",
                "1h 52m",
                "https://images.unsplash.com/photo-1513106580091-1d82408b8cd6?auto=format&fit=crop&w=900&q=80",
                "When a citywide signal failure leaves a journalist and a radio host chasing a pattern that predicts disasters before they happen, they uncover a cover-up at the core of the network.",
                new[] { "Leah Brooks", "Ibrahim Shah", "Sofia Neri", "Lucas Hart" }),
            new MovieDto(
                "crimson-echo",
                "Crimson Echo",
                "crimson-echo",
                "Action",
                "2023",
                "9.1",
                "2h 06m",
                "https://images.unsplash.com/photo-1524985069026-dd778a71c7b4?auto=format&fit=crop&w=900&q=80",
                "A retired operative returns to the city he once protected when a violent rebel faction begins stealing memory patterns from the state archive.",
                new[] { "Nina Flores", "Oscar Bell", "Tara Quinn", "Dante Moss" })
        ];
    }
}
