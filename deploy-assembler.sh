# Used by deploy-gourmet.sh, on the server. A new release = the live one's files, shared on the disk (hard links), plus the changed files sent in the archive.
# (31 Dec 2026: 190 full copies of 158 MB had filled the disk.) Every file is then compared with the list made on the developer's computer: a wrong or missing file stops the deploy.
# assembler <live release> <new release> <unpacked archive>   the archive holds: gourmet/ (changed files only), liste.sha256 (every file of the site)
assembler() {
  local C="$1" N="$2" T="$3" f libre besoin
  [ ! -e "$N" ] || { echo "release $N already exists, stopped"; return 1; }
  besoin=$(( $(du -sm "$T" | cut -f1) + 60 )); mkdir -p "$(dirname "$N")"; libre=$(df -Pm "$(dirname "$N")" | awk 'NR==2 { print $4 }')
  [ "$libre" -ge "$besoin" ] || { echo "disk almost full: $libre MB left, $besoin MB needed, stopped, live copy untouched"; return 1; }
  if [ -d "$C" ]; then cp -al "$C" "$N" || return 1; else mkdir -p "$N"; fi
  # files that left the site, and the pages made on the server: removed from the new release only (the live one keeps its own link)
  (cd "$N" && find . -type f | sort) > "$T/avant.txt"; sed -E 's/^[0-9a-f]{64} [ *]//' "$T/liste.sha256" | sort > "$T/voulus.txt"
  comm -23 "$T/avant.txt" "$T/voulus.txt" | while IFS= read -r f; do rm -f -- "$N/$f"; done
  # a changed file: its link goes first, so the live copy is never written to
  (cd "$T/gourmet" && find . -type f) | while IFS= read -r f; do rm -f -- "$N/$f"; mkdir -p "$(dirname "$N/$f")"; mv -- "$T/gourmet/$f" "$N/$f" || exit 1; done || return 1
  (cd "$N" && sha256sum --quiet -c "$T/liste.sha256") || { echo "a file of the new release is wrong, stopped, live copy untouched"; return 1; }
  echo "release ready: $(wc -l < "$T/voulus.txt") files checked, $(du -sm --exclude=liste.sha256 "$T" | cut -f1) MB left in the archive"
}
