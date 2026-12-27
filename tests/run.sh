#!/bin/sh
# Runs the tests on the JavaScript engine that ships with macOS (the one Safari uses). Nothing to install.
cd "$(dirname "$0")" || exit 1
JSC=/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc
pids=""; status=0
for t in *.test.js; do "$JSC" -m "$t" & pids="$pids $!"; done
for p in $pids; do wait "$p" || status=1; done
exit $status
