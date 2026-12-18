using Amazon.S3;
using Amazon.S3.Model;
using CrumbCodeBackend.Interfaces;

namespace CrumbCodeBackend.Service
{
    public class AmazonS3Service : IAmazonS3Service
    {
        private readonly IAmazonS3 _s3;
        private readonly IAmazonS3 _presigner;
        private readonly string _bucket;
        private readonly string _folder;
        private readonly ILogger<AmazonS3Service> _logger;

        public AmazonS3Service(IAmazonS3 s3, IAmazonS3 presigner, IConfiguration configuration, ILogger<AmazonS3Service> logger)
        {
            _s3 = s3;
            _presigner = presigner;
            _logger = logger;
            var aws = configuration.GetSection("AWS_S3");
            _bucket = aws["BucketName"] ?? throw new InvalidOperationException("AWS_S3:BucketName missing");
            _folder = (aws["FolderName"] ?? throw new InvalidOperationException("AWS_S3:FolderName missing")).Trim('/');
        }

        public async Task<string> UploadFileAsync(IFormFile file, string contentType, string extension)
        {
            var key = $"{_folder}/{Guid.NewGuid()}{extension}";
            await using var stream = file.OpenReadStream();
            await _s3.PutObjectAsync(new PutObjectRequest
            {
                BucketName = _bucket,
                Key = key,
                InputStream = stream,
                ContentType = contentType,
                // Do not trust bytes to be inert: browsers must treat these as plain images.
                Headers = { ["x-amz-meta-original-name"] = Uri.EscapeDataString(Path.GetFileName(file.FileName)) },
                AutoCloseStream = false,
            });
            return key;
        }

        public Task<string> GetImageSignedUrl(string key)
        {
            if (string.IsNullOrWhiteSpace(key)) return Task.FromResult(string.Empty);
            var url = _presigner.GetPreSignedURL(new GetPreSignedUrlRequest
            {
                BucketName = _bucket,
                Key = key,
                Verb = HttpVerb.GET,
                // Presigning defaults to https; S3-compatible dev stores on plain http need http URLs.
                Protocol = _presigner.Config.ServiceURL?.StartsWith("http://", StringComparison.OrdinalIgnoreCase) == true
                    ? Protocol.HTTP : Protocol.HTTPS,
                Expires = DateTime.UtcNow.AddHours(1)
            });
            return Task.FromResult(url);
        }

        public async Task<GetObjectResponse?> GetObjectAsync(string objKey)
        {
            try
            {
                return await _s3.GetObjectAsync(new GetObjectRequest { BucketName = _bucket, Key = objKey });
            }
            catch (AmazonS3Exception ex)
            {
                _logger.LogWarning(ex, "S3 get failed for {Key}", objKey);
                return null;
            }
        }

        public async Task<bool> DeleteFileAsync(string objectKey)
        {
            if (string.IsNullOrWhiteSpace(objectKey)) return false;
            try
            {
                await _s3.DeleteObjectAsync(new DeleteObjectRequest { BucketName = _bucket, Key = objectKey });
                return true;
            }
            catch (AmazonS3Exception ex)
            {
                _logger.LogWarning(ex, "S3 delete failed for {Key}", objectKey);
                return false;
            }
        }
    }
}
