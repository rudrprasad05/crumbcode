using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace CrumbCodeBackend.Data
{
    /// <summary>
    /// Used only by `dotnet ef` so migrations can be added without a running database.
    /// Runtime uses AddDatabaseContext (ServerVersion.AutoDetect against the real server).
    /// </summary>
    public class DesignTimeDbContextFactory : IDesignTimeDbContextFactory<ApplicationDbContext>
    {
        public ApplicationDbContext CreateDbContext(string[] args)
        {
            var conn = Environment.GetEnvironmentVariable("ConnectionStrings__DefaultConnection")
                       ?? "server=localhost;port=3306;database=crumbcode;user=root;password=design-time";
            var options = new DbContextOptionsBuilder<ApplicationDbContext>()
                .UseMySql(conn, new MySqlServerVersion(new Version(8, 0, 36)))
                .Options;
            return new ApplicationDbContext(options);
        }
    }
}
