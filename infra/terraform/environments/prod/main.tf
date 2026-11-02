###############################################################################
# Matjary (متجري) — Production Infrastructure Configuration
# Environment : prod (AWS me-central-1 Primary + eu-central-1 DR + Cloudflare)
# Compliance  : Egypt PDPL Law 151/2020 (ADR-005), PCI DSS SAQ-A, OWASP ASVS L2
# SRS Mapping : NFR-AVL-001..007, NFR-SCAL-001..004, NFR-PERF-003..004,
#               NFR-SEC-003, 005..008, NFR-MNT-003, 006, FR-STB-007..008
###############################################################################

terraform {
  required_version = ">= 1.7.0"

  backend "s3" {
    bucket         = "matjary-terraform-state-prod"
    key            = "environments/prod/terraform.tfstate"
    region         = "me-central-1"
    dynamodb_table = "matjary-terraform-locks-prod"
    encrypt        = true
  }

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.40"
    }
    cloudflare = {
      source  = "cloudflare/cloudflare"
      version = "~> 4.30"
    }
  }
}

# -----------------------------------------------------------------------------
# Providers (Primary Middle East Region + Secondary DR Region for Backups)
# -----------------------------------------------------------------------------

provider "aws" {
  region = var.aws_region

  default_tags {
    tags = {
      Project            = "Matjary"
      Environment        = "prod"
      ManagedBy          = "Terraform"
      DataClassification = "PDPL-Regulated"
      CostCenter         = "Commerce-Platform-Prod"
    }
  }
}

provider "aws" {
  alias  = "dr_secondary"
  region = var.dr_aws_region

  default_tags {
    tags = {
      Project            = "Matjary"
      Environment        = "prod-dr"
      ManagedBy          = "Terraform"
      DataClassification = "PDPL-Regulated-Backup"
    }
  }
}

provider "cloudflare" {
  api_token = var.cloudflare_api_token
}

# -----------------------------------------------------------------------------
# Input Variables
# -----------------------------------------------------------------------------

variable "aws_region" {
  description = "Primary production region close to Egypt per ADR-005"
  type        = string
  default     = "me-central-1"
}

variable "dr_aws_region" {
  description = "Isolated secondary region for encrypted off-site backups (NFR-AVL-005)"
  type        = string
  default     = "eu-central-1"
}

variable "domain" {
  description = "Root platform domain"
  type        = string
  default     = "matjary.com"
}

variable "cloudflare_zone_id" {
  description = "Cloudflare Zone ID for matjary.com"
  type        = string
}

variable "cloudflare_api_token" {
  description = "Cloudflare API Token scoped to DNS, WAF, and SSL for SaaS"
  type        = string
  sensitive   = true
}

variable "db_master_password" {
  description = "Master password for RDS PostgreSQL 16 (injected from Secrets Manager)"
  type        = string
  sensitive   = true
}

variable "redis_auth_token" {
  description = "AUTH token for Multi-AZ Redis 7 replication group"
  type        = string
  sensitive   = true
}

variable "api_image_uri" {
  description = "Immutable ECR image digest for Matjary Core API"
  type        = string
}

variable "worker_image_uri" {
  description = "Immutable ECR image digest for Matjary BullMQ Worker"
  type        = string
}

variable "storefront_image_uri" {
  description = "Immutable ECR image digest for Matjary Next.js Storefront"
  type        = string
}

variable "pagerduty_sns_endpoint" {
  description = "PagerDuty HTTPS integration URL for P1/P2 SLO burn-rate alerts"
  type        = string
  sensitive   = true
}

variable "seasonal_peak_mode" {
  description = "Pre-warm 5x baseline capacity ahead of Ramadan / Eid / White Friday (NFR-SCAL-003)"
  type        = bool
  default     = false
}

data "aws_caller_identity" "current" {}

# -----------------------------------------------------------------------------
# 1. VPC & Network Topology (3 Availability Zones)
# -----------------------------------------------------------------------------

module "network" {
  source      = "../../modules/vpc"
  environment = "prod"
  cidr_block  = "10.2.0.0/16"
}

resource "aws_security_group" "alb" {
  name        = "matjary-prod-alb-sg"
  description = "Allow HTTPS traffic exclusively from Cloudflare Edge IPs"
  vpc_id      = module.network.vpc_id

  ingress {
    description = "TLS 1.2/1.3 from Cloudflare Edge"
    from_port   = 443
    to_port     = 443
    protocol    = "tcp"
    cidr_blocks = [
      "173.245.48.0/20", "103.21.244.0/22", "103.22.200.0/22", "103.31.4.0/22",
      "141.101.64.0/18", "108.162.192.0/18", "190.93.240.0/20", "188.114.96.0/20",
      "197.234.240.0/22", "198.41.128.0/17", "162.158.0.0/15", "104.16.0.0/13",
      "104.24.0.0/14", "172.64.0.0/13", "131.0.72.0/22"
    ]
  }

  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }
}

