using Amazon;
using Amazon.Runtime;
using Amazon.S3;

namespace CrumbCodeBackend.Service
{
    public static class S3ClientFactory
    {
        /// <param name="forPublicUrls">
        /// Client used only to presign URLs the browser will open. When AWS_S3:PublicServiceURL is set
        /// (e.g. MinIO reachable as localhost:9000 from the browser but minio:9000 from the API) it is used instead of ServiceURL.
        /// </param>
        public static IAmazonS3 Create(IConfigurationSection cfg, bool forPublicUrls)
        {
            var region = RegionEndpoint.GetBySystemName(cfg["Region"] ?? "us-east-1");
            var s3 = new AmazonS3Config();

            var serviceUrl = forPublicUrls && !string.IsNullOrWhiteSpace(cfg["PublicServiceURL"])
                ? cfg["PublicServiceURL"]
                : cfg["ServiceURL"];

            // A *.amazonaws.com ServiceURL is a leftover of the old path-style workaround; real AWS
            // is addressed by region so presigned URLs come out as bucket.s3.region.amazonaws.com.
            var isAws = string.IsNullOrWhiteSpace(serviceUrl) ||
                        serviceUrl.Contains("amazonaws.com", StringComparison.OrdinalIgnoreCase);

            if (isAws)
            {
                s3.RegionEndpoint = region;
            }
            else
            {
                s3.ServiceURL = serviceUrl;
                s3.ForcePathStyle = true;
                s3.AuthenticationRegion = region.SystemName;
            }

            var access = cfg["AccessKey"];
            var secret = cfg["SecretKey"];
            return string.IsNullOrWhiteSpace(access) || string.IsNullOrWhiteSpace(secret)
                ? new AmazonS3Client(s3)                       // default chain: instance role, env, profile
                : new AmazonS3Client(new BasicAWSCredentials(access, secret), s3);
        }
    }
}
