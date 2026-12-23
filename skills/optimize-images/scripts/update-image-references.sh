#!/bin/bash
# update-image-references.sh - Point image references at their converted versions
#
# A reference changes only when the converted file really exists next to the
# original. Every other local reference is left as it is and listed.

set -e
set -o pipefail

if [ $# -lt 2 ]; then
  echo "Usage: update-image-references.sh <src_dir> <old_ext> [new_ext] [asset_root]" >&2
  echo "Example: update-image-references.sh src/ png webp" >&2
  echo "asset_root: folder that /absolute paths start from (default: nearest public/)" >&2
  echo "DRY_RUN=true lists the changes without writing them" >&2
  exit 1
fi

SRC_DIR="$1"
OLD_EXT="${2#.}"
NEW_EXT="${3:-webp}"
NEW_EXT="${NEW_EXT#.}"
ASSET_ROOT="${4:-}"

if [ ! -d "$SRC_DIR" ]; then
  echo "Error: Source directory not found: $SRC_DIR" >&2
  exit 1
fi

if [[ ! "$OLD_EXT" =~ ^[A-Za-z0-9]+$ || ! "$NEW_EXT" =~ ^[A-Za-z0-9]+$ || "$OLD_EXT" == "$NEW_EXT" ]]; then
  echo "Error: Extensions must be two different names such as png and webp" >&2
  exit 1
fi

if [ -n "$ASSET_ROOT" ]; then
  if [ ! -d "$ASSET_ROOT" ]; then
    echo "Error: Asset root not found: $ASSET_ROOT" >&2
    exit 1
  fi
  ASSET_ROOT="$(CDPATH= cd -- "$ASSET_ROOT" && pwd -P)"
fi

if ! command -v perl &> /dev/null; then
  echo "Error: perl not found (it comes with macOS and most Linux systems)" >&2
  exit 1
fi

# perl rather than sed: BSD and GNU sed differ, and neither can check files
read -r -d '' PROGRAM <<'PERL' || true
use strict;
use warnings;

my ($root, $label, $old, $new, $asset_root, $dry_run) = @ARGV;
$label =~ s{/+$}{};
my $has_ext = qr/\.\Q$old\E(?![A-Za-z0-9])/;
my ($files, $refs, $failed) = (0, 0, 0);
my (@changed, @left);

# Folder that /absolute paths start from: the nearest public/ going up from the file
my %public;
sub public_root {
  my ($dir) = @_;
  return $asset_root if $asset_root ne '';
  return $public{$dir} if exists $public{$dir};
  my $found = '';
  for (my $d = $dir; $d ne ''; $d =~ s{/[^/]*$}{}) {
    if (-d "$d/public") { $found = "$d/public"; last }
    last if -e "$d/.git";
  }
  return $public{$dir} = $found;
}

# Returns (offset of the old extension in $raw, reason); an empty reason means
# "change it", an undefined offset means "not a local image path"
sub check {
  my ($raw, $dir) = @_;
  return if $raw =~ m{^\s*(?:[A-Za-z][A-Za-z0-9+.-]*:|//)};
  my ($at, $reason);
  while ($raw =~ /\.\Q$old\E(?=\s*$|[?#])/g) {
    my $pos = $-[0];
    my $path = substr($raw, 0, $pos);
    $path =~ s/^\s+//;
    $path =~ s/\\(.)/$1/gs;
    next if $path eq '';
    my $base = $path =~ m{^/} ? public_root($dir) : $dir;
    (my $decoded = $path) =~ s/%([0-9A-Fa-f]{2})/chr hex $1/ge;
    my $why = 'no such file';
    if ($path =~ m{^/} && $base eq '') {
      $why = 'no public/ folder found, pass asset_root';
    } else {
      for my $p ($decoded eq $path ? ($path) : ($path, $decoded)) {
        next if $p =~ /\0/;
        my $stem = "$base/$p";
        if (-f "$stem.$new") {
          # hero.png and hero.jpg share hero.webp: no telling which one it shows
          my @twins = grep { $_ ne $old && -f "$stem.$_" } qw(png jpg jpeg);
          return ($pos, '') unless @twins && -f "$stem.$old";
          $why = "also exists as .$twins[0], .$new could be either";
          last;
        }
        if (-f "$stem.$old") { $why = "not converted, no .$new file"; last }
      }
    }
    ($at, $reason) = ($pos, $why) unless defined $at;
  }
  return ($at, $reason);
}

# Splits a srcset value into [offset, url]; empty when it is not a srcset
sub srcset {
  my ($raw, $is_attribute) = @_;
  my (@urls, $described);
  pos($raw) = 0;
  while ($raw =~ /\G[\s,]*([^\s,]\S*)/gc) {
    my ($at, $url) = ($-[1], $1);
    push @urls, [$at, $url];
    if ($url =~ s/,+$//) { $urls[-1][1] = $url; next }
    $raw =~ /\G\s*([^,]*)(?:,|$)/gc or return;
    my $descriptor = $1;
    $descriptor =~ s/\s+$//;
    next if $descriptor eq '';
    return unless $descriptor =~ /^(?:\d+w(?:\s+\d+h)?|\d*\.?\d+x)$/;
    $described = 1;
  }
  return $described || $is_attribute ? @urls : ();
}

local $/ = "\0";
FILE: while (my $file = <STDIN>) {
  chomp $file;
  $file =~ s{^\./}{};
  my $path = "$root/$file";
  my $name = "$label/$file";
  (my $dir = $path) =~ s{/[^/]*$}{};
  my $fh;
  if (!open $fh, '<:raw', $path) {
    print STDERR "Error: Cannot read $name: $!\n";
    $failed = 1;
    next;
  }
  my $text = do { local $/; <$fh> };
  close $fh;
  next unless defined $text && $text =~ $has_ext;

  my (%edit, %seen);
  my $visit = sub {
    my ($start, $raw, $joined) = @_;
    return unless $raw =~ $has_ext;
    my ($at, $reason);
    if ($joined && $raw =~ /\.\Q$old\E(?=\s*$|[?#])/) {
      ($at, $reason) = ($-[0], 'joined to other text with +');
    } else {
      ($at, $reason) = check($raw, $dir);
    }
    return unless defined $at;
    $at += $start;
    return if $seen{$at}++;
    my $line = 1 + (substr($text, 0, $at) =~ tr/\n//);
    $raw =~ s/^\s+|\s+$//g;
    if ($reason eq '') { $edit{$at} = "  $name:$line  $raw\n" }
    else { push @left, "  $name:$line  $raw  ($reason)\n" }
  };

  # url(...) without quotes
  while ($text =~ /(?<![\w\$.-])url\(((?:[^()\\"'`]++|\\.|\([^()"'`\n]*\))*+)\)/gi) {
    $visit->($-[1], $1);
  }

  # Whole quoted strings, and srcset lists inside them. Each quote is tried as
  # an opening one, so an apostrophe in plain text cannot shift the pairing.
  while ($text =~ /(\\?)(["'`])/g) {
    my ($open, $from, $escaped, $q) = ($-[0], pos $text, $1 ne '', $2);
    my $body = $escaped
      ? qr/\G([^\\$q]*+(?:\\(?!$q).[^\\$q]*+)*+)\\$q/s
      : qr/\G([^\\$q]*+(?:\\.[^\\$q]*+)*+)$q/s;
    if ($text =~ /$body/gc) {
      my ($raw, $end) = ($1, pos $text);
      if ($raw =~ $has_ext) {
        my $before = substr($text, $open > 40 ? $open - 40 : 0, $open > 40 ? 40 : $open);
        my @urls = srcset($raw, $before =~ /srcset\s*=\s*\{?\s*$/i);
        if (@urls) {
          $visit->($from + $_->[0], $_->[1]) for @urls;
          pos($text) = $end;
          next;
        }
        if ($raw =~ /^[^\n]*\.\Q$old\E(?:[?#][^\n]*|\s*)$/) {
          $visit->($from, $raw, $before =~ /(?<!\+)\+\s*$/);
          # A string holding more quotes may be markup: look inside it too
          pos($text) = $raw =~ /["'`]/ ? $from : $end;
          next;
        }
      }
    }
    pos($text) = $from;
  }

  # HTML attributes without quotes, for markup inside template strings
  while ($text =~ /\s(?:src|href|poster)=([^\s"'`<>={}]+)/gi) {
    my ($start, $raw, $end) = ($-[1], $1, $+[1]);
    next unless $raw =~ $has_ext;
    my $context = substr($text, $start > 2000 ? $start - 2000 : 0, $start > 2000 ? 2000 : $start);
    next unless $context =~ /<(?:img|source|video|image|link|a)\s[^<>]*$/i;
    $raw =~ s{/$}{} if substr($text, $end, 1) eq '>';
    $visit->($start, $raw);
  }

  next unless %edit;
  my @at = sort { $a <=> $b } keys %edit;
  if (!$dry_run) {
    substr($text, $_, 1 + length $old) = ".$new" for reverse @at;
    my $out;
    if (!open $out, '+<:raw', $path) {
      print STDERR "Error: Cannot write $name: $!\n";
      $failed = 1;
      next FILE;
    }
    truncate $out, 0;
    if (!((print {$out} $text) && close $out)) {
      print STDERR "Error: Writing $name failed: $!\n";
      $failed = 1;
      next FILE;
    }
  }
  print STDERR $dry_run ? "Would update: $name\n" : "Updated: $name\n";
  print STDERR @edit{@at};
  $files++;
  $refs += @at;
}

if (@left) {
  print STDERR "Left unchanged, check these by hand:\n", @left;
}
printf STDERR "✓ %s %d files (%d references changed, %d left unchanged)\n",
  $dry_run ? 'Would update' : 'Updated', $files, $refs, scalar @left;
exit $failed;
PERL

DRY=""
if [ "$DRY_RUN" = "true" ]; then DRY=1; fi
ROOT="$(CDPATH= cd -- "$SRC_DIR" && pwd -P)"

# Dependencies and build output are never touched
(
  cd -- "$ROOT"
  find . -mindepth 1 -type d \( -name node_modules -o -name .git -o -name dist -o -name build \
    -o -name out -o -name .next -o -name .nuxt -o -name .output -o -name .svelte-kit \
    -o -name .turbo -o -name .cache -o -name .vercel -o -name .netlify -o -name coverage \
    -o -name storybook-static \) -prune \
    -o -type f \( -name "*.tsx" -o -name "*.ts" -o -name "*.jsx" -o -name "*.js" -o -name "*.css" \) -print0
) | LC_ALL=C perl -e "$PROGRAM" -- "$ROOT" "$SRC_DIR" "$OLD_EXT" "$NEW_EXT" "$ASSET_ROOT" "$DRY"
