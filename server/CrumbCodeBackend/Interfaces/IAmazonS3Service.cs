using Amazon.S3.Model;

namespace CrumbCodeBackend.Interfaces
{
    public interface IAmazonS3Service
    {
        /// <summary>Uploads and returns the full object key (folder/guid.ext).</summary>
        Task<string> UploadFileAsync(IFormFile file, string contentType, string extension);
        Task<GetObjectResponse?> GetObjectAsync(string objKey);
        /// <summary>Deletes by full object key. Returns false on failure instead of throwing.</summary>
        Task<bool> DeleteFileAsync(string objectKey);
        Task<string> GetImageSignedUrl(string key);
    }
}
