# Static SPA hosting: private S3 + CloudFront (OAC) + ACM (us-east-1) + Route53.
# www is 301-redirected to the apex by a CloudFront Function. SPA deep links are
# served index.html (403/404 -> 200 /index.html).
terraform {
  required_providers {
    aws = {
      source                = "hashicorp/aws"
      configuration_aliases = [aws.us_east_1]
    }
  }
}

locals {
  name = "${var.project}-${var.environment}-site"
  apex = var.domain_name
  # One or two apex domains (primary + optional secondary market).
  domains = var.secondary_domain == "" ? [var.domain_name] : [var.domain_name, var.secondary_domain]
  # Every hostname the distribution serves: apex + www for each domain.
  all_names = flatten([for d in local.domains : [d, "www.${d}"]])
  aliases   = local.all_names
}

# Hosted zone per apex domain (each domain has its own zone in Route53).
data "aws_route53_zone" "z" {
  for_each     = toset(local.domains)
  name         = "${each.value}."
  private_zone = false
}

# Pick the apex whose zone a given hostname belongs to (suffix match).
locals {
  zone_domain_for = { for n in local.all_names : n => [for d in local.domains : d if endswith(n, d)][0] }
}

# --- S3 bucket (private; only CloudFront reads it via OAC) ---
resource "aws_s3_bucket" "site" {
  bucket = local.name
}

resource "aws_s3_bucket_public_access_block" "site" {
  bucket                  = aws_s3_bucket.site.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_s3_bucket_ownership_controls" "site" {
  bucket = aws_s3_bucket.site.id
  rule { object_ownership = "BucketOwnerEnforced" }
}

resource "aws_s3_bucket_server_side_encryption_configuration" "site" {
  bucket = aws_s3_bucket.site.id
  rule {
    apply_server_side_encryption_by_default { sse_algorithm = "AES256" }
  }
}

# --- ACM certificate (must be in us-east-1 for CloudFront) ---
resource "aws_acm_certificate" "cert" {
  provider                  = aws.us_east_1
  domain_name               = local.apex
  subject_alternative_names = [for n in local.all_names : n if n != local.apex]
  validation_method         = "DNS"

  lifecycle { create_before_destroy = true }
}

resource "aws_route53_record" "cert_validation" {
  for_each = {
    for dvo in aws_acm_certificate.cert.domain_validation_options : dvo.domain_name => {
      name   = dvo.resource_record_name
      type   = dvo.resource_record_type
      record = dvo.resource_record_value
      # Validation record goes in the zone of the domain it validates.
      zone = [for d in local.domains : d if endswith(dvo.domain_name, d)][0]
    }
  }
  zone_id         = data.aws_route53_zone.z[each.value.zone].zone_id
  name            = each.value.name
  type            = each.value.type
  records         = [each.value.record]
  ttl             = 300
  allow_overwrite = true
}

resource "aws_acm_certificate_validation" "cert" {
  provider                = aws.us_east_1
  certificate_arn         = aws_acm_certificate.cert.arn
  validation_record_fqdns = [for r in aws_route53_record.cert_validation : r.fqdn]
}

# --- CloudFront access to S3 via Origin Access Control ---
resource "aws_cloudfront_origin_access_control" "oac" {
  name                              = local.name
  origin_access_control_origin_type = "s3"
  signing_behavior                  = "always"
  signing_protocol                  = "sigv4"
}

resource "aws_cloudfront_function" "redirect" {
  name    = "${local.name}-www-redirect"
  runtime = "cloudfront-js-2.0"
  comment = "301 www -> apex"
  publish = true
  code    = file("${path.module}/redirect.js")
}

