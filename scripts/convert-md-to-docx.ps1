param(
  [Parameter(Mandatory = $true)]
  [string]$InputPath,

  [Parameter(Mandatory = $true)]
  [string]$OutputPath
)

$ErrorActionPreference = 'Stop'

function Escape-Xml([string]$text) {
  if ($null -eq $text) { return '' }
  return [System.Security.SecurityElement]::Escape($text)
}

function RunXml([string]$text, [string]$style = 'normal') {
  $escaped = Escape-Xml $text
  switch ($style) {
    'h1' { return "<w:r><w:rPr><w:rFonts w:ascii='Microsoft YaHei' w:eastAsia='Microsoft YaHei' w:hAnsi='Microsoft YaHei'/><w:b/><w:sz w:val='36'/></w:rPr><w:t xml:space='preserve'>$escaped</w:t></w:r>" }
    'h2' { return "<w:r><w:rPr><w:rFonts w:ascii='Microsoft YaHei' w:eastAsia='Microsoft YaHei' w:hAnsi='Microsoft YaHei'/><w:b/><w:sz w:val='30'/></w:rPr><w:t xml:space='preserve'>$escaped</w:t></w:r>" }
    'h3' { return "<w:r><w:rPr><w:rFonts w:ascii='Microsoft YaHei' w:eastAsia='Microsoft YaHei' w:hAnsi='Microsoft YaHei'/><w:b/><w:sz w:val='25'/></w:rPr><w:t xml:space='preserve'>$escaped</w:t></w:r>" }
    'code' { return "<w:r><w:rPr><w:rFonts w:ascii='Consolas' w:eastAsia='Microsoft YaHei' w:hAnsi='Consolas'/><w:sz w:val='20'/></w:rPr><w:t xml:space='preserve'>$escaped</w:t></w:r>" }
    default { return "<w:r><w:rPr><w:rFonts w:ascii='Microsoft YaHei' w:eastAsia='Microsoft YaHei' w:hAnsi='Microsoft YaHei'/><w:sz w:val='21'/></w:rPr><w:t xml:space='preserve'>$escaped</w:t></w:r>" }
  }
}

function InlineRuns([string]$text, [string]$baseStyle = 'normal') {
  $result = New-Object System.Text.StringBuilder
  $pattern = '(\*\*[^*]+\*\*|`[^`]+`)'
  $pos = 0

  foreach ($match in [regex]::Matches($text, $pattern)) {
    if ($match.Index -gt $pos) {
      [void]$result.Append((RunXml $text.Substring($pos, $match.Index - $pos) $baseStyle))
    }

    $token = $match.Value
    if ($token.StartsWith('**')) {
      $inner = $token.Substring(2, $token.Length - 4)
      $escaped = Escape-Xml $inner
      [void]$result.Append("<w:r><w:rPr><w:rFonts w:ascii='Microsoft YaHei' w:eastAsia='Microsoft YaHei' w:hAnsi='Microsoft YaHei'/><w:b/><w:sz w:val='21'/></w:rPr><w:t xml:space='preserve'>$escaped</w:t></w:r>")
    } elseif ($token.StartsWith('`')) {
      $inner = $token.Substring(1, $token.Length - 2)
      [void]$result.Append((RunXml $inner 'code'))
    }

    $pos = $match.Index + $match.Length
  }

  if ($pos -lt $text.Length) {
    [void]$result.Append((RunXml $text.Substring($pos) $baseStyle))
  }

  return $result.ToString()
}

function ParagraphXml([string]$text, [string]$kind = 'normal') {
  $pPr = ''
  $runs = ''

  switch ($kind) {
    'h1' {
      $pPr = "<w:pPr><w:pStyle w:val='Heading1'/><w:spacing w:before='220' w:after='160'/></w:pPr>"
      $runs = RunXml $text 'h1'
    }
    'h2' {
      $pPr = "<w:pPr><w:pStyle w:val='Heading2'/><w:spacing w:before='200' w:after='120'/></w:pPr>"
      $runs = RunXml $text 'h2'
    }
    'h3' {
      $pPr = "<w:pPr><w:pStyle w:val='Heading3'/><w:spacing w:before='160' w:after='80'/></w:pPr>"
      $runs = RunXml $text 'h3'
    }
    'bullet' {
      $pPr = "<w:pPr><w:ind w:left='480' w:hanging='240'/><w:spacing w:after='80'/></w:pPr>"
      $runs = InlineRuns ("• " + $text)
    }
    'number' {
      $pPr = "<w:pPr><w:ind w:left='480' w:hanging='240'/><w:spacing w:after='80'/></w:pPr>"
      $runs = InlineRuns $text
    }
    'code' {
      $pPr = "<w:pPr><w:shd w:fill='F5F7FA'/><w:spacing w:after='40'/></w:pPr>"
      $runs = RunXml $text 'code'
    }
    default {
      $pPr = "<w:pPr><w:spacing w:after='100'/><w:jc w:val='both'/></w:pPr>"
      $runs = InlineRuns $text
    }
  }

  return "<w:p>$pPr$runs</w:p>"
}

