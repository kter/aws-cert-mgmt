output "api_url" {
  description = "API URL (custom domain)"
  value       = "https://${local.current_env.api_domain_name}"
}

output "website_url" {
  description = "Website URL"
  value       = "https://${local.current_env.domain_name}"
}

output "frontend_bucket_name" {
  description = "Frontend S3 bucket name"
  value       = aws_s3_bucket.frontend.id
}

output "cloudfront_distribution_id" {
  description = "CloudFront distribution ID"
  value       = aws_cloudfront_distribution.main.id
}

output "environment" {
  description = "Current environment"
  value       = terraform.workspace
}
