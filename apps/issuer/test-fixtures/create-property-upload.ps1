# Original Sandbox-only illustration. Run on Windows; no download or real property information.
Add-Type -AssemblyName System.Drawing
$fixturePath = Join-Path $PSScriptRoot 'property-upload.png'
$bitmap = [System.Drawing.Bitmap]::new(640, 400)
$graphics = [System.Drawing.Graphics]::FromImage($bitmap)
try {
    $graphics.Clear([System.Drawing.Color]::AliceBlue)
    $graphics.FillRectangle([System.Drawing.Brushes]::SlateGray, 120, 70, 360, 250)
    foreach ($x in @(160, 270, 380)) {
        $graphics.FillRectangle([System.Drawing.Brushes]::LightBlue, $x, 110, 65, 70)
    }
    $font = [System.Drawing.Font]::new('Arial', 18)
    try { $graphics.DrawString('Sandbox property upload fixture', $font, [System.Drawing.Brushes]::Black, 100, 345) }
    finally { $font.Dispose() }
    $bitmap.Save($fixturePath, [System.Drawing.Imaging.ImageFormat]::Png)
    Write-Output $fixturePath
}
finally { $graphics.Dispose(); $bitmap.Dispose() }