resource "aws_security_group" "ecs_tasks" {
  name        = "matjary-prod-ecs-tasks-sg"
  description = "Private Fargate tasks for Core API, Storefront, and Workers"
  vpc_id      = module.network.vpc_id

  ingress {
    description     = "HTTP from Production ALB"
    from_port       = 3000
    to_port         = 4000
    protocol        = "tcp"
    security_groups = [aws_security_group.alb.id]
  }

  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }
}

resource "aws_security_group" "datastore" {
  name        = "matjary-prod-datastore-sg"
  description = "Isolated PostgreSQL 16 and Redis 7 access from ECS tasks only"
  vpc_id      = module.network.vpc_id

  ingress {
    description     = "PostgreSQL 16 from ECS Fargate tasks"
    from_port       = 5432
    to_port         = 5432
    protocol        = "tcp"
    security_groups = [aws_security_group.ecs_tasks.id]
  }

  ingress {
    description     = "Redis 7 TLS from ECS Fargate tasks"
    from_port       = 6379
    to_port         = 6379
    protocol        = "tcp"
    security_groups = [aws_security_group.ecs_tasks.id]
  }
}

# -----------------------------------------------------------------------------
# 2. AWS KMS Keys — At-Rest Storage & Merchant Credential Envelope Encryption
#    (NFR-SEC-006, NFR-SEC-007)
# -----------------------------------------------------------------------------

resource "aws_kms_key" "storage_encryption" {
  description             = "Matjary Prod AES-256 Master Key for RDS, Redis, S3, and CloudWatch Logs"
  deletion_window_in_days = 30
  enable_key_rotation     = true
  multi_region            = false
}

resource "aws_kms_alias" "storage_encryption" {
  name          = "alias/matjary-prod-storage-aes256"
  target_key_id = aws_kms_key.storage_encryption.key_id
}

resource "aws_kms_key" "dr_backup_encryption" {
  provider                = aws.dr_secondary
  description             = "Matjary DR Secondary Region AES-256 KMS Key for Cross-Region Backups (NFR-AVL-005)"
  deletion_window_in_days = 30
  enable_key_rotation     = true
}

resource "aws_kms_alias" "dr_backup_encryption" {
  provider      = aws.dr_secondary
  name          = "alias/matjary-prod-dr-backup-aes256"
  target_key_id = aws_kms_key.dr_backup_encryption.key_id
}

# Dedicated Key-Encryption-Key (KEK) for Merchant Integration Vault
# Encrypts per-tenant Data Encryption Keys (DEKs) wrapping Paymob, Bosta, and Meta WABA tokens
resource "aws_kms_key" "merchant_credentials_kek" {
  description             = "Matjary Merchant Integration Vault Master KEK (Envelope Encryption - NFR-SEC-007)"
  key_usage               = "ENCRYPT_DECRYPT"
  customer_master_key_spec = "SYMMETRIC_DEFAULT"
  deletion_window_in_days = 30
  enable_key_rotation     = true

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid       = "EnableRootAdminManagement"
        Effect    = "Allow"
        Principal = { AWS = "arn:aws:iam::${data.aws_caller_identity.current.account_id}:root" }
        Action    = "kms:*"
        Resource  = "*"
      },
      {
        Sid       = "AllowEnvelopeEncryptionByRuntimeTasksOnly"
        Effect    = "Allow"
        Principal = { AWS = aws_iam_role.ecs_task_role.arn }
        Action = [
          "kms:GenerateDataKey",
          "kms:Decrypt",
          "kms:DescribeKey"
        ]
        Resource = "*"
        Condition = {
          StringEquals = {
            "kms:EncryptionContext:Service"     = "matjary-integrations-vault"
            "kms:EncryptionContext:Environment" = "prod"
          }
        }
      }
    ]
  })
}

resource "aws_kms_alias" "merchant_credentials_kek" {
  name          = "alias/matjary-prod-merchant-vault-kek"
  target_key_id = aws_kms_key.merchant_credentials_kek.key_id
}

# -----------------------------------------------------------------------------
# 3. Multi-AZ RDS PostgreSQL 16 with Continuous WAL Archiving / PITR
#    (RPO <= 15 min, 30-day retention, Secondary Encrypted Bucket, RLS Enforced)
#    (NFR-AVL-004, NFR-AVL-005, NFR-SEC-003, NFR-SEC-006)
# -----------------------------------------------------------------------------

resource "aws_db_subnet_group" "postgres" {
  name       = "matjary-prod-pg-subnets"
  subnet_ids = module.network.database_subnets
}

resource "aws_db_parameter_group" "postgres16_rls" {
  name        = "matjary-prod-pg16-rls-pitr"
  family      = "postgres16"
  description = "PostgreSQL 16 hardened parameters for RLS, WAL archiving (RPO <= 15m), and audit logging"

  # Force continuous WAL checkpointing every 300s (5m) so PITR RPO is strictly <= 15 min
  parameter {
    name  = "archive_timeout"
    value = "300"
  }

  parameter {
    name  = "rds.force_ssl"
    value = "1"
  }

  parameter {
    name  = "row_security"
    value = "1"
  }

  parameter {
    name  = "shared_preload_libraries"
    value = "pg_stat_statements,pgaudit"
  }

  parameter {
    name  = "pgaudit.log"
    value = "ddl,role"
  }

  parameter {
    name  = "statement_timeout"
    value = "15000"
  }
}