function Parse-TableRow([string]$line) {
  $trimmed = $line.Trim()
  if ($trimmed.StartsWith('|')) { $trimmed = $trimmed.Substring(1) }
  if ($trimmed.EndsWith('|')) { $trimmed = $trimmed.Substring(0, $trimmed.Length - 1) }
  return $trimmed.Split('|') | ForEach-Object { $_.Trim() }
}

function Is-TableSeparator([string]$line) {
  return $line.Trim() -match '^\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$'
}

function TableXml([array]$rows) {
  $sb = New-Object System.Text.StringBuilder
  [void]$sb.Append("<w:tbl><w:tblPr><w:tblStyle w:val='TableGrid'/><w:tblW w:w='0' w:type='auto'/><w:tblBorders><w:top w:val='single' w:sz='4' w:space='0' w:color='D0D7DE'/><w:left w:val='single' w:sz='4' w:space='0' w:color='D0D7DE'/><w:bottom w:val='single' w:sz='4' w:space='0' w:color='D0D7DE'/><w:right w:val='single' w:sz='4' w:space='0' w:color='D0D7DE'/><w:insideH w:val='single' w:sz='4' w:space='0' w:color='D0D7DE'/><w:insideV w:val='single' w:sz='4' w:space='0' w:color='D0D7DE'/></w:tblBorders></w:tblPr>")
  $rowIndex = 0

  foreach ($row in $rows) {
    [void]$sb.Append('<w:tr>')
    foreach ($cell in $row) {
      $shading = if ($rowIndex -eq 0) { "<w:shd w:fill='EEF3F8'/>" } else { '' }
      $bold = if ($rowIndex -eq 0) { '<w:b/>' } else { '' }
      $escaped = Escape-Xml $cell
      [void]$sb.Append("<w:tc><w:tcPr><w:tcW w:w='2400' w:type='dxa'/>$shading</w:tcPr><w:p><w:pPr><w:spacing w:after='40'/></w:pPr><w:r><w:rPr><w:rFonts w:ascii='Microsoft YaHei' w:eastAsia='Microsoft YaHei' w:hAnsi='Microsoft YaHei'/>$bold<w:sz w:val='20'/></w:rPr><w:t xml:space='preserve'>$escaped</w:t></w:r></w:p></w:tc>")
    }
    [void]$sb.Append('</w:tr>')
    $rowIndex++
  }

  [void]$sb.Append('</w:tbl>')
  [void]$sb.Append((ParagraphXml '' 'normal'))
  return $sb.ToString()
}

$resolvedInput = (Resolve-Path -LiteralPath $InputPath).Path
$resolvedOutput = [System.IO.Path]::GetFullPath($OutputPath)
$root = Split-Path -Parent $resolvedOutput
$tmp = Join-Path $root '.docx-build-business-plan'

if (Test-Path -LiteralPath $tmp) {
  Remove-Item -LiteralPath $tmp -Recurse -Force
}

New-Item -ItemType Directory -Path $tmp | Out-Null
New-Item -ItemType Directory -Path (Join-Path $tmp '_rels') | Out-Null
New-Item -ItemType Directory -Path (Join-Path $tmp 'word') | Out-Null
New-Item -ItemType Directory -Path (Join-Path $tmp 'word/_rels') | Out-Null

$lines = Get-Content -LiteralPath $resolvedInput -Encoding UTF8
$body = New-Object System.Text.StringBuilder
$inCode = $false
$i = 0

