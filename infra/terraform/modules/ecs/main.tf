variable "environment" { type = string }
variable "vpc_id" { type = string }
variable "public_subnets" { type = list(string) }
variable "private_subnets" { type = list(string) }

output "alb_dns_name" { value = "alb-internal.matjary.com" }