resource "aws_db_instance" "postgres_primary" {
  identifier                      = "matjary-prod-pg16"
  engine                          = "postgres"
  engine_version                  = "16.4"
  instance_class                  = "db.r6g.xlarge"
  allocated_storage               = 200
  max_allocated_storage           = 2000
  storage_type                    = "gp3"
  iops                            = 12000
  storage_encrypted               = true
  kms_key_id                      = aws_kms_key.storage_encryption.arn

  db_name                         = "matjary_prod"
  username                        = "matjary_admin"
  password                        = var.db_master_password
  port                            = 5432

  multi_az                        = true
  db_subnet_group_name            = aws_db_subnet_group.postgres.name
  vpc_security_group_ids          = [aws_security_group.datastore.id]
  parameter_group_name            = aws_db_parameter_group.postgres16_rls.name
  publicly_accessible             = false

  # Continuous WAL Archiving + Automated Daily Snapshots (30 days, RPO <= 15 min)
  backup_retention_period         = 30
  backup_window                   = "01:00-02:00" # 03:00-04:00 Cairo Time (NFR-AVL-003)
  maintenance_window              = "Tue:02:00-Tue:03:00"
  copy_tags_to_snapshot           = true
  delete_automated_backups        = false
  deletion_protection             = true
  final_snapshot_identifier       = "matjary-prod-pg16-final-snapshot"

  performance_insights_enabled    = true
  performance_insights_kms_key_id = aws_kms_key.storage_encryption.arn
  enabled_cloudwatch_logs_exports = ["postgresql", "upgrade"]
  auto_minor_version_upgrade      = true
}

# Cross-Region Continuous PITR & Automated Backup Replication to eu-central-1 (NFR-AVL-005)
resource "aws_db_instance_automated_backups_replication" "cross_region_pitr" {
  provider               = aws.dr_secondary
  source_db_instance_arn = aws_db_instance.postgres_primary.arn
  kms_key_id             = aws_kms_key.dr_backup_encryption.arn
  retention_period       = 30
}

# Secondary Immutable Encrypted S3 Bucket for Daily Logical/Snapshot Exports & Audit Archives
resource "aws_s3_bucket" "secondary_encrypted_backups" {
  provider            = aws.dr_secondary
  bucket              = "matjary-prod-dr-backups-eu-central-1"
  object_lock_enabled = true
}

resource "aws_s3_bucket_versioning" "secondary_encrypted_backups" {
  provider = aws.dr_secondary
  bucket   = aws_s3_bucket.secondary_encrypted_backups.id

  versioning_configuration {
    status = "Enabled"
  }
}

resource "aws_s3_bucket_server_side_encryption_configuration" "secondary_encrypted_backups" {
  provider = aws.dr_secondary
  bucket   = aws_s3_bucket.secondary_encrypted_backups.id

  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm     = "aws:kms"
      kms_master_key_id = aws_kms_key.dr_backup_encryption.arn
    }
    bucket_key_enabled = true
  }
}

resource "aws_s3_bucket_public_access_block" "secondary_encrypted_backups" {
  provider                = aws.dr_secondary
  bucket                  = aws_s3_bucket.secondary_encrypted_backups.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_s3_bucket_lifecycle_configuration" "secondary_encrypted_backups" {
  provider = aws.dr_secondary
  bucket   = aws_s3_bucket.secondary_encrypted_backups.id

  rule {
    id     = "retain-30-days-rolling-db-snapshots"
    status = "Enabled"
    filter {
      prefix = "rds-exports/"
    }
    expiration {
      days = 30
    }
    noncurrent_version_expiration {
      noncurrent_days = 30
    }
  }

  rule {
    id     = "retain-365-days-tamper-evident-audit-logs"
    status = "Enabled"
    filter {
      prefix = "audit-logs/"
    }
    expiration {
      days = 400 # >= 1 year per NFR-SEC-009 & Law 175/2018
    }
  }
}

# -----------------------------------------------------------------------------
# 4. Multi-AZ ElastiCache Redis 7 (Sessions, Rate-Limits, Locks, BullMQ)
# -----------------------------------------------------------------------------

resource "aws_elasticache_subnet_group" "redis" {
  name       = "matjary-prod-redis-subnets"
  subnet_ids = module.network.private_subnets
}

resource "aws_elasticache_parameter_group" "redis7" {
  name   = "matjary-prod-redis7-params"
  family = "redis7"

  parameter {
    name  = "maxmemory-policy"
    value = "noeviction" # Safe for BullMQ durable queues & inventory reservation locks
  }
}

