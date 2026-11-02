terraform {
  required_version = ">= 1.7.0"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.40"
    }
  }
}

provider "aws" {
  region = var.aws_region
  default_tags {
    tags = {
      Project     = "Matjary"
      Environment = "staging"
      ManagedBy   = "Terraform"
    }
  }
}

variable "aws_region" {
  type    = string
  default = "me-central-1"
}

module "network" {
  source      = "../../modules/vpc"
  environment = "staging"
  cidr_block  = "10.1.0.0/16"
}

module "database" {
  source      = "../../modules/rds"
  environment = "staging"
  vpc_id      = module.network.vpc_id
  subnet_ids  = module.network.database_subnets
}

module "compute" {
  source          = "../../modules/ecs"
  environment     = "staging"
  vpc_id          = module.network.vpc_id
  public_subnets  = module.network.public_subnets
  private_subnets = module.network.private_subnets
}

