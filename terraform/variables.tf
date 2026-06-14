variable "aws_region" {
  description = "AWS region"
  type        = string
  default     = "ap-northeast-1"
}

variable "project_name" {
  description = "Project name used for resource naming"
  type        = string
  default     = "aws-cert-mgmt"
}

variable "cache_max_age_seconds" {
  description = "Cache-Control max-age the API sets on certification responses"
  type        = number
  default     = 300
}

# Environment-specific configuration.
locals {
  env_config = {
    dev = {
      domain_name      = "aws-cert-mgmt.dev.devtools.site"
      api_domain_name  = "api.aws-cert-mgmt.dev.devtools.site"
      hosted_zone_name = "dev.devtools.site"
    }
    prd = {
      domain_name      = "aws-cert-mgmt.devtools.site"
      api_domain_name  = "api.aws-cert-mgmt.devtools.site"
      hosted_zone_name = "devtools.site"
    }
  }

  # Fall back to dev so `terraform validate` works in the default workspace.
  current_env = lookup(local.env_config, terraform.workspace, local.env_config["dev"])

  cors_origins = join(",", concat(
    ["https://${local.current_env.domain_name}"],
    terraform.workspace == "dev" ? ["http://localhost:3000"] : [],
  ))
}