resource "aws_elasticache_replication_group" "redis_cluster" {
  replication_group_id       = "matjary-prod-redis7"
  description                = "Multi-AZ Redis 7 for BullMQ workers, rate limits, and tenant cache"
  engine                     = "redis"
  engine_version             = "7.1"
  node_type                  = "cache.r6g.large"
  num_cache_clusters         = 3
  port                       = 6379
  parameter_group_name       = aws_elasticache_parameter_group.redis7.name
  subnet_group_name          = aws_elasticache_subnet_group.redis.name
  security_group_ids         = [aws_security_group.datastore.id]

  automatic_failover_enabled = true
  multi_az_enabled           = true
  at_rest_encryption_enabled = true
  kms_key_id                 = aws_kms_key.storage_encryption.arn
  transit_encryption_enabled = true
  auth_token                 = var.redis_auth_token

  snapshot_retention_limit   = 14
  snapshot_window            = "02:00-03:00"
  auto_minor_version_upgrade = true
}

# -----------------------------------------------------------------------------
# 5. ECS Fargate Cluster, Zero-Downtime Services & 5x Seasonal Auto-Scaling
#    (NFR-SCAL-002: 1,000 orders/min, NFR-SCAL-003: 5x Ramadan/White Friday)
# -----------------------------------------------------------------------------

resource "aws_iam_role" "ecs_execution_role" {
  name = "matjary-prod-ecs-execution-role"
  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect    = "Allow"
      Principal = { Service = "ecs-tasks.amazonaws.com" }
      Action    = "sts:AssumeRole"
    }]
  })
}

resource "aws_iam_role_policy_attachment" "ecs_execution_managed" {
  role       = aws_iam_role.ecs_execution_role.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AmazonECSTaskExecutionRolePolicy"
}

resource "aws_iam_role" "ecs_task_role" {
  name = "matjary-prod-ecs-task-role"
  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect    = "Allow"
      Principal = { Service = "ecs-tasks.amazonaws.com" }
      Action    = "sts:AssumeRole"
    }]
  })
}

resource "aws_ecs_cluster" "prod" {
  name = "matjary-prod-cluster"

  setting {
    name  = "containerInsights"
    value = "enabled"
  }
}

resource "aws_ecs_cluster_capacity_providers" "prod" {
  cluster_name       = aws_ecs_cluster.prod.name
  capacity_providers = ["FARGATE", "FARGATE_SPOT"]

  default_capacity_provider_strategy {
    base              = 4
    weight            = 100
    capacity_provider = "FARGATE"
  }
}

resource "aws_lb" "prod" {
  name               = "matjary-prod-alb"
  internal           = false
  load_balancer_type = "application"
  security_groups    = [aws_security_group.alb.id]
  subnets            = module.network.public_subnets

  drop_invalid_header_fields = true
  enable_deletion_protection = true
}

resource "aws_lb_target_group" "api" {
  name        = "matjary-prod-api-tg"
  port        = 4000
  protocol    = "HTTP"
  target_type = "ip"
  vpc_id      = module.network.vpc_id

  health_check {
    path                = "/api/v1/health"
    interval            = 15
    timeout             = 5
    healthy_threshold   = 2
    unhealthy_threshold = 3
    matcher             = "200"
  }
}

resource "aws_lb_target_group" "storefront" {
  name        = "matjary-prod-storefront-tg"
  port        = 3000
  protocol    = "HTTP"
  target_type = "ip"
  vpc_id      = module.network.vpc_id

  health_check {
    path                = "/api/health"
    interval            = 15
    timeout             = 5
    healthy_threshold   = 2
    unhealthy_threshold = 3
    matcher             = "200"
  }
}

resource "aws_ecs_task_definition" "api" {
  family                   = "matjary-prod-api"
  network_mode             = "awsvpc"
  requires_compatibilities = ["FARGATE"]
  cpu                      = "2048"
  memory                   = "4096"
  execution_role_arn       = aws_iam_role.ecs_execution_role.arn
  task_role_arn            = aws_iam_role.ecs_task_role.arn

  container_definitions = jsonencode([
    {
      name      = "api"
      image     = var.api_image_uri
      essential = true
      portMappings = [{
        containerPort = 4000
        hostPort      = 4000
        protocol      = "tcp"
      }]
      environment = [
        { name = "NODE_ENV", value = "production" },
        { name = "PORT", value = "4000" },
        { name = "KMS_VAULT_KEY_ID", value = aws_kms_key.merchant_credentials_kek.arn },
        { name = "DEFAULT_TIMEZONE", value = "Africa/Cairo" }
      ]
    }
  ])
}

resource "aws_ecs_task_definition" "worker" {
  family                   = "matjary-prod-worker"
  network_mode             = "awsvpc"
  requires_compatibilities = ["FARGATE"]
  cpu                      = "1024"
  memory                   = "2048"
  execution_role_arn       = aws_iam_role.ecs_execution_role.arn
  task_role_arn            = aws_iam_role.ecs_task_role.arn

  container_definitions = jsonencode([
    {
      name      = "worker"
      image     = var.worker_image_uri
      essential = true
      environment = [
        { name = "NODE_ENV", value = "production" },
        { name = "KMS_VAULT_KEY_ID", value = aws_kms_key.merchant_credentials_kek.arn }
      ]
    }
  ])
}

