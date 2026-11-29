# Kavcy v4.0 Self-Hosted Confidential Enclave Kit (Intel TDX / Confidential VM)
# Provision your own verifiable private sync & inference host with Terraform.

terraform {
  required_version = ">= 1.6.0"
  required_providers {
    google = {
      source  = "hashicorp/google"
      version = ">= 5.30.0"
    }
  }
}

variable "project_id" {
  type = string
}

variable "region" {
  type    = string
  default = "us-central1"
}

resource "google_compute_instance" "kavcy_tdx_enclave" {
  name         = "kavcy-confidential-enclave"
  machine_type = "c3-standard-4"
  zone         = "${var.region}-a"

  confidential_instance_config {
    confidential_instance_type = "TDX"
  }

  scheduling {
    on_host_maintenance = "TERMINATE"
  }

  boot_disk {
    initialize_params {
      image = "ubuntu-os-cloud/ubuntu-2404-lts-amd64"
      size  = 40
    }
  }

  network_interface {
    network = "default"
    access_config {}
  }

  metadata_startup_script = <<-EOT
    #!/bin/bash
    apt-get update && apt-get install -y nodejs npm git
    git clone https://github.com/kavichezliyanr/kavcy.git /opt/kavcy
    cd /opt/kavcy && npm ci && npm run build
    PORT=8080 NODE_ENV=production node server/index.mjs &
  EOT
}
