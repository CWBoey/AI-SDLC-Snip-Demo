#!/usr/bin/env pwsh
$here = Split-Path $MyInvocation.MyCommand.Definition -Parent
node "$here\cli.js" $args
exit $LASTEXITCODE