resource "aws_ecs_task_definition" "storefront" {
  family                   = "matjary-prod-storefront"
  network_mode             = "awsvpc"
  requires_compatibilities = ["FARGATE"]
  cpu                      = "1024"
  memory                   = "2048"
  execution_role_arn       = aws_iam_role.ecs_execution_role.arn
  task_role_arn            = aws_iam_role.ecs_task_role.arn

  container_definitions = jsonencode([
    {
      name      = "storefront"
      image     = var.storefront_image_uri
      essential = true
      portMappings = [{
        containerPort = 3000
        hostPort      = 3000
        protocol      = "tcp"
      }]
      environment = [
        { name = "NODE_ENV", value = "production" },
        { name = "PORT", value = "3000" }
      ]
    }
  ])
}

locals {
  api_min_tasks        = var.seasonal_peak_mode ? 15 : 4
  api_max_tasks        = 40 # Supports >5x normal traffic & >=1,000 orders/min peak
  storefront_min_tasks = var.seasonal_peak_mode ? 15 : 4
  storefront_max_tasks = 50
  worker_min_tasks     = var.seasonal_peak_mode ? 10 : 3
  worker_max_tasks     = 30
}

resource "aws_ecs_service" "api" {
  name                               = "matjary-prod-api"
  cluster                            = aws_ecs_cluster.prod.id
  task_definition                    = aws_ecs_task_definition.api.arn
  desired_count                      = local.api_min_tasks
  launch_type                        = "FARGATE"
  health_check_grace_period_seconds  = 45
  deployment_minimum_healthy_percent = 100
  deployment_maximum_percent         = 200

  deployment_circuit_breaker {
    enable   = true
    rollback = true
  }

  network_configuration {
    subnets          = module.network.private_subnets
    security_groups  = [aws_security_group.ecs_tasks.id]
    assign_public_ip = false
  }

  load_balancer {
    target_group_arn = aws_lb_target_group.api.arn
    container_name   = "api"
    container_port   = 4000
  }

  lifecycle {
    ignore_changes = [desired_count]
  }
}

resource "aws_ecs_service" "storefront" {
  name                               = "matjary-prod-storefront"
  cluster                            = aws_ecs_cluster.prod.id
  task_definition                    = aws_ecs_task_definition.storefront.arn
  desired_count                      = local.storefront_min_tasks
  launch_type                        = "FARGATE"
  health_check_grace_period_seconds  = 30
  deployment_minimum_healthy_percent = 100
  deployment_maximum_percent         = 200

  deployment_circuit_breaker {
    enable   = true
    rollback = true
  }

  network_configuration {
    subnets          = module.network.private_subnets
    security_groups  = [aws_security_group.ecs_tasks.id]
    assign_public_ip = false
  }

  load_balancer {
    target_group_arn = aws_lb_target_group.storefront.arn
    container_name   = "storefront"
    container_port   = 3000
  }

  lifecycle {
    ignore_changes = [desired_count]
  }
}

resource "aws_ecs_service" "worker" {
  name                               = "matjary-prod-worker"
  cluster                            = aws_ecs_cluster.prod.id
  task_definition                    = aws_ecs_task_definition.worker.arn
  desired_count                      = local.worker_min_tasks
  launch_type                        = "FARGATE"
  deployment_minimum_healthy_percent = 100
  deployment_maximum_percent         = 200

  deployment_circuit_breaker {
    enable   = true
    rollback = true
  }

  network_configuration {
    subnets          = module.network.private_subnets
    security_groups  = [aws_security_group.ecs_tasks.id]
    assign_public_ip = false
  }

  lifecycle {
    ignore_changes = [desired_count]
  }
}

# Auto-Scaling Policies for 5x Seasonal Traffic Spikes (Ramadan, Eid, White Friday - NFR-SCAL-003)
resource "aws_appautoscaling_target" "api" {
  max_capacity       = local.api_max_tasks
  min_capacity       = local.api_min_tasks
  resource_id        = "service/${aws_ecs_cluster.prod.name}/${aws_ecs_service.api.name}"
  scalable_dimension = "ecs:service:DesiredCount"
  service_namespace  = "ecs"
}

resource "aws_appautoscaling_policy" "api_cpu_scaling" {
  name               = "matjary-prod-api-cpu-5x-spike"
  policy_type        = "TargetTrackingScaling"
  resource_id        = aws_appautoscaling_target.api.resource_id
  scalable_dimension = aws_appautoscaling_target.api.scalable_dimension
  service_namespace  = aws_appautoscaling_target.api.service_namespace

  target_tracking_scaling_policy_configuration {
    predefined_metric_specification {
      predefined_metric_type = "ECSServiceAverageCPUUtilization"
    }
    target_value       = 55.0
    scale_out_cooldown = 30  # Fast scale-out during flash sales / Ramadan Iftar surge
    scale_in_cooldown  = 300 # Conservative scale-in to prevent thrashing
  }
}

