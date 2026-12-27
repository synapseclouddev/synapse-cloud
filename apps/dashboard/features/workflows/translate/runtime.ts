const UV = "0.14.0";

const UV_DIGESTS = {
  "x86_64-pc-windows-msvc": "4599e5fcab7f4eb1c1524c2ead0a95f825971b5d32015cdc22477193b4b7e27f",
  "aarch64-pc-windows-msvc": "8499027486706f43a068b484e8ff22cc2eafe84d9207da46de848832544ff404",
  "x86_64-apple-darwin": "07fdb9ee2c47f75a690aa112499a47795d16f4d4c6003e1fb039d129a7f75f45",
  "aarch64-apple-darwin": "9f29a3f22aff771cb5695eb5e3f77e359177e6d09ea0278b0aa3928ec6b63fb1",
  "x86_64-unknown-linux-gnu": "5ef099434875a9c9178db4c6d058b829f9b0619aaf9258ee38dec848acc216b9",
  "aarch64-unknown-linux-gnu": "8c02faed8eca1fba99194a9ee56c4795ff78d894bb28559cc2898257d7a88fef",
  "x86_64-unknown-linux-musl": "faea6f7a44be208b108a0356a889cad02491e558920276c8622cf8c9d2caca08",
  "aarch64-unknown-linux-musl": "b2e6fd5c9810c7a510850c23d53b673c46c38cbdf88c20c20a4e2f2fcc6c699c",
};

