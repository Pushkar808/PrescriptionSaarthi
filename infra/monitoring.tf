# Cloud Monitoring Alert Policies for PrescriptionSaathi Cloud Run API
# Apply with: terraform -chdir=infra init && terraform -chdir=infra apply

variable "project_id" {
  type    = string
  default = "geminisprint26del-4711"
}

variable "region" {
  type    = string
  default = "asia-south1"
}

variable "api_service_name" {
  type    = string
  default = "prescription-saathi-api"
}

variable "notification_channels" {
  type        = list(string)
  default     = []
  description = "Attach Cloud Monitoring notification channel IDs before production use."
}

resource "google_monitoring_alert_policy" "api_5xx_error_rate" {
  project      = var.project_id
  display_name = "PrescriptionSaathi API - 5xx Error Rate > 5%"
  combiner     = "OR"

  user_labels = {
    created-with-google-skill = "cloud-monitoring-alert-configuration"
    app                       = "prescription-saathi"
  }

  conditions {
    display_name = "Cloud Run 5xx ratio > 5%"
    condition_prometheus_query_language {
      query = <<-EOT
        sum by (service_name) (
          rate(run_googleapis_com:request_count{service_name="${var.api_service_name}",response_code_class="5xx"}[5m])
        )
        /
        clamp_min(
          sum by (service_name) (
            rate(run_googleapis_com:request_count{service_name="${var.api_service_name}"}[5m])
          ),
          0.001
        ) > 0.05
      EOT
      duration            = "300s"
      evaluation_interval = "60s"
    }
  }

  notification_channels = var.notification_channels
}

resource "google_monitoring_alert_policy" "api_p95_latency" {
  project      = var.project_id
  display_name = "PrescriptionSaathi API - P95 Latency > 10s"
  combiner     = "OR"

  user_labels = {
    created-with-google-skill = "cloud-monitoring-alert-configuration"
    app                       = "prescription-saathi"
  }

  conditions {
    display_name = "Cloud Run P95 request latency > 10000ms"
    condition_prometheus_query_language {
      query = <<-EOT
        histogram_quantile(
          0.95,
          sum by (le, service_name) (
            rate(run_googleapis_com:request_latencies_bucket{service_name="${var.api_service_name}"}[5m])
          )
        ) > 10000
      EOT
      duration            = "300s"
      evaluation_interval = "60s"
    }
  }

  notification_channels = var.notification_channels
}

resource "google_monitoring_alert_policy" "api_memory_saturation" {
  project      = var.project_id
  display_name = "PrescriptionSaathi API - Memory Utilization >= 90%"
  combiner     = "OR"

  user_labels = {
    created-with-google-skill = "cloud-monitoring-alert-configuration"
    app                       = "prescription-saathi"
  }

  conditions {
    display_name = "Container memory utilization >= 90% (OOM prevention)"
    condition_prometheus_query_language {
      query = <<-EOT
        histogram_quantile(
          0.95,
          sum by (le, service_name) (
            rate(run_googleapis_com:container_memory_utilizations_bucket{service_name="${var.api_service_name}"}[5m])
          )
        ) >= 0.90
      EOT
      duration            = "300s"
      evaluation_interval = "60s"
    }
  }

  notification_channels = var.notification_channels
}
