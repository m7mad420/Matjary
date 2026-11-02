variable "zone_id" { type = string }
variable "domain" { type = string, default = "matjary.com" }
variable "origin_dns" { type = string }

# Wildcard *.matjary.com DNS record for multi-tenant subdomains
resource "cloudflare_record" "wildcard" {
  zone_id = var.zone_id
  name    = "*"
  content = var.origin_dns
  type    = "CNAME"
  proxied = true
}

# Apex domain
resource "cloudflare_record" "apex" {
  zone_id = var.zone_id
  name    = "@"
  content = var.origin_dns
  type    = "CNAME"
  proxied = true
}

