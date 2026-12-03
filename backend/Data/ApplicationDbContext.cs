using backend.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace backend.Data;

public sealed class ApplicationDbContext : IdentityDbContext<ApplicationUser, IdentityRole<Guid>, Guid>
{
    public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options) : base(options) { }

    public DbSet<RefreshSession> RefreshSessions => Set<RefreshSession>();
    public DbSet<FavoriteMovie> FavoriteMovies => Set<FavoriteMovie>();
    public DbSet<WatchHistoryEntry> WatchHistoryEntries => Set<WatchHistoryEntry>();
    public DbSet<MovieComment> MovieComments => Set<MovieComment>();

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);

        builder.Entity<ApplicationUser>(entity =>
        {
            entity.Property(user => user.DisplayName).HasMaxLength(100).IsRequired();
        });

        builder.Entity<RefreshSession>(entity =>
        {
            entity.HasKey(session => session.Id);
            entity.Property(session => session.TokenHash).HasMaxLength(64).IsRequired();
            entity.HasIndex(session => session.TokenHash).IsUnique();
            entity.HasIndex(session => new { session.UserId, session.ExpiresAt });
            entity.HasOne(session => session.User)
                .WithMany(user => user.RefreshSessions)
                .HasForeignKey(session => session.UserId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<FavoriteMovie>(entity =>
        {
            entity.HasKey(favorite => favorite.Id);
            entity.Property(favorite => favorite.MovieSlug).HasMaxLength(300).IsRequired();
            entity.HasIndex(favorite => new { favorite.UserId, favorite.MovieSlug }).IsUnique();
            entity.HasOne(favorite => favorite.User)
                .WithMany(user => user.FavoriteMovies)
                .HasForeignKey(favorite => favorite.UserId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<WatchHistoryEntry>(entity =>
        {
            entity.HasKey(history => history.Id);
            entity.Property(history => history.MovieSlug).HasMaxLength(300).IsRequired();
            entity.HasIndex(history => new { history.UserId, history.MovieSlug }).IsUnique();
            entity.HasIndex(history => new { history.UserId, history.UpdatedAt });
            entity.HasOne(history => history.User)
                .WithMany(user => user.WatchHistoryEntries)
                .HasForeignKey(history => history.UserId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<MovieComment>(entity =>
        {
            entity.HasKey(comment => comment.Id);
            entity.Property(comment => comment.MovieSlug).HasMaxLength(300).IsRequired();
            entity.Property(comment => comment.Content).HasMaxLength(2000).IsRequired();
            entity.HasIndex(comment => new { comment.MovieSlug, comment.CreatedAt });
            entity.HasIndex(comment => new { comment.ParentCommentId, comment.CreatedAt });
            entity.HasIndex(comment => comment.UserId);
            entity.HasOne(comment => comment.User)
                .WithMany(user => user.MovieComments)
                .HasForeignKey(comment => comment.UserId)
                .OnDelete(DeleteBehavior.Cascade);
            entity.HasOne(comment => comment.ParentComment)
                .WithMany(comment => comment.Replies)
                .HasForeignKey(comment => comment.ParentCommentId)
                .OnDelete(DeleteBehavior.Cascade);
        });
    }
}
