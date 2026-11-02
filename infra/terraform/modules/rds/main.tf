variable "environment" { type = string }
variable "vpc_id" { type = string }
variable "subnet_ids" { type = list(string) }

output "db_endpoint" { value = "postgres.internal:5432" }