export const PRELUDE = String.raw`
sy_ok() { [ "$sy_code" = 0 ]; }

sy_begin() { echo; echo "==> $1"; }

sy_files() { for sy_f in env path output state; do : > "$sy_root/f/$sy_f"; done; }

sy_mark() {
  [ -n "$1" ] || return 0
  mkdir -p "$sy_root/s/$1"
  printf %s "$2" > "$sy_root/s/$1/.outcome"
  printf %s "$3" > "$sy_root/s/$1/.conclusion"
}

sy_skip() { echo; echo "==> $1 (skipped)"; sy_mark "$2" skipped skipped; }

sy_end() {
  sy_load sy_put_env < "$sy_root/f/env"
  sy_paths < "$sy_root/f/path"
  sy_key_id=$2
  sy_load sy_put_output < "$sy_root/f/output"
  sy_files

  if [ "$1" = 0 ]; then
    sy_mark "$2" success success
  elif [ "$3" = 1 ]; then
    echo "Exit code $1, allowed by the pipeline"
    sy_mark "$2" failure success
  else
    echo "Exit code $1"
    sy_mark "$2" failure failure
    sy_ok && sy_code=$1
  fi

  return 0
}

sy_enter() { sy_stack="$sy_code $sy_stack"; sy_code=0; }

sy_leave() {
  sy_inner=$sy_code
  sy_code=@{sy_stack%% *}
  sy_stack=@{sy_stack#* }
  sy_end "$sy_inner" "$1" "$2"
}

sy_load() {
  while IFS= read -r sy_line || [ -n "$sy_line" ]; do
    sy_line=@{sy_line%"$sy_cr"}
    sy_key=@{sy_line%%=*}

    case $sy_key in
      *'<<'*)
        sy_mark_end=@{sy_line#*<<}
        sy_key=@{sy_line%%<<*}
        sy_value=
        sy_glue=

        while IFS= read -r sy_line; do
          sy_line=@{sy_line%"$sy_cr"}
          [ "$sy_line" = "$sy_mark_end" ] && break
          sy_value=$sy_value$sy_glue$sy_line
          sy_glue=$sy_nl
        done
        ;;
      "$sy_line") continue ;;
      *) sy_value=@{sy_line#*=} ;;
    esac

    "$1" "$sy_key" "$sy_value"
  done
}

sy_put_env() {
  case $1 in
    '' | [0-9]* | *[!A-Za-z0-9_]*) echo "Ignored the variable $1: the shell cannot hold this name" ;;
    *) export "$1=$2"; sy_names="$sy_names $1" ;;
  esac
}

sy_put_output() {
  case $1 in
    '' | .* | *[!A-Za-z0-9_.-]*) return 0 ;;
  esac

  [ -n "$sy_key_id" ] || return 0
  mkdir -p "$sy_root/s/$sy_key_id"
  printf %s "$2" > "$sy_root/s/$sy_key_id/$1"
}

sy_get() { cat "$sy_root/s/$1/$2" 2>/dev/null || :; }

sy_paths() {
  while IFS= read -r sy_line || [ -n "$sy_line" ]; do
    sy_line=@{sy_line%"$sy_cr"}
    [ -z "$sy_line" ] || sy_prepend "$sy_line"
  done
}

sy_prepend() {
  if [ "$RUNNER_OS" = Windows ]; then
    sy_dir=$(printf '%s\n' "$1" | sed -e 's|\\|/|g' -e 's|^/\([A-Za-z]\)/|\1:/|')
    export PATH="$sy_dir;$PATH"
  else
    export PATH="$1:$PATH"
  fi
}

sy_text() { printf %s "$1" | tr '\001' '\\'; }

sy_same() { [ "$(printf %s "$1" | tr '[:upper:]' '[:lower:]')" = "$(printf %s "$2" | tr '[:upper:]' '[:lower:]')" ]; }

sy_match() {
  sy_a=$(printf %s "$2" | tr '[:upper:]' '[:lower:]')
  sy_b=$(printf %s "$3" | tr '[:upper:]' '[:lower:]')

  case $1 in
    contains) case $sy_a in *"$sy_b"*) return 0 ;; esac ;;
    startswith) case $sy_a in "$sy_b"*) return 0 ;; esac ;;
    endswith) case $sy_a in *"$sy_b") return 0 ;; esac ;;
  esac

  return 1
}

sy_bash() {
  if [ "$RUNNER_OS" = Windows ]; then
    sy_git=$(git --exec-path 2>/dev/null)
    sy_git=@{sy_git%/*/libexec/*}/bin/bash.exe

    [ -f "$sy_git" ] || exec sh -e -o pipefail "$1"

    [ "$2" = strict ] && exec "$sy_git" --noprofile --norc -eo pipefail "$1"
    exec "$sy_git" -e "$1"
  fi

  command -v bash > /dev/null 2>&1 || exec sh -e "$1"

  [ "$2" = strict ] && exec bash --noprofile --norc -eo pipefail "$1"
  exec bash -e "$1"
}

sy_powershell() {
  command -v pwsh > /dev/null 2>&1 && exec pwsh -NoLogo -NoProfile -NonInteractive -ExecutionPolicy Bypass -File "$1"
  exec powershell -NoLogo -NoProfile -NonInteractive -ExecutionPolicy Bypass -File "$1"
}

sy_cmd() {
  sed 's/$/\r/' "$1" > "$1.cmd"
  exec cmd /D /C "$(printf %s "$1.cmd" | tr / '\\')"
}

sy_need() {
  command -v "$1" > /dev/null 2>&1 && return 0

  if [ "$sy_image" = 1 ]; then
    echo "Installing $1 in the container"
    { command -v apk > /dev/null && apk add --no-cache "$1" ca-certificates; } ||
      { command -v apt-get > /dev/null && apt-get update -qq && DEBIAN_FRONTEND=noninteractive apt-get install -y -qq "$1" ca-certificates; } ||
      { command -v microdnf > /dev/null && microdnf install -y "$1"; } ||
      { command -v dnf > /dev/null && dnf install -y "$1"; } ||
      { command -v yum > /dev/null && yum install -y "$1"; }
  fi > /dev/null

  command -v "$1" > /dev/null 2>&1 || { echo "This node needs $1: install it and run the workflow again"; return 1; }
}

sy_download() {
  sy_need curl && curl -fsSL --proto '=https' --retry 3 --connect-timeout 30 -o "$2" "$1"
}

sy_verify() {
  if command -v sha256sum > /dev/null 2>&1; then
    sy_sum=$(sha256sum "$1")
  else
    sy_sum=$(shasum -a 256 "$1")
  fi

  [ "@{sy_sum%% *}" = "$2" ] || { echo "The checksum of $1 is wrong"; return 1; }
}

sy_unpack() {
  case $1 in
    *.zip) unzip -q "$1" -d "$2" ;;
    *) tar -xzf "$1" -C "$2" ;;
  esac
}

sy_keep() {
  [ -d "$2" ] && return 0
  mkdir -p "$sy_tools"
  mv "$1" "$2" 2>/dev/null
  [ -d "$2" ]
}

sy_musl() { [ "$RUNNER_OS" = Linux ] && ls /lib/ld-musl-* > /dev/null 2>&1; }

sy_git() {
  HOME=$sy_home GIT_TERMINAL_PROMPT=0 GCM_INTERACTIVE=never GIT_CONFIG_COUNT=3 \
    GIT_CONFIG_KEY_0=core.autocrlf GIT_CONFIG_VALUE_0=false \
    GIT_CONFIG_KEY_1=core.longpaths GIT_CONFIG_VALUE_1=true \
    GIT_CONFIG_KEY_2=safe.directory GIT_CONFIG_VALUE_2='*' git "$@"
}

sy_clone() {
  sy_need git && mkdir -p "$3" && cd "$3" && sy_git init -q . &&
    { sy_git remote set-url origin "$1" 2>/dev/null || sy_git remote add origin "$1"; } || return 1

  sy_ref=@{2:-HEAD}
  sy_depth=$4

  if [ "$sy_depth" = 0 ]; then
    sy_git fetch -q --prune --tags origin '+refs/heads/*:refs/remotes/origin/*' || return 1
    set --
  else
    set -- "--depth=$sy_depth"
  fi

  sy_git fetch -q "$@" origin "$sy_ref" || return 1

  case $sy_ref in
    refs/heads/*) sy_branch=@{sy_ref#refs/heads/} ;;
    HEAD) sy_branch=$(sy_git ls-remote --symref origin HEAD | sed -n 's|^ref: refs/heads/\([^[:space:]]*\).*|\1|p') ;;
    *) sy_branch=$(sy_git ls-remote --heads origin "refs/heads/$sy_ref" | sed -n 's|.*refs/heads/||p') ;;
  esac

  if [ -n "$sy_branch" ]; then
    sy_git update-ref "refs/remotes/origin/$sy_branch" FETCH_HEAD &&
      sy_git checkout -q --force -B "$sy_branch" "refs/remotes/origin/$sy_branch"
  else
    sy_git checkout -q --force --detach FETCH_HEAD
  fi
}

sy_hash() {
  for sy_f in "$@"; do
    find "$GITHUB_WORKSPACE" -type f -path "$GITHUB_WORKSPACE/$sy_f"
  done | sort -u | while IFS= read -r sy_f; do
    cat "$sy_f"
  done | { sha256sum 2>/dev/null || shasum -a 256; } | cut -d ' ' -f 1
}

sy_checkout() {
  (
    sy_clone "$1" "$2" "$3" "$4" || exit 1

    case $5 in
      true) sy_deep= ;;
      recursive) sy_deep=--recursive ;;
      *) exit 0 ;;
    esac

    sy_git submodule sync -q $sy_deep || exit 1

    if [ "$4" = 0 ]; then
      sy_git submodule update -q --init --force $sy_deep
    else
      sy_git submodule update -q --init --force --depth=1 $sy_deep
    fi
  ) || return 1

  sy_commit=$(cd "$3" && sy_git rev-parse HEAD) || return 1
  echo "Checked out $sy_commit"

  { [ "$6" = 1 ] && export GITHUB_SHA="$sy_commit" GIT_COMMIT="$sy_commit"; } || :
}

sy_action() {
  [ -d "$sy_root/a/$3" ] && return 0

  echo "Downloading the action $1@$2"
  (sy_clone "https://github.com/$1.git" "$2" "$sy_root/a/$3" 1) || { rm -rf "$sy_root/a/$3"; return 1; }
}

sy_node_find() {
  curl -fsSL --proto '=https' --retry 3 https://nodejs.org/dist/index.tab | awk -F '\t' -v want="$1" '
    BEGIN {
      want = tolower(want)
      sub(/^[v^~= ]+/, "", want)
      gsub(/(\.[x*])+$/, "", want)
      any = want == "" || want == "*" || want == "x" || want == "latest" || want == "current" || want == "node"
      least = want ~ /^>=? *[0-9.]+$/ ? substr(want, match(want, /[0-9]/)) + 0 : 0
      name = want ~ /^lts\// ? substr(want, 5) : ""
      lts = want == "lts" || name == "*"
    }
    NR > 1 && $1 !~ /-/ {
      version = substr($1, 2)
      split(version, part, ".")

      if (any || (least && part[1] + 0 >= least) || (lts && $10 != "-") || (name != "" && tolower($10) == name) || version == want || index(version, want ".") == 1) {
        if (!found) { found = 1; print version }
      }
    }'
}

sy_node() {
  if sy_musl; then
    { [ "$sy_image" = 1 ] && apk add --no-cache nodejs npm > /dev/null; } || { echo "Node.js has no download for this Linux"; return 1; }
    sy_node_bin=/usr/bin
    return 0
  fi

  sy_need curl || return 1
  sy_v=$(sy_node_find "$1")
  [ -n "$sy_v" ] || { echo "No Node.js version matches $1"; return 1; }

  sy_cpu=x64
  [ "$RUNNER_ARCH" = ARM64 ] && sy_cpu=arm64

  case $RUNNER_OS in
    Windows) sy_name=node-v$sy_v-win-$sy_cpu; sy_ext=zip; sy_sub= ;;
    macOS) sy_name=node-v$sy_v-darwin-$sy_cpu; sy_ext=tar.gz; sy_sub=/bin ;;
    *) sy_name=node-v$sy_v-linux-$sy_cpu; sy_ext=tar.gz; sy_sub=/bin ;;
  esac

  if [ ! -d "$sy_tools/$sy_name" ]; then
    echo "Downloading Node.js $sy_v"
    sy_work=$sy_root/d/node
    rm -rf "$sy_work" && mkdir -p "$sy_work" &&
      sy_download "https://nodejs.org/dist/v$sy_v/$sy_name.$sy_ext" "$sy_work/$sy_name.$sy_ext" &&
      sy_download "https://nodejs.org/dist/v$sy_v/SHASUMS256.txt" "$sy_work/sums" &&
      sy_verify "$sy_work/$sy_name.$sy_ext" "$(awk -v f="$sy_name.$sy_ext" '$2 == f { print $1 }' "$sy_work/sums")" &&
      sy_unpack "$sy_work/$sy_name.$sy_ext" "$sy_work" &&
      sy_keep "$sy_work/$sy_name" "$sy_tools/$sy_name" || return 1
  fi

  sy_node_bin=$sy_tools/$sy_name$sy_sub
}

sy_setup_node() {
  sy_node "$1" && sy_prepend "$sy_node_bin" && echo "Node.js $(node --version)" &&
    printf 'node-version=%s\n' "$(node --version)" > "$sy_root/f/output"
}

sy_runtime() {
  eval "sy_js=\@{sy_js_$1-}"
  [ -n "$sy_js" ] && return 0

  sy_node "$1" || return 1
  sy_js=$sy_node_bin/node
  [ "$RUNNER_OS" = Windows ] && sy_js=$sy_js.exe
  eval "sy_js_$1=\$sy_js"
}

sy_javascript() {
  sy_file=$2
  sy_kept=$sy_root/p/$1
  shift 2

  for sy_f in "$sy_kept"/*; do
    [ -f "$sy_f" ] && set -- "$@" "STATE_@{sy_f##*/}=$(cat "$sy_f")"
  done

  exec env "$@" "$sy_js" "$sy_file"
}

sy_put_state() {
  case $1 in
    '' | .* | *[!A-Za-z0-9_.-]*) return 0 ;;
  esac

  printf %s "$2" > "$sy_root/p/$sy_state_id/$1"
}

sy_state() {
  sy_state_id=$1
  mkdir -p "$sy_root/p/$1"
  sy_load sy_put_state < "$sy_root/f/state"
}

sy_docker() {
  for sy_n in $sy_names; do
    set -- -e "$sy_n" "$@"
  done

  exec docker run --rm --workdir /github/workspace \
    -v "$GITHUB_WORKSPACE:/github/workspace" -v "$sy_root/f:/github/file_commands" -v "$RUNNER_TEMP:/github/runner_temp" "$@"
}

sy_service() {
  sy_n=$1
  shift

  echo "Starting the service $sy_n"
  docker run -d --rm --name "$sy_run-$sy_n" "$@" > /dev/null || return 1

  sy_wait=0

  while [ "$sy_wait" -lt 120 ]; do
    case $(docker inspect -f '{{if .State.Health}}{{.State.Health.Status}}{{else}}ready{{end}}' "$sy_run-$sy_n" 2>&1) in
      ready | healthy) return 0 ;;
      starting) sleep 2; sy_wait=$((sy_wait + 2)) ;;
      *) break ;;
    esac
  done

  echo "The service $sy_n did not start"
  docker logs "$sy_run-$sy_n"
  return 1
}

sy_port() { docker port "$sy_run-$1" "$2" | sed -n '1s/.*://p'; }

sy_uv() {
  sy_uv_bin=$sy_tools/uv-@UV@
  [ -d "$sy_uv_bin" ] && return 0

  sy_cpu=x86_64
  [ "$RUNNER_ARCH" = ARM64 ] && sy_cpu=aarch64

  case $RUNNER_OS in
    Windows) sy_target=$sy_cpu-pc-windows-msvc; sy_ext=zip ;;
    macOS) sy_target=$sy_cpu-apple-darwin; sy_ext=tar.gz ;;
    *) sy_target=$sy_cpu-unknown-linux-gnu; sy_ext=tar.gz; sy_musl && sy_target=$sy_cpu-unknown-linux-musl ;;
  esac

  case $sy_target in
@DIGESTS@
  esac

  echo "Downloading uv @UV@"
  sy_work=$sy_root/d/uv
  rm -rf "$sy_work" && mkdir -p "$sy_work/out" &&
    sy_download "https://github.com/astral-sh/uv/releases/download/@UV@/uv-$sy_target.$sy_ext" "$sy_work/uv.$sy_ext" &&
    sy_verify "$sy_work/uv.$sy_ext" "$sy_digest" &&
    sy_unpack "$sy_work/uv.$sy_ext" "$sy_work/out" || return 1

  [ -d "$sy_work/out/uv-$sy_target" ] && { sy_keep "$sy_work/out/uv-$sy_target" "$sy_uv_bin"; return; }
  sy_keep "$sy_work/out" "$sy_uv_bin"
}

sy_python() {
  sy_verb=$1
  shift

  UV_PYTHON_INSTALL_DIR=$sy_root/c/python UV_PYTHON_CACHE_DIR=$sy_tools/python-archives UV_CACHE_DIR=$sy_tools/uv-cache \
    "$sy_uv_bin/uv" python "$sy_verb" --no-config --managed-python "$@"
}

sy_setup_python() {
  sy_uv || return 1

  sy_list=$(printf '%s\n' "$1" | sed -e 's/#.*//' -e 's/^[[:space:]]*//' -e 's/[[:space:]]*$//' -e 's/\(\.[x*]\)*$//' -e 's/^x$/3/' -e 's/-dev$//' -e 's/^pypy-\{0,1\}/pypy@/' -e 's/^graalpy-\{0,1\}/graalpy@/' -e 's/ \{1,\}\([<>=]\)/,\1/g' | awk 'NF { line[++n] = $0 } END { while (n) print line[n--] }' | tr ' ' '_')

  for sy_v in @{sy_list:-3}; do
    sy_python install -q --no-bin "$sy_v" || return 1
    sy_env=$(sy_python find --resolve-links "$sy_v" | tr '\\' /)
    [ -n "$sy_env" ] || return 1
    sy_env=@{sy_env%/*}
    find "$sy_root/c/python" -name EXTERNALLY-MANAGED -exec rm -f {} +

    if [ "$RUNNER_OS" = Windows ]; then
      printf '#!/bin/sh\nexec python "$@"\n' > "$sy_env/python3"
      sy_prepend "$sy_env/Scripts"
    fi

    sy_prepend "$sy_env"
  done

  python --version && {
    printf 'python-version=%s\n' "$(python -c 'import platform; print(platform.python_version())')"
    printf 'python-path=%s\n' "$(python -c 'import sys; print(sys.executable)')"
    echo 'cache-hit='
  } > "$sy_root/f/output"
}

sy_publish() { printf '::synapse-output::%s::%s\n' "$1" "$(printf %s "$2" | base64 | tr -d '\r\n')"; }

sy_fork() {
  sy_root=$sy_root/b$1
  RUNNER_TEMP=$sy_root/t
  mkdir -p "$sy_root/t" "$sy_root/f" "$sy_root/s" "$sy_root/p" "$sy_root/d"
  sy_files
}
`
  .replaceAll("@{", "${")
  .replaceAll("@UV@", UV)
  .replace(
    "@DIGESTS@",
    Object.entries(UV_DIGESTS)
      .map(([target, digest]) => `    ${target}) sy_digest=${digest} ;;`)
      .join("\n"),
  );
