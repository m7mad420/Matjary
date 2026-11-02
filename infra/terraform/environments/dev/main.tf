terraform {
  required_version = ">= 1.7.0"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.40"
    }
    cloudflare = {
      source  = "cloudflare/cloudflare"
      version = "~> 4.25"
    }
  }
}

provider "aws" {
  region = var.aws_region
  default_tags {
    tags = {
      Project     = "Matjary"
      Environment = "dev"
      ManagedBy   = "Terraform"
    }
  }
}

variable "aws_region" {
  type        = string
  default     = "me-central-1" # AWS UAE (or eu-central-1)
  description = "Region compliant with Egypt PDPL considerations"
}

variable "domain_name" {
  type    = string
  default = "matjary.com"
}

# Dev Environment Resources
module "network" {
  source = "../../modules/vpc"
  environment = "dev"
  cidr_block  = "10.0.0.0/16"
}

module "database" {
  source      = "../../modules/rds"
  environment = "dev"
  vpc_id      = module.network.vpc_id
  subnet_ids  = module.network.database_subnets
}

module "compute" {
  source          = "../../modules/ecs"
  environment     = "dev"
  vpc_id          = module.network.vpc_id
  public_subnets  = module.network.public_subnets
  private_subnets = module.network.private_subnets
}

output "dev_alb_dns_name" {
  value = module.compute.alb_dns_name
}

