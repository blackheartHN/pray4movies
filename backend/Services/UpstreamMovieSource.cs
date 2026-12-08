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

    public async Task<List<MovieDto>> GetLatestMoviesAsync(int page = 1)
    {
        try
        {
            var endpoint = $"https://phimapi.com/danh-sach/phim-moi-cap-nhat?page={page}";
            var response = await _httpClient.GetAsync(endpoint);
            if (response.IsSuccessStatusCode)
            {
                var payload = await response.Content.ReadAsStringAsync();
                var movies = TryExtractMovies(payload);
                if (movies.Count > 0)
                {
                    return movies;
                }
            }
        }
        catch
        {
            // Return the existing fallback data below if the upstream service is unavailable.
        }

        return [];
    }

    public async Task<List<MovieDto>> GetTrendingMoviesAsync()
    {
        var candidates = await GetLatestMoviesAsync(1);
        var enriched = await Task.WhenAll(candidates.Take(24).Select(async movie =>
        {
            try
            {
                using var response = await _httpClient.GetAsync($"https://phimapi.com/phim/{Uri.EscapeDataString(movie.Slug)}");
                if (!response.IsSuccessStatusCode) return movie;
                using var document = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
                if (!document.RootElement.TryGetProperty("movie", out var detail)
                    || !detail.TryGetProperty("view", out var views)) return movie;
                return movie with { ViewCount = views.ToString() };
            }
            catch
            {
                return movie;
            }
        }));

        return enriched.Where(movie => int.TryParse(movie.ViewCount, out var views) && views > 0)
            .OrderByDescending(movie => int.Parse(movie.ViewCount))
            .Take(10)
            .ToList();
    }

    public async Task<List<CategoryDto>> GetCategoriesAsync()
    {
        try
        {
            using var response = await _httpClient.GetAsync("https://phimapi.com/the-loai");
            if (!response.IsSuccessStatusCode) return [];

            using var document = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
            var root = document.RootElement;
            var items = root;
            if (root.TryGetProperty("data", out var data) && data.ValueKind == JsonValueKind.Object)
                items = data;
            if (items.TryGetProperty("items", out var categoryItems) && categoryItems.ValueKind == JsonValueKind.Array)
            {
                return categoryItems.EnumerateArray()
                    .Where(item => item.ValueKind == JsonValueKind.Object)
                    .Select(item => new CategoryDto(
                        GetString(item, "_id", "id") ?? GetString(item, "slug") ?? string.Empty,
                        GetString(item, "name") ?? string.Empty,
                        GetString(item, "slug") ?? string.Empty))
                    .Where(category => !string.IsNullOrWhiteSpace(category.Name) && !string.IsNullOrWhiteSpace(category.Slug))
                    .ToList();
            }

            return [];
        }
        catch
        {
            return [];
        }
    }

    public async Task<List<CountryDto>> GetCountriesAsync()
    {
        try
        {
            using var response = await _httpClient.GetAsync("https://phimapi.com/quoc-gia");
            if (!response.IsSuccessStatusCode) return [];

            using var document = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
            var root = document.RootElement;
            var items = root;
            if (root.TryGetProperty("data", out var data) && data.ValueKind == JsonValueKind.Object)
                items = data;
            if (items.TryGetProperty("items", out var countryItems) && countryItems.ValueKind == JsonValueKind.Array)
            {
                return countryItems.EnumerateArray()
                    .Where(item => item.ValueKind == JsonValueKind.Object)
                    .Select(item => new CountryDto(
                        GetString(item, "_id", "id") ?? GetString(item, "slug") ?? string.Empty,
                        GetString(item, "name") ?? string.Empty,
                        GetString(item, "slug") ?? string.Empty))
                    .Where(country => !string.IsNullOrWhiteSpace(country.Name) && !string.IsNullOrWhiteSpace(country.Slug))
                    .ToList();
            }

            return [];
        }
        catch
        {
            return [];
        }
    }

    public async Task<MoviePageDto> GetMoviesByCategoryAsync(string slug, int page = 1)
    {
        page = Math.Max(page, 1);
        try
        {
            var safeSlug = Uri.EscapeDataString(slug.Trim());
            using var response = await _httpClient.GetAsync($"https://phimapi.com/v1/api/the-loai/{safeSlug}?page={page}");
            if (response.IsSuccessStatusCode)
            {
                var payload = await response.Content.ReadAsStringAsync();
                return TryExtractMoviePage(payload, page);
            }
        }
        catch
        {
            // Return an empty page when the upstream service is unavailable.
        }

        return new MoviePageDto([], 0, page, 1);
    }

    public async Task<MoviePageDto> GetMoviesByCountryAsync(string slug, int page = 1)
    {
        page = Math.Max(page, 1);
        try
        {
            var safeSlug = Uri.EscapeDataString(slug.Trim());
            using var response = await _httpClient.GetAsync($"https://phimapi.com/v1/api/quoc-gia/{safeSlug}?page={page}");
            if (response.IsSuccessStatusCode)
            {
                var payload = await response.Content.ReadAsStringAsync();
                return TryExtractMoviePage(payload, page);
            }
        }
        catch
        {
            // Return an empty page when the upstream service is unavailable.
        }

        return new MoviePageDto([], 0, page, 1);
    }

    public async Task<MoviePageDto> GetMoviesByTypeAsync(string type, int page = 1)
    {
        page = Math.Max(page, 1);
        if (type is not ("phim-bo" or "phim-le" or "tv-shows" or "hoat-hinh" or "phim-chieu-rap"))
            return new MoviePageDto([], 0, page, 1);

        try
        {
            using var response = await _httpClient.GetAsync($"https://phimapi.com/v1/api/danh-sach/{type}?page={page}");
            if (response.IsSuccessStatusCode)
            {
                var payload = await response.Content.ReadAsStringAsync();
                return TryExtractMoviePage(payload, page);
            }
        }
        catch
        {
            // Return an empty page when the upstream service is unavailable.
        }

        return new MoviePageDto([], 0, page, 1);
    }

    public async Task<MovieDetailDto?> GetMovieDetailAsync(string slug)
    {
        try
        {
            var response = await _httpClient.GetAsync($"https://phimapi.com/phim/{Uri.EscapeDataString(slug)}");
            if (!response.IsSuccessStatusCode)
            {
                return null;
            }

            var payload = await response.Content.ReadAsStringAsync();
            using var document = JsonDocument.Parse(payload);
            var root = document.RootElement;

            if (!root.TryGetProperty("movie", out var movie) || movie.ValueKind != JsonValueKind.Object)
            {
                return null;
            }

            var title = GetString(movie, "name", "title", "origin_name") ?? "Untitled movie";
            var movieSlug = GetString(movie, "slug") ?? slug;
            var id = GetString(movie, "_id", "id") ?? movieSlug;
            var originName = GetString(movie, "origin_name") ?? title;
            var genre = GetCategoryName(movie) ?? GetString(movie, "type") ?? "Unknown";
            var year = GetString(movie, "year") ?? "N/A";
            var rating = GetNestedString(movie, "tmdb", "vote_average")
                ?? GetNestedString(movie, "imdb", "vote_average")
                ?? "N/A";
            var length = GetMovieLength(movie);
            var thumbUrl = GetImageUrl(movie, "backdrop_url", "backdrop", "thumb_url", "image", "thumb", "poster_url", "poster")
                ?? "https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?auto=format&fit=crop&w=1600&q=85";
            var posterUrl = GetString(movie, "poster_url") ?? GetImageUrl(movie) ?? thumbUrl;
            var description = GetString(movie, "content", "description", "overview") ?? title;
            var cast = GetArrayStrings(movie, "actor", "actors", "cast");
            var trailerUrl = GetString(movie, "trailer_url") ?? string.Empty;

            var servers = new List<EpisodeServerDto>();
            if (root.TryGetProperty("episodes", out var episodes) && episodes.ValueKind == JsonValueKind.Array)
            {
                foreach (var server in episodes.EnumerateArray())
                {
                    var serverName = GetString(server, "server_name") ?? "Server";
                    var serverEpisodes = new List<EpisodeDto>();

                    if (server.TryGetProperty("server_data", out var serverData) && serverData.ValueKind == JsonValueKind.Array)
                    {
                        foreach (var episode in serverData.EnumerateArray())
                        {
                            var episodeName = GetString(episode, "name") ?? "Episode";
                            var episodeSlug = GetString(episode, "slug") ?? Slugify(episodeName);
                            var embedUrl = GetString(episode, "link_embed") ?? string.Empty;
                            var streamUrl = GetString(episode, "link_m3u8") ?? string.Empty;

                            if (!string.IsNullOrWhiteSpace(embedUrl) || !string.IsNullOrWhiteSpace(streamUrl))
                            {
                                serverEpisodes.Add(new EpisodeDto(episodeName, episodeSlug, embedUrl, streamUrl));
                            }
                        }
                    }

                    if (serverEpisodes.Count > 0)
                    {
                        servers.Add(new EpisodeServerDto(serverName, serverEpisodes.ToArray()));
                    }
                }
            }

            return new MovieDetailDto(
                id,
                title,
                movieSlug,
                originName,
                genre,
                year,
                rating,
                length,
                thumbUrl,
                posterUrl,
                description,
                cast,
                trailerUrl,
                servers.ToArray(),
                thumbUrl,
                GetNamesFromArray(movie, "country"));
        }
        catch
        {
            return null;
        }
    }

    public async Task<MoviePageDto> SearchMoviesAsync(string keyword, int page = 1, int limit = 24)
    {
        page = Math.Max(page, 1);
        limit = Math.Clamp(limit, 1, 50);

        if (string.IsNullOrWhiteSpace(keyword))
        {
            return new MoviePageDto([], 0, page, 1);
        }

        try
        {
            var encodedKeyword = Uri.EscapeDataString(keyword.Trim());
            var endpoint = $"https://phimapi.com/v1/api/tim-kiem?keyword={encodedKeyword}&page={page}&limit={limit}";
            var response = await _httpClient.GetAsync(endpoint);
            if (!response.IsSuccessStatusCode)
            {
                return new MoviePageDto([], 0, page, 1);
            }

            var payload = await response.Content.ReadAsStringAsync();
            return TryExtractMoviePage(payload, page);
        }
        catch
        {
            return new MoviePageDto([], 0, page, 1);
        }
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

    private static MoviePageDto TryExtractMoviePage(string payload, int requestedPage)
    {
        try
        {
            using var document = JsonDocument.Parse(payload);
            var root = document.RootElement;
            var items = TryExtractMovies(payload).ToArray();
            var pagination = FindPagination(root);
            var totalItems = ReadInt(pagination, "totalItems") ?? items.Length;
            var currentPage = ReadInt(pagination, "currentPage") ?? requestedPage;
            var pageSize = ReadInt(pagination, "totalItemsPerPage") ?? Math.Max(items.Length, 1);
            var totalPages = ReadInt(pagination, "totalPages")
                ?? (int)Math.Ceiling(totalItems / (double)Math.Max(pageSize, 1));

            return new MoviePageDto(items, totalItems, currentPage, Math.Max(totalPages, 1));
        }
        catch
        {
            return new MoviePageDto([], 0, requestedPage, 1);
        }
    }

    private static JsonElement? FindPagination(JsonElement root)
    {
        if (root.TryGetProperty("data", out var data) && data.ValueKind == JsonValueKind.Object
            && data.TryGetProperty("params", out var parameters) && parameters.ValueKind == JsonValueKind.Object
            && parameters.TryGetProperty("pagination", out var nested) && nested.ValueKind == JsonValueKind.Object)
            return nested;

        if (root.TryGetProperty("pagination", out var pagination) && pagination.ValueKind == JsonValueKind.Object)
            return pagination;

        return null;
    }

    private static int? ReadInt(JsonElement? element, string propertyName)
    {
        if (element is null || element.Value.ValueKind != JsonValueKind.Object
            || !element.Value.TryGetProperty(propertyName, out var property)) return null;
        return property.ValueKind == JsonValueKind.Number && property.TryGetInt32(out var number) ? number : null;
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

        var rating = GetNestedString(item, "tmdb", "vote_average")
            ?? GetNestedString(item, "imdb", "vote_average")
            ?? GetString(item, "rating", "score", "vote_average")
            ?? "N/A";

        var length = GetMovieLength(item);

        var image = GetImageUrl(item) ?? string.Empty;
        var backdropUrl = GetImageUrl(item, "backdrop_url", "backdrop", "thumb_url", "image", "thumb", "poster_url", "poster") ?? image;

        var description = GetString(item, "description", "content", "overview", "summary", "short_description")
            ?? string.Empty;

        var cast = GetArrayStrings(item, "cast", "actors", "dien_vien", "actor");
        var safeCast = cast.Length > 0 ? cast : Array.Empty<string>();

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
            safeCast,
            GetString(item, "origin_name") ?? string.Empty,
            backdropUrl,
            GetNestedString(item, "imdb", "vote_average") ?? string.Empty,
            GetNestedString(item, "imdb", "vote_count") ?? string.Empty,
            GetNestedString(item, "tmdb", "vote_average") ?? string.Empty,
            GetNestedString(item, "tmdb", "vote_count") ?? string.Empty,
            GetString(item, "episode_current", "current_episode") ?? string.Empty,
            GetString(item, "view", "views", "view_count") ?? string.Empty,
            GetNamesFromArray(item, "country"));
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

    private static string GetMovieLength(JsonElement item)
    {
        var totalEpisodes = GetString(item, "episode_total", "total_episodes", "episodes_count");
        if (int.TryParse(totalEpisodes, out var episodeCount) && episodeCount > 1)
            return $"{episodeCount} tập";

        var runtime = GetString(item, "time", "duration", "movie_time", "runtime", "episode_length");
        if (!string.IsNullOrWhiteSpace(runtime) && !runtime.Equals("N/A", StringComparison.OrdinalIgnoreCase))
            return runtime;

        var currentEpisode = GetString(item, "episode_current", "current_episode");
        if (!string.IsNullOrWhiteSpace(currentEpisode)
            && !currentEpisode.Equals("Full", StringComparison.OrdinalIgnoreCase)
            && !currentEpisode.Equals("N/A", StringComparison.OrdinalIgnoreCase))
            return currentEpisode;

        return "N/A";
    }

    private static string? GetCategoryName(JsonElement element)
    {
        return GetNamesFromArray(element, "category") is { Length: > 0 } categoryNames
            ? categoryNames
            : null;
    }

    private static string GetNamesFromArray(JsonElement element, string propertyName)
    {
        if (element.TryGetProperty(propertyName, out var values) && values.ValueKind == JsonValueKind.Array)
        {
            var names = values.EnumerateArray()
                .Where(item => item.ValueKind == JsonValueKind.Object
                    && item.TryGetProperty("name", out var nameValue)
                    && nameValue.ValueKind == JsonValueKind.String)
                .Select(item => item.GetProperty("name").GetString())
                .Where(name => !string.IsNullOrWhiteSpace(name))
                .Distinct(StringComparer.OrdinalIgnoreCase);
            return string.Join(", ", names!);
        }

        return string.Empty;
    }

    private static string? GetImageUrl(JsonElement element)
    {
        return GetImageUrl(element, "poster_url", "thumb_url", "image", "poster", "thumb");
    }

    private static string? GetImageUrl(JsonElement element, params string[] keys)
    {
        foreach (var key in keys)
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
