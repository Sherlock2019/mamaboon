#!/usr/bin/env bash
# Prints a one-time link (24 h) to choose or reset the MamaBoon Gourmet admin password.
exec "$HOME/sshaws.sh" -o BatchMode=yes sudo /usr/local/sbin/mamaboon-lien
