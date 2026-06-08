
#!/bin/bash

OUTFILE="all_files.txt"

# Directories to exclude
EXCLUDE_DIRS=("node_modules" ".git" ".history" ".history-files" ".agents" ".codex" "tests/.chrome-profile" "tests/.browser-profile" "tests/output" "data")

# Build find exclusions
FIND_EXCLUDES=()
for d in "${EXCLUDE_DIRS[@]}"; do
  FIND_EXCLUDES+=(-path "./$d" -prune -o)
done

# File extensions to include
EXTENSIONS=("js" "json" "css" "html" "csv" "sh" "md")

> "$OUTFILE"

count=0
for ext in "${EXTENSIONS[@]}"; do
  while IFS= read -r -d '' file; do
    # skip the output file itself
    [ "$file" = "./$OUTFILE" ] && continue
    echo "=== $file ===" >> "$OUTFILE"
    cat "$file" >> "$OUTFILE"
    echo "" >> "$OUTFILE"
    echo "" >> "$OUTFILE"
    count=$((count + 1))
  done < <(find . "${FIND_EXCLUDES[@]}" -type f -name "*.$ext" -print0 | sort -z)
done

bytes=$(wc -c < "$OUTFILE")
echo "Wrote $OUTFILE ($count files, $bytes bytes)"


