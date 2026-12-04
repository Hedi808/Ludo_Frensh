# Independent headed Windows check. Use only an isolated Chrome profile and target
# its verified window. No CDP emulation, kiosk, F11, or window maximization.
param([string]$Origin='http://localhost:5173', [string]$OutputDir=(Join-Path $env:TEMP 'opencode/lf6-review/native'))
$ErrorActionPreference='Stop'
[void][IO.Directory]::CreateDirectory($OutputDir)
Add-Type -AssemblyName UIAutomationClient,UIAutomationTypes,System.Drawing,System.Windows.Forms
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public class LFWindow {
 [StructLayout(LayoutKind.Sequential)] public struct Rect {public int Left,Top,Right,Bottom;}
 [StructLayout(LayoutKind.Sequential)] public struct Pt {public int X,Y;}
 [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h,out Rect r);
 [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
 [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
 [DllImport("user32.dll")] public static extern bool SetCursorPos(int x,int y);
 [DllImport("user32.dll")] public static extern IntPtr WindowFromPoint(Pt p);
 [DllImport("user32.dll")] public static extern IntPtr GetAncestor(IntPtr h,uint flags);
 [DllImport("user32.dll")] public static extern void mouse_event(uint flags,uint dx,uint dy,uint data,UIntPtr extra);
 [DllImport("user32.dll")] public static extern void keybd_event(byte key,byte scan,uint flags,UIntPtr extra);
 [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
 [DllImport("user32.dll")] public static extern IntPtr SetThreadDpiAwarenessContext(IntPtr context);
 [DllImport("user32.dll")] public static extern bool PrintWindow(IntPtr hwnd,IntPtr dc,uint flags);
}
'@
[void][LFWindow]::SetProcessDPIAware()
[void][LFWindow]::SetThreadDpiAwarenessContext([IntPtr](-4))
$profile=Join-Path $env:TEMP ('lf-exclusive-'+[guid]::NewGuid().ToString('n'))
$app=Start-Process -FilePath "$env:ProgramFiles\Google\Chrome\Application\chrome.exe" -PassThru -ArgumentList "--user-data-dir=`"$profile`" --no-first-run --no-default-browser-check --force-renderer-accessibility=complete --window-size=1280,800 --window-position=36,36 $Origin"
$beforeCursor=[System.Windows.Forms.Cursor]::Position
try {
  $end=[DateTime]::UtcNow.AddSeconds(15)
  do { $app.Refresh();$hw=$app.MainWindowHandle;if($hw -ne [IntPtr]::Zero){break};Start-Sleep -Milliseconds 120 } while([DateTime]::UtcNow -lt $end)
  if($hw -eq [IntPtr]::Zero){throw 'No dedicated Chrome window';}
  [void][LFWindow]::SetForegroundWindow($hw)
  $root=[System.Windows.Automation.AutomationElement]::FromHandle($hw)
  function Find-Name([string]$name) {
    $cond=New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::NameProperty,$name)
    return $root.FindFirst([System.Windows.Automation.TreeScope]::Descendants,$cond)
  }
  function Size-Of-Window {
    $r=New-Object LFWindow+Rect;[void][LFWindow]::GetWindowRect($hw,[ref]$r);return @($r.Left,$r.Top,($r.Right-$r.Left),($r.Bottom-$r.Top))
  }
  $label='Plein '+[char]0xE9+'cran';$exitLabel='Quitter le plein '+[char]0xE9+'cran'
  $shell=New-Object -ComObject WScript.Shell;[void]$shell.AppActivate($app.Id)
  $end=[DateTime]::UtcNow.AddSeconds(18)
  do {$button=Find-Name $label;if($button){break};Start-Sleep -Milliseconds 150}while([DateTime]::UtcNow -lt $end)
  if(!$button){throw 'The accessible classroom fullscreen control was not found.'}
  $button.SetFocus()
  # The loading shell has the same button. Wait for real subject portals, then
  # resolve its new position; focusing the document exposes its UIA subtree.
  $end=[DateTime]::UtcNow.AddSeconds(12)
  do{$homeReady=[bool](Find-Name 'Les couleurs') -and [bool](Find-Name 'Les animaux');if($homeReady){break};Start-Sleep -Milliseconds 120}while([DateTime]::UtcNow -lt $end)
  if(!$homeReady){throw 'Accueil did not appear; no input sent.'}
  $button=Find-Name $label
  if(!$button){throw 'Fullscreen control disappeared during classroom loading.'}
  $before=Size-Of-Window;$bounds=$button.Current.BoundingRectangle
  $pt=New-Object LFWindow+Pt;$pt.X=[int]($bounds.Left+$bounds.Width/2);$pt.Y=[int]($bounds.Top+$bounds.Height/2)
  if([LFWindow]::GetForegroundWindow() -ne $hw -or [LFWindow]::GetAncestor([LFWindow]::WindowFromPoint($pt),2) -ne $hw){throw "Target check failed; no input sent. Own foreground: $([LFWindow]::GetForegroundWindow() -eq $hw), own hit: $([LFWindow]::GetAncestor([LFWindow]::WindowFromPoint($pt),2) -eq $hw), button point: $($pt.X),$($pt.Y)"}
  [void][LFWindow]::SetCursorPos($pt.X,$pt.Y);[LFWindow]::mouse_event(2,0,0,0,[UIntPtr]::Zero);[LFWindow]::mouse_event(4,0,0,0,[UIntPtr]::Zero)
  $screen=[System.Windows.Forms.Screen]::FromHandle($hw).Bounds;$end=[DateTime]::UtcNow.AddSeconds(5)
  do {$during=Size-Of-Window;$expanded=$during[2] -ge $screen.Width-2 -and $during[3] -ge $screen.Height-2;if($expanded -and (Find-Name $exitLabel)){break};Start-Sleep -Milliseconds 120}while([DateTime]::UtcNow -lt $end)
  $nativeLabel=[bool](Find-Name $exitLabel)
  $documentCondition=New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::ControlTypeProperty,[System.Windows.Automation.ControlType]::Document)
  $end=[DateTime]::UtcNow.AddSeconds(4)
  do {$docEl=$root.FindFirst([System.Windows.Automation.TreeScope]::Descendants,$documentCondition);$area=$docEl.Current.BoundingRectangle;$pageFills=$area.Width -ge $screen.Width-2 -and $area.Height -ge $screen.Height-2;if($pageFills){break};Start-Sleep -Milliseconds 120}while([DateTime]::UtcNow -lt $end)
  if($expanded){
    # Print this window only. Do not capture any unrelated desktop or browser.
    $bmp=New-Object Drawing.Bitmap($during[2],$during[3]);$graph=[Drawing.Graphics]::FromImage($bmp);$dc=$graph.GetHdc()
    try{$ok=[LFWindow]::PrintWindow($hw,$dc,2)}finally{$graph.ReleaseHdc($dc);$graph.Dispose()}
    if($ok){$bmp.Save((Join-Path $OutputDir 'windows-fullscreen.png'),[Drawing.Imaging.ImageFormat]::Png)};$bmp.Dispose()
  }
  $address1=Find-Name 'Address and search bar';$address2=Find-Name ('Barre d'+[char]0x2019+'adresse et de recherche')
  $addressVisible=($address1 -and !$address1.Current.IsOffscreen) -or ($address2 -and !$address2.Current.IsOffscreen)
  if([LFWindow]::GetForegroundWindow() -ne $hw){throw 'Focus moved; no Escape sent.'}
  [LFWindow]::keybd_event(27,0,0,[UIntPtr]::Zero);[LFWindow]::keybd_event(27,0,2,[UIntPtr]::Zero)
  $end=[DateTime]::UtcNow.AddSeconds(4);do{$restored=[bool](Find-Name $label);if($restored){break};Start-Sleep -Milliseconds 120}while([DateTime]::UtcNow -lt $end)
  $report=[ordered]@{before=$before;afterClick=$during;monitor=@($screen.Width,$screen.Height);accueilReady=$homeReady;nativeExitLabel=$nativeLabel;coversMonitor=$expanded;documentBounds=@($area.X,$area.Y,$area.Width,$area.Height);documentFillsMonitor=$pageFills;addressBarReportedVisible=$addressVisible;escapeRestoredLabel=$restored;afterEscape=(Size-Of-Window)}
  $json=$report|ConvertTo-Json -Depth 4;$json
  $out=Join-Path $OutputDir 'windows-native.json';[IO.File]::WriteAllText($out,$json)
  if(!$expanded -or !$nativeLabel -or !$pageFills -or !$restored -or (($report.afterEscape -join ',') -ne ($before -join ','))){throw 'Native Windows fullscreen geometry or Escape restoration was not verified.'}
}finally{
  [System.Windows.Forms.Cursor]::Position=$beforeCursor
  if(!$app.HasExited){[void]$app.CloseMainWindow();if(!$app.WaitForExit(4000)){$app.Kill()}}
  if(Test-Path -LiteralPath $profile){Remove-Item -LiteralPath $profile -Recurse -Force -ErrorAction SilentlyContinue}
}