resource "aws_appautoscaling_policy" "api_req_per_target" {
  name               = "matjary-prod-api-alb-requests-scaling"
  policy_type        = "TargetTrackingScaling"
  resource_id        = aws_appautoscaling_target.api.resource_id
  scalable_dimension = aws_appautoscaling_target.api.scalable_dimension
  service_namespace  = aws_appautoscaling_target.api.service_namespace

  target_tracking_scaling_policy_configuration {
    predefined_metric_specification {
      predefined_metric_type = "ALBRequestCountPerTarget"
      resource_label         = "${aws_lb.prod.arn_suffix}/${aws_lb_target_group.api.arn_suffix}"
    }
    target_value       = 1200.0
    scale_out_cooldown = 30
    scale_in_cooldown  = 300
  }
}

resource "aws_appautoscaling_target" "storefront" {
  max_capacity       = local.storefront_max_tasks
  min_capacity       = local.storefront_min_tasks
  resource_id        = "service/${aws_ecs_cluster.prod.name}/${aws_ecs_service.storefront.name}"
  scalable_dimension = "ecs:service:DesiredCount"
  service_namespace  = "ecs"
}

resource "aws_appautoscaling_policy" "storefront_cpu_scaling" {
  name               = "matjary-prod-storefront-cpu-5x-spike"
  policy_type        = "TargetTrackingScaling"
  resource_id        = aws_appautoscaling_target.storefront.resource_id
  scalable_dimension = aws_appautoscaling_target.storefront.scalable_dimension
  service_namespace  = aws_appautoscaling_target.storefront.service_namespace

  target_tracking_scaling_policy_configuration {
    predefined_metric_specification {
      predefined_metric_type = "ECSServiceAverageCPUUtilization"
    }
    target_value       = 55.0
    scale_out_cooldown = 30
    scale_in_cooldown  = 300
  }
}

resource "aws_appautoscaling_target" "worker" {
  max_capacity       = local.worker_max_tasks
  min_capacity       = local.worker_min_tasks
  resource_id        = "service/${aws_ecs_cluster.prod.name}/${aws_ecs_service.worker.name}"
  scalable_dimension = "ecs:service:DesiredCount"
  service_namespace  = "ecs"
}

resource "aws_appautoscaling_policy" "worker_cpu_scaling" {
  name               = "matjary-prod-worker-queue-burst"
  policy_type        = "TargetTrackingScaling"
  resource_id        = aws_appautoscaling_target.worker.resource_id
  scalable_dimension = aws_appautoscaling_target.worker.scalable_dimension
  service_namespace  = aws_appautoscaling_target.worker.service_namespace

  target_tracking_scaling_policy_configuration {
    predefined_metric_specification {
      predefined_metric_type = "ECSServiceAverageCPUUtilization"
    }
    target_value       = 60.0
    scale_out_cooldown = 45
    scale_in_cooldown  = 300
  }
}

# -----------------------------------------------------------------------------
# 6. Cloudflare Edge DNS, Custom Hostnames for SaaS SSL, OWASP WAF & Rate Limits
#    (FR-STB-007, FR-STB-008, COM-001, NFR-SEC-005, NFR-SEC-008, NFR-AVL-007)
# -----------------------------------------------------------------------------

module "cloudflare_dns" {
  source     = "../../modules/cloudflare"
  zone_id    = var.cloudflare_zone_id
  domain     = var.domain
  origin_dns = aws_lb.prod.dns_name
}

# Fallback Origin for Cloudflare for SaaS (Custom Hostnames automated DV TLS 1.3 SSL)
resource "cloudflare_record" "saas_fallback_origin" {
  zone_id = var.cloudflare_zone_id
  name    = "customers"
  content = aws_lb.prod.dns_name
  type    = "CNAME"
  proxied = true
  comment = "Fallback origin for merchant custom domains CNAME target (customers.matjary.com)"
}

resource "cloudflare_custom_hostname_fallback_origin" "merchant_custom_domains" {
  zone_id = var.cloudflare_zone_id
  origin  = "customers.${var.domain}"
  depends_on = [cloudflare_record.saas_fallback_origin]
}

# Strict TLS 1.2+ (TLS 1.3 Preferred) & HSTS Enforcement (COM-001, NFR-SEC-006)
resource "cloudflare_zone_settings_override" "prod_tls_hardening" {
  zone_id = var.cloudflare_zone_id

  settings {
    ssl                      = "strict"
    min_tls_version          = "1.2"
    tls_1_3                  = "zrt"
    always_use_https         = "on"
    automatic_https_rewrites = "on"
    brotli                   = "on"
    http3                    = "on"

    security_header {
      enabled            = true
      max_age            = 31536000
      include_subdomains = true
      preload            = true
      nosniff            = true
    }
  }
}