# --- Security response headers (HSTS, CSP, anti-clickjacking, etc.) ---
resource "aws_cloudfront_response_headers_policy" "security" {
  name = "${local.name}-security-headers"

  security_headers_config {
    strict_transport_security {
      access_control_max_age_sec = 31536000
      include_subdomains         = true
      preload                    = true
      override                   = true
    }
    content_type_options { override = true }
    frame_options {
      frame_option = "DENY"
      override     = true
    }
    referrer_policy {
      referrer_policy = "strict-origin-when-cross-origin"
      override        = true
    }
    content_security_policy {
      override = true
      # SPA served from this origin; calls API Gateway + Cognito + S3 (all *.amazonaws.com),
      # fonts from Google. Tighten connect-src to the exact hosts once they're stable.
      content_security_policy = join("; ", [
        "default-src 'self'",
        "script-src 'self'",
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
        "font-src 'self' data: https://fonts.gstatic.com",
        "img-src 'self' data: blob: https://*.amazonaws.com https://*.tile.openstreetmap.org https://tile.openstreetmap.org https://images.unsplash.com https://img.youtube.com https://i.ytimg.com",
        "connect-src 'self' https://*.amazonaws.com",
        "frame-src https://www.youtube-nocookie.com https://www.youtube.com",
        "object-src 'none'",
        "base-uri 'self'",
        "frame-ancestors 'none'",
      ])
    }
  }

  custom_headers_config {
    items {
      header   = "Permissions-Policy"
      value    = "geolocation=(), microphone=(), camera=()"
      override = true
    }
  }
}

resource "aws_cloudfront_distribution" "site" {
  enabled             = true
  is_ipv6_enabled     = true
  default_root_object = "index.html"
  aliases             = local.aliases
  price_class         = "PriceClass_100" # North America + Europe (cheapest)
  comment             = local.name

  origin {
    domain_name              = aws_s3_bucket.site.bucket_regional_domain_name
    origin_id                = "s3"
    origin_access_control_id = aws_cloudfront_origin_access_control.oac.id
  }

  default_cache_behavior {
    target_origin_id           = "s3"
    viewer_protocol_policy     = "redirect-to-https"
    allowed_methods            = ["GET", "HEAD", "OPTIONS"]
    cached_methods             = ["GET", "HEAD"]
    compress                   = true
    cache_policy_id            = "658327ea-f89d-4fab-a63d-7e88639e58f6" # Managed-CachingOptimized
    response_headers_policy_id = aws_cloudfront_response_headers_policy.security.id

    function_association {
      event_type   = "viewer-request"
      function_arn = aws_cloudfront_function.redirect.arn
    }
  }

  # SPA client-side routing: serve index.html for unknown paths.
  custom_error_response {
    error_code            = 403
    response_code         = 200
    response_page_path    = "/index.html"
    error_caching_min_ttl = 0
  }
  custom_error_response {
    error_code            = 404
    response_code         = 200
    response_page_path    = "/index.html"
    error_caching_min_ttl = 0
  }

  viewer_certificate {
    acm_certificate_arn      = aws_acm_certificate_validation.cert.certificate_arn
    ssl_support_method       = "sni-only"
    minimum_protocol_version = "TLSv1.2_2021"
  }

  restrictions {
    geo_restriction { restriction_type = "none" }
  }
}

# --- S3 policy: only this CloudFront distribution may read objects ---
data "aws_iam_policy_document" "s3" {
  statement {
    actions   = ["s3:GetObject"]
    resources = ["${aws_s3_bucket.site.arn}/*"]
    principals {
      type        = "Service"
      identifiers = ["cloudfront.amazonaws.com"]
    }
    condition {
      test     = "StringEquals"
      variable = "AWS:SourceArn"
      values   = [aws_cloudfront_distribution.site.arn]
    }
  }
}

resource "aws_s3_bucket_policy" "site" {
  bucket = aws_s3_bucket.site.id
  policy = data.aws_iam_policy_document.s3.json
}

# --- DNS: apex + www of every domain -> CloudFront (A + AAAA) ---
resource "aws_route53_record" "a" {
  for_each = toset(local.all_names)
  zone_id  = data.aws_route53_zone.z[local.zone_domain_for[each.value]].zone_id
  name     = each.value
  type     = "A"
  alias {
    name                   = aws_cloudfront_distribution.site.domain_name
    zone_id                = aws_cloudfront_distribution.site.hosted_zone_id
    evaluate_target_health = false
  }
}

resource "aws_route53_record" "aaaa" {
  for_each = toset(local.all_names)
  zone_id  = data.aws_route53_zone.z[local.zone_domain_for[each.value]].zone_id
  name     = each.value
  type     = "AAAA"
  alias {
    name                   = aws_cloudfront_distribution.site.domain_name
    zone_id                = aws_cloudfront_distribution.site.hosted_zone_id
    evaluate_target_health = false
  }
}
