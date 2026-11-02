variable "environment" { type = string }
variable "cidr_block" { type = string }

output "vpc_id" { value = "vpc-placeholder" }
output "public_subnets" { value = ["subnet-pub-1", "subnet-pub-2"] }
output "private_subnets" { value = ["subnet-priv-1", "subnet-priv-2"] }
output "database_subnets" { value = ["subnet-db-1", "subnet-db-2"] }