# Cloudflare Managed WAF + OWASP ModSecurity Core Rule Set (NFR-SEC-005)
resource "cloudflare_ruleset" "waf_owasp_crs" {
  zone_id     = var.cloudflare_zone_id
  name        = "Matjary Production Managed WAF & OWASP Core Rule Set"
  description = "Protects multi-tenant storefronts, dashboard, and APIs against OWASP Top 10"
  kind        = "zone"
  phase       = "http_request_firewall_managed"

  rules {
    action      = "execute"
    expression  = "true"
    description = "Execute Cloudflare Managed Ruleset"
    enabled     = true
    action_parameters {
      id = "efb7b8c949ac4650a09736fc376e9aee"
    }
  }

  rules {
    action      = "execute"
    expression  = "true"
    description = "Execute Cloudflare OWASP Core Ruleset (Paranoia Level 2, Score Threshold 40)"
    enabled     = true
    action_parameters {
      id = "4814384a9e5d4991b9815dcfc25d2f1f"
    }
  }
}

# Edge Rate Limiting on /auth/otp and /checkout (NFR-SEC-008, FR-PAY-015, NFR-SCAL-004)
resource "cloudflare_ruleset" "edge_rate_limiting" {
  zone_id     = var.cloudflare_zone_id
  name        = "Matjary OTP, Login, and Checkout Anti-Abuse Rate Limits"
  description = "Rate limiting & bot mitigation on /auth/otp, /auth/login, and /checkout"
  kind        = "zone"
  phase       = "http_ratelimit"

  # NFR-SEC-008: Strict max 5 OTP attempts per 15 minutes (900 seconds) per IP
  rules {
    action      = "block"
    expression  = "(http.request.uri.path contains \"/auth/otp\" and http.request.method eq \"POST\")"
    description = "Limit OTP generation/verification to 5 requests per 15 minutes per IP"
    enabled     = true

    ratelimit {
      characteristics     = ["cf.colo.id", "ip.src"]
      period              = 900
      requests_per_period = 5
      mitigation_timeout  = 900
    }
  }

  # FR-PAY-015 & NFR-SEC-008: Checkout anti-fraud & fake COD flood protection
  rules {
    action      = "managed_challenge"
    expression  = "(http.request.uri.path contains \"/checkout\" and http.request.method eq \"POST\")"
    description = "Challenge suspicious rapid-fire checkout submissions (>10 POSTs / 60s per IP)"
    enabled     = true

    ratelimit {
      characteristics     = ["cf.colo.id", "ip.src", "http.host"]
      period              = 60
      requests_per_period = 10
      mitigation_timeout  = 300
    }
  }
}

# -----------------------------------------------------------------------------
# 7. CloudWatch Multi-Window SLO Burn-Rate Alarms
#    - Storefront & Checkout Availability >= 99.9% (Error Budget = 0.1%)
#    - Core API Latency p95 <= 300ms (NFR-PERF-003) & Checkout p95 <= 2000ms
#    (NFR-AVL-001, NFR-PERF-003, NFR-PERF-004, NFR-MNT-006)
# -----------------------------------------------------------------------------

resource "aws_sns_topic" "oncall_critical_alerts" {
  name              = "matjary-prod-sre-oncall-p1-p2"
  kms_master_key_id = aws_kms_key.storage_encryption.id
}

resource "aws_sns_topic_subscription" "pagerduty" {
  topic_arn = aws_sns_topic.oncall_critical_alerts.arn
  protocol  = "https"
  endpoint  = var.pagerduty_sns_endpoint
}

# Fast Burn-Rate Alarm (14.4x error budget burn over 1 hour = >1.44% 5xx rate -> P1 Page)
resource "aws_cloudwatch_metric_alarm" "slo_storefront_availability_fast_burn" {
  alarm_name          = "matjary-prod-slo-99.9-availability-fast-burn-14.4x"
  alarm_description   = "P1 CRITICAL: Storefront/API 5xx burn rate > 14.4x of 99.9% SLO error budget (1h window)"
  comparison_operator = "GreaterThanThreshold"
  evaluation_periods  = 12 # 12 x 5 min = 1 hour window
  datapoints_to_alarm = 10
  threshold           = 1.44 # 14.4 * 0.1% error budget = 1.44% error rate
  treat_missing_data  = "notBreaching"

  metric_query {
    id          = "error_rate_pct"
    expression  = "(m_5xx / FILL(m_total, 1)) * 100"
    label       = "5xx Error Rate (%)"
    return_data = true
  }

  metric_query {
    id = "m_5xx"
    metric {
      metric_name = "HTTPCode_Target_5XX_Count"
      namespace   = "AWS/ApplicationELB"
      period      = 300
      stat        = "Sum"
      dimensions = {
        LoadBalancer = aws_lb.prod.arn_suffix
      }
    }
  }

  metric_query {
    id = "m_total"
    metric {
      metric_name = "RequestCount"
      namespace   = "AWS/ApplicationELB"
      period      = 300
      stat        = "Sum"
      dimensions = {
        LoadBalancer = aws_lb.prod.arn_suffix
      }
    }
  }

  alarm_actions = [aws_sns_topic.oncall_critical_alerts.arn]
  ok_actions    = [aws_sns_topic.oncall_critical_alerts.arn]
}

