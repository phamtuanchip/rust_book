#!/usr/bin/env bash
# Tao package code/chapter-NN:  bash tools/new-chapter.sh 05 [dep = "x" ...]
set -e
n=$1; shift
d="$(dirname "$0")/../code/chapter-$n"
mkdir -p "$d/src/bin"
{
  echo '[package]'
  echo "name = \"chapter-$n\""
  echo 'version = "0.1.0"'
  echo 'edition.workspace = true'
  echo 'rust-version.workspace = true'
  echo 'publish.workspace = true'
  if [ $# -gt 0 ]; then echo; echo '[dependencies]'; for dep in "$@"; do echo "$dep"; done; fi
} > "$d/Cargo.toml"