while ($i -lt $lines.Count) {
  $line = $lines[$i]

  if ($line.Trim().StartsWith('```')) {
    $inCode = -not $inCode
    $i++
    continue
  }

  if ($inCode) {
    [void]$body.Append((ParagraphXml $line 'code'))
    $i++
    continue
  }

  if ([string]::IsNullOrWhiteSpace($line)) {
    $i++
    continue
  }

  if ($line.Trim().StartsWith('|')) {
    $rows = @()
    while ($i -lt $lines.Count -and $lines[$i].Trim().StartsWith('|')) {
      if (-not (Is-TableSeparator $lines[$i])) {
        $rows += ,(Parse-TableRow $lines[$i])
      }
      $i++
    }
    if ($rows.Count -gt 0) {
      [void]$body.Append((TableXml $rows))
    }
    continue
  }

  if ($line -match '^(#{1,3})\s+(.+)$') {
    $level = $Matches[1].Length
    $text = $Matches[2]
    $kind = if ($level -eq 1) { 'h1' } elseif ($level -eq 2) { 'h2' } else { 'h3' }
    [void]$body.Append((ParagraphXml $text $kind))
    $i++
    continue
  }

  if ($line -match '^\s*-\s+(.+)$') {
    [void]$body.Append((ParagraphXml $Matches[1] 'bullet'))
    $i++
    continue
  }

  if ($line -match '^\s*\d+\.\s+(.+)$') {
    [void]$body.Append((ParagraphXml $line.Trim() 'number'))
    $i++
    continue
  }

  [void]$body.Append((ParagraphXml $line.Trim() 'normal'))
  $i++
}

$documentXml = @"
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <w:body>
$($body.ToString())
    <w:sectPr>
      <w:pgSz w:w="11906" w:h="16838"/>
      <w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="708" w:footer="708" w:gutter="0"/>
      <w:cols w:space="708"/>
      <w:docGrid w:linePitch="360"/>
    </w:sectPr>
  </w:body>
</w:document>
"@

$contentTypes = @'
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
</Types>
'@

$rels = @'
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>
'@

$docRels = @'
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"/>
'@

$stylesXml = @'
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:style w:type="paragraph" w:default="1" w:styleId="Normal">
    <w:name w:val="Normal"/>
    <w:qFormat/>
    <w:rPr><w:rFonts w:ascii="Microsoft YaHei" w:eastAsia="Microsoft YaHei" w:hAnsi="Microsoft YaHei"/><w:sz w:val="21"/></w:rPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Heading1">
    <w:name w:val="heading 1"/>
    <w:basedOn w:val="Normal"/>
    <w:next w:val="Normal"/>
    <w:qFormat/>
    <w:rPr><w:rFonts w:ascii="Microsoft YaHei" w:eastAsia="Microsoft YaHei" w:hAnsi="Microsoft YaHei"/><w:b/><w:sz w:val="36"/></w:rPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Heading2">
    <w:name w:val="heading 2"/>
    <w:basedOn w:val="Normal"/>
    <w:next w:val="Normal"/>
    <w:qFormat/>
    <w:rPr><w:rFonts w:ascii="Microsoft YaHei" w:eastAsia="Microsoft YaHei" w:hAnsi="Microsoft YaHei"/><w:b/><w:sz w:val="30"/></w:rPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Heading3">
    <w:name w:val="heading 3"/>
    <w:basedOn w:val="Normal"/>
    <w:next w:val="Normal"/>
    <w:qFormat/>
    <w:rPr><w:rFonts w:ascii="Microsoft YaHei" w:eastAsia="Microsoft YaHei" w:hAnsi="Microsoft YaHei"/><w:b/><w:sz w:val="25"/></w:rPr>
  </w:style>
</w:styles>
'@

Set-Content -LiteralPath (Join-Path $tmp '[Content_Types].xml') -Value $contentTypes -Encoding UTF8
Set-Content -LiteralPath (Join-Path $tmp '_rels/.rels') -Value $rels -Encoding UTF8
Set-Content -LiteralPath (Join-Path $tmp 'word/document.xml') -Value $documentXml -Encoding UTF8
Set-Content -LiteralPath (Join-Path $tmp 'word/_rels/document.xml.rels') -Value $docRels -Encoding UTF8
Set-Content -LiteralPath (Join-Path $tmp 'word/styles.xml') -Value $stylesXml -Encoding UTF8

if (Test-Path -LiteralPath $resolvedOutput) {
  Remove-Item -LiteralPath $resolvedOutput -Force
}

$zipPath = [System.IO.Path]::ChangeExtension($resolvedOutput, '.zip')
if (Test-Path -LiteralPath $zipPath) {
  Remove-Item -LiteralPath $zipPath -Force
}

Compress-Archive -Path (Join-Path $tmp '*') -DestinationPath $zipPath -Force
Move-Item -LiteralPath $zipPath -Destination $resolvedOutput -Force
Remove-Item -LiteralPath $tmp -Recurse -Force

$item = Get-Item -LiteralPath $resolvedOutput
Write-Output "created=$($item.FullName)"
Write-Output "size=$($item.Length)"