# Medium Burn-Rate Alarm (6x error budget burn over 6 hours = >0.60% 5xx rate -> P2 Page)
resource "aws_cloudwatch_metric_alarm" "slo_storefront_availability_medium_burn" {
  alarm_name          = "matjary-prod-slo-99.9-availability-medium-burn-6x"
  alarm_description   = "P2 HIGH: Storefront/API 5xx burn rate > 6x of 99.9% SLO error budget (6h window)"
  comparison_operator = "GreaterThanThreshold"
  evaluation_periods  = 12 # 12 x 30 min = 6 hour window
  datapoints_to_alarm = 10
  threshold           = 0.60
  treat_missing_data  = "notBreaching"

  metric_query {
    id          = "error_rate_6h"
    expression  = "(m_5xx / FILL(m_total, 1)) * 100"
    label       = "6h 5xx Error Rate (%)"
    return_data = true
  }

  metric_query {
    id = "m_5xx"
    metric {
      metric_name = "HTTPCode_Target_5XX_Count"
      namespace   = "AWS/ApplicationELB"
      period      = 1800
      stat        = "Sum"
      dimensions = {
        LoadBalancer = aws_lb.prod.arn_suffix
      }
    }
  }

  metric_query {
    id = "m_total"
    metric {
      metric_name = "RequestCount"
      namespace   = "AWS/ApplicationELB"
      period      = 1800
      stat        = "Sum"
      dimensions = {
        LoadBalancer = aws_lb.prod.arn_suffix
      }
    }
  }

  alarm_actions = [aws_sns_topic.oncall_critical_alerts.arn]
  ok_actions    = [aws_sns_topic.oncall_critical_alerts.arn]
}

# Core API Latency SLO Alarm: p95 <= 300ms (0.300 seconds) (NFR-PERF-003)
resource "aws_cloudwatch_metric_alarm" "slo_api_p95_latency_300ms" {
  alarm_name          = "matjary-prod-slo-api-latency-p95-300ms"
  alarm_description   = "P2 HIGH: Core API p95 response time exceeded 300ms SLO threshold (NFR-PERF-003)"
  comparison_operator = "GreaterThanThreshold"
  evaluation_periods  = 3
  datapoints_to_alarm = 3
  metric_name         = "TargetResponseTime"
  namespace           = "AWS/ApplicationELB"
  period              = 300
  extended_statistic  = "p95"
  threshold           = 0.300
  treat_missing_data  = "notBreaching"

  dimensions = {
    LoadBalancer = aws_lb.prod.arn_suffix
    TargetGroup  = aws_lb_target_group.api.arn_suffix
  }

  alarm_actions = [aws_sns_topic.oncall_critical_alerts.arn]
  ok_actions    = [aws_sns_topic.oncall_critical_alerts.arn]
}

# Core API Latency Tail Alarm: p99 <= 1000ms (1.000 second) (NFR-PERF-003)
resource "aws_cloudwatch_metric_alarm" "slo_api_p99_latency_1000ms" {
  alarm_name          = "matjary-prod-slo-api-latency-p99-1000ms"
  alarm_description   = "P2 HIGH: Core API p99 response time exceeded 1000ms SLO threshold (NFR-PERF-003)"
  comparison_operator = "GreaterThanThreshold"
  evaluation_periods  = 3
  datapoints_to_alarm = 3
  metric_name         = "TargetResponseTime"
  namespace           = "AWS/ApplicationELB"
  period              = 300
  extended_statistic  = "p99"
  threshold           = 1.000
  treat_missing_data  = "notBreaching"

  dimensions = {
    LoadBalancer = aws_lb.prod.arn_suffix
    TargetGroup  = aws_lb_target_group.api.arn_suffix
  }

  alarm_actions = [aws_sns_topic.oncall_critical_alerts.arn]
  ok_actions    = [aws_sns_topic.oncall_critical_alerts.arn]
}

# -----------------------------------------------------------------------------
# Outputs
# -----------------------------------------------------------------------------

output "prod_alb_dns_name" {
  description = "Production Application Load Balancer DNS target for Cloudflare"
  value       = aws_lb.prod.dns_name
}

output "rds_primary_endpoint" {
  description = "Multi-AZ PostgreSQL 16 primary endpoint"
  value       = aws_db_instance.postgres_primary.endpoint
}

output "redis_primary_endpoint" {
  description = "Multi-AZ Redis 7 primary endpoint"
  value       = aws_elasticache_replication_group.redis_cluster.primary_endpoint_address
}

output "merchant_vault_kms_key_arn" {
  description = "KMS Master KEK ARN for envelope encryption of merchant integration credentials"
  value       = aws_kms_key.merchant_credentials_kek.arn
}

output "dr_backup_bucket_arn" {
  description = "Encrypted secondary S3 backup bucket ARN in eu-central-1"
  value       = aws_s3_bucket.secondary_encrypted_backups.arn
}
