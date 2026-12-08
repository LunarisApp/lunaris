#!/bin/sh
set -eu
# Layout/key/bucket initialization resumes safely after interrupted first boots.
garage_config=$1
garage_cmd() { garage -c "$garage_config" "$@"; }
layout=$(garage_cmd layout show)
if echo "$layout" | grep -q "Current cluster layout version: 0"; then
  node_id=$(garage_cmd node id | cut -d@ -f1)
  garage_cmd layout assign -z local -c 1T "$node_id"
  garage_cmd layout apply --version 1
fi
if ! garage_cmd key info "$AWS_ACCESS_KEY_ID" >/dev/null 2>&1; then
  garage_cmd key import --yes -n lunaris "$AWS_ACCESS_KEY_ID" "$AWS_SECRET_ACCESS_KEY" >/dev/null
fi
if ! garage_cmd bucket info lunaris >/dev/null 2>&1; then
  garage_cmd bucket create lunaris
fi
garage_cmd bucket allow --read --write --owner lunaris --key "$AWS_ACCESS_KEY_ID"
